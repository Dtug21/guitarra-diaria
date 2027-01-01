/* Púa · la canción entera en una hoja que se desliza sola: compases seguidos, con la letra que pega cada persona.
   Las letras viven solo en este aparato y en el respaldo (clave guitarlab_letras):
   texto en letras[id], con acordes en _hoja, tiempos de LRCLIB en _lrc y ajustes por parte en _partes. */
function montarHoja(api) {
  'use strict';
  const { state: s, measures, tramos, notify } = api, STORE = 'guitarlab_letras', { esc } = Ruta;
  let letras = Ruta.read(STORE, {}) || {}, letrasVer = 0;
  if (typeof letras !== 'object' || Array.isArray(letras)) letras = {};
  function guardar() {
    letrasVer++;
    try { localStorage.setItem(STORE, JSON.stringify(letras)); } catch (e) { notify('No se pudo guardar la letra en este aparato.'); }
  }
  // letras._partes[idCanción]['idParte#vez'] = texto de esa vez que suena la parte
  function claveParte(k) {
    const t = s.cola[k];
    return api.song().sections[t.i].id + '#' + s.cola.slice(0, k).filter(x => x.i === t.i && !x.tab).length;
  }
  const letraParte = k => ((letras._partes || {})[api.song().id] || {})[claveParte(k)] || '';

  // Reparte las líneas en los compases; «|» marca a mano dónde empieza cada compás
  function repartirLetra(txt, M) {
    const out = Array(M).fill('');
    const lineas = String(txt || '').replace(/\[[^\]]*\]/g, '').split('\n').map(s => s.trim()).filter(Boolean);
    if (!lineas.length || !M) return out;
    const fijo = lineas.map(l => l.includes('|') ? l.split('|').length : 0);
    const libres = fijo.filter(f => !f).length;
    const resto = Math.max(0, M - fijo.reduce((a, b) => a + b, 0));
    const base = libres ? Math.floor(resto / libres) : 0, extra = libres ? resto % libres : 0;
    const pon = (i, s) => { s = s.trim(); if (!s) return; i = Math.min(M - 1, Math.max(0, i)); out[i] = out[i] ? out[i] + ' / ' + s : s; };
    let pos = 0, libre = 0;
    lineas.forEach((l, j) => {
      if (fijo[j]) { l.split('|').forEach((s, c) => pon(pos + c, s)); pos += fijo[j]; return; }
      const n = base + (libre++ < extra ? 1 : 0);
      if (!n) { pon(pos - 1, l); return; }
      const pal = l.split(/\s+/);
      for (let c = 0; c < n; c++) pon(pos + c, pal.slice(Math.round(c * pal.length / n), Math.round((c + 1) * pal.length / n)).join(' '));
      pos += n;
    });
    return out;
  }

  /* LRCLIB (lrclib.net): letras con el segundo de cada línea. Se bajan en este aparato
     y se guardan en letras._lrc[idCanción] = { l: [[segundos, texto]], dur, album, aj } */
  function lrcDe() { return (letras._lrc || {})[api.song().id]; }
  // Inicio y largo (en segundos, al 100 %) de cada tramo de la canción completa
  function lineaDeTiempo() {
    const song = api.song(), tr = (song.form || song.sections.map(x => x.id)).flatMap(tramos);
    let s = 0;
    const out = tr.map(x => {
      const sec = song.sections[x.i], ms = measures(sec, x.tab).slice(x.a, x.b + 1).map(m => m.beats * 60 / sec.baseBpm);
      const r = { ...x, ini: s, ms };
      s += ms.reduce((a, b) => a + b, 0);
      return r;
    });
    return { tr: out, total: s };
  }
  let lrcCache = { clave: '', mapa: null };
  function mapaLrc() {
    const L = lrcDe();
    if (!L) return null;
    const clave = api.song().id + '|' + L.aj + '|' + L.l.length;
    if (lrcCache.clave === clave) return lrcCache.mapa;
    const { tr, total } = lineaDeTiempo(), esc = L.dur ? total / L.dur : 1, mapa = tr.map(x => x.ms.map(() => ''));
    L.l.forEach(([seg, txt]) => {
      if (!txt) return;
      const T = seg * esc + (L.aj || 0);
      let j = tr.findIndex((x, n) => n === tr.length - 1 || tr[n + 1].ini > T);
      if (j < 0) j = 0;
      let resto = T - tr[j].ini, idx = 0;
      while (idx < tr[j].ms.length - 1 && resto >= tr[j].ms[idx]) { resto -= tr[j].ms[idx]; idx++; }
      mapa[j][idx] = mapa[j][idx] ? mapa[j][idx] + ' / ' + txt : txt;
    });
    lrcCache = { clave, mapa, tr };
    return mapa;
  }
  // Texto sincronizado del compás idx (índice de la sección) en la parte k de la cola
  function lrcEn(k, idx) {
    const mapa = mapaLrc(), t = s.cola[k];
    if (!mapa || !t) return '';
    let j = s.completa ? k : -1;
    if (j < 0 || !lrcCache.tr[j] || lrcCache.tr[j].i !== t.i) j = lrcCache.tr.findIndex(x => x.i === t.i && x.tab === t.tab && x.a <= idx && x.b >= idx);
    const x = lrcCache.tr[j];
    return x && idx >= x.a && idx <= x.b ? mapa[j][idx - x.a] || '' : '';
  }
  function leerLrc(txt) {
    const out = [];
    String(txt || '').split('\n').forEach(l => {
      const m = l.match(/^((?:\[\d+:\d+(?:[.:]\d+)?\])+)(.*)$/);
      if (!m) return;
      const texto = m[2].trim();
      for (const [, mm, ss] of m[1].matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)) out.push([Number(mm) * 60 + Number(ss.replace(':', '.')), texto]);
    });
    return out.sort((a, b) => a[0] - b[0]);
  }

  /* Hoja con acordes: letras._hoja[idCanción] = texto pegado tal cual */
  const LATINO = { DO: 'C', RE: 'D', MI: 'E', FA: 'F', SOL: 'G', LA: 'A', SI: 'B' };
  const RE_ACORDE = /^(DO|RE|MI|FA|SOL|LA|SI|[A-G])([#b♯♭]?)((?:m(?!aj)|min|maj|M|dim|aug|sus|add|°|\+)?[0-9]*(?:sus[24]?|add[0-9]+|maj[0-9]*|b[0-9]+|#[0-9]+)*)(?:\/((?:DO|RE|MI|FA|SOL|LA|SI|[A-G])[#b]?))?$/;
  function acordeIngles(w) {
    const m = String(w).replace(/[()]/g, '').match(RE_ACORDE);
    if (!m) return null;
    const raiz = x => { const mm = x.match(/^(DO|RE|MI|FA|SOL|LA|SI|[A-G])(.*)$/); return (LATINO[mm[1]] || mm[1]) + mm[2].replace('♯', '#').replace('♭', 'b'); };
    return raiz(m[1] + m[2]) + m[3].replace(/^min/, 'm') + (m[4] ? '/' + raiz(m[4]) : '');
  }
  // ¿Dos acordes son «el mismo» para calzar? Misma raíz y mismo modo (C#m7 = C#m, B7 = B)
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function firmaAcorde(c) {
    const m = String(c || '').match(/^([A-G])([#b]?)(.*)$/);
    if (!m) return '';
    return ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12) + (/^m(?!aj)/.test(m[3]) ? 'm' : '');
  }
  function leerHoja(txt) {
    const lineas = String(txt || '').replace(/\t/g, '    ').split('\n'), out = [];
    const deAcordes = l => { const w = l.trim().split(/\s+/).filter(x => !/^[|\-x/]+$|^x?\d+$|^\(x?\d+\)$/i.test(x)); return w.length > 0 && w.every(x => acordeIngles(x)); };
    for (let n = 0; n < lineas.length; n++) {
      const l = lineas[n];
      if (!l.trim() || /^\s*[\[(]?[^\s]*:?\s*$/.test(l) && !deAcordes(l) && l.trim().length < 3) continue;
      if (/-{3,}|\|-/.test(l)) continue; // tablatura
      if (/^\s*\[[^\]]*\]\s*$/.test(l) || /^\s*(intro|coro|estribillo|estrofa|verso|puente|solo|final|outro|pre-?coro|interludio|riff)\b[^a-z]*$/i.test(l)) continue;
      if (deAcordes(l)) {
        const acordes = [];
        for (const m of l.matchAll(/\S+/g)) { const c = acordeIngles(m[0]); if (c) acordes.push({ pos: m.index, c }); }
        const sig = lineas[n + 1];
        if (sig !== undefined && sig.trim() && !deAcordes(sig) && !/-{3,}|\|-/.test(sig) && !/^\s*\[[^\]]*\]\s*$/.test(sig)) { out.push({ texto: sig.replace(/\s+$/, ''), acordes }); n++; }
        else out.push({ texto: '', acordes });
      } else out.push({ texto: l.replace(/\s+$/, ''), acordes: [] });
    }
    return out;
  }
  const normal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter(Boolean);
  function parecido(a, b) {
    const A = normal(a), B = new Set(normal(b));
    if (!A.length || !B.size) return 0;
    return A.filter(x => B.has(x)).length / Math.max(A.length, B.size);
  }
  // Lista plana de compases de la canción completa: { j, idx, acorde }
  function compasesPlanos() {
    const song = api.song(), { tr } = lineaDeTiempo(), out = [];
    tr.forEach((x, j) => x.ms.forEach((d, q) => {
      const m = x.tab ? null : measures(song.sections[x.i], false)[x.a + q];
      out.push({ j, idx: q, acorde: m ? api.alt(m.chord) : '', ini: x.ini + x.ms.slice(0, q).reduce((a, b) => a + b, 0) });
    }));
    return out;
  }
  let hojaCache = { clave: '', mapa: null };
  function mapaHoja() {
    const song = api.song(), txt = (letras._hoja || {})[song.id];
    if (!txt) return null;
    const L = lrcDe(), clave = song.id + '|' + letrasVer + '|' + txt.length + '|' + (L ? L.aj + ':' + L.l.length : '') + '|' + s.anclado;
    if (hojaCache.clave === clave) return hojaCache;
    const G = compasesPlanos(), { tr, total } = lineaDeTiempo(), mapa = tr.map(x => x.ms.map(() => []));
    const lineas = leerHoja(txt);
    const esc = L && L.dur ? total / L.dur : 1;
    const gDeTiempo = T => { let g = 0; while (g < G.length - 1 && G[g + 1].ini <= T + 0.01) g++; return g; };
    const busca = (desde, c, hasta) => { for (let g = desde; g < Math.min(G.length, desde + hasta); g++) if (firmaAcorde(G[g].acorde) === firmaAcorde(c)) return g; return -1; };
    let p = 0, pl = 0, distintos = 0, total2 = 0, porTiempo = 0;
    lineas.forEach(ln => {
      if (!ln.texto && !ln.acordes.length) return;
      let g0 = -1;
      // 1) Con LRCLIB: la línea parecida más cercana que viene
      if (L && ln.texto) {
        let mejor = -1, puntos = 0.45;
        for (let q = pl; q < Math.min(L.l.length, pl + 8); q++) { const s = parecido(ln.texto, L.l[q][1]); if (s > puntos) { puntos = s; mejor = q; } }
        if (mejor >= 0) { g0 = gDeTiempo(L.l[mejor][0] * esc + (L.aj || 0)); pl = mejor + 1; porTiempo++; }
      }
      // 2) Si no: donde aparece su primer acorde
      if (g0 < 0) g0 = ln.acordes.length ? busca(p, ln.acordes[0].c, 24) : -1;
      if (g0 < 0) g0 = Math.min(p, G.length - 1);
      // Trozos: cada acorde abre un trozo de la línea; los siguientes buscan su compás
      const trozos = ln.acordes.length ? ln.acordes.map((a, n) => ({ c: a.c, txt: ln.texto.slice(n ? a.pos : 0, ln.acordes[n + 1] ? ln.acordes[n + 1].pos : undefined).trim() }))
        : [{ c: '', txt: ln.texto.trim() }];
      let g = g0;
      trozos.forEach((tz, n) => {
        if (n) { const h = busca(g + 1, tz.c, 4); g = h >= 0 ? h : Math.min(g + 1, G.length - 1); }
        const x = G[g];
        const dist = !!tz.c && !!x.acorde && firmaAcorde(x.acorde) !== firmaAcorde(tz.c);
        if (tz.c) { total2++; if (dist) distintos++; }
        mapa[x.j][x.idx].push({ c: tz.c, txt: tz.txt, dist });
      });
      p = g + 1;
    });
    hojaCache = { clave, mapa, tr, lineas: lineas.length, distintos, total: total2, porTiempo };
    return hojaCache;
  }
  function hojaEn(k, idx) {
    const h = mapaHoja(), t = s.cola[k];
    if (!h || !t) return null;
    let j = s.completa ? k : -1;
    if (j < 0 || !h.tr[j] || h.tr[j].i !== t.i) j = h.tr.findIndex(x => x.i === t.i && x.tab === t.tab && x.a <= idx && x.b >= idx);
    const x = h.tr[j];
    const v = x && idx >= x.a && idx <= x.b ? h.mapa[j][idx - x.a] : null;
    return v && v.length ? v : null;
  }
  // Texto simple o trozos con el acorde arriba de su sílaba
  function pintaVerso(v) {
    const s = document.createElement('span');
    s.className = 'pr-letra';
    if (typeof v === 'string') { s.textContent = v; return s; }
    v.forEach(tz => {
      if (!tz.c) { s.append(tz.txt + ' '); return; }
      const sil = document.createElement('span'), b = document.createElement('b');
      sil.className = 'pr-sil';
      b.textContent = tz.c;
      if (tz.dist) { b.className = 'distinto'; b.title = 'La hoja dice ' + tz.c + ', pero aquí suena otro acorde'; }
      sil.append(b, tz.txt || '·');
      s.append(sil);
    });
    return s;
  }
  /* ---------- Pantalla ---------- */
  const corto = x => x.name.replace(/^\d+\.\s*/, ''), id = () => api.song().id;
  let host = null, lista = null, go = null, libre = 0;
  let celdas = [], inicio = [], filas = null, act = null, dibujo = '', pos = 0, cuadro = 0, pedido = 0, ultimo = 0;
  // Las vueltas seguidas de una misma parte forman un solo bloque
  function grupos() {
    const out = [];
    s.cola.forEach((t, k) => {
      const g = out[out.length - 1], antes = s.cola[k - 1];
      if (g && g.i === t.i && g.tab === t.tab) { g.fin = k; if (t.a <= antes.b) g.veces++; } else out.push({ i: t.i, tab: t.tab, ini: k, fin: k, veces: 1 });
    });
    return out;
  }
  // `ir(k, compás)` salta a esa parte de la cola
  function mount(el, ir) {
    host = el; go = ir;
    host.innerHTML = `<div class="ho-lista" tabindex="0" aria-label="Canción completa"></div><div class="ho-barra"><button data-ho="letra">Letra</button><button data-ho="menos" aria-label="Más chica">A−</button><button data-ho="mas" aria-label="Más grande">A+</button></div>
      <button class="ho-volver" data-ho="volver" hidden>Volver a lo que suena</button><div class="ho-aviso" role="status" hidden></div><div class="ho-texto" hidden></div>`;
    lista = host.querySelector('.ho-lista');
    lista.style.setProperty('--ho', tam() / 100);
    const suelta = () => { libre = Date.now(); host.querySelector('.ho-volver').hidden = !s.isPlaying; };
    lista.addEventListener('wheel', suelta, { passive: true });
    lista.addEventListener('touchmove', suelta, { passive: true });
    lista.addEventListener('pointerdown', e => { if (e.target === lista) suelta(); });
    lista.addEventListener('keydown', e => { if (/^(Arrow|Page|Home|End)/.test(e.key)) suelta(); });
    host.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.dataset.edit) return editarParte(+b.dataset.edit);
      if (b.dataset.k) { libre = 0; return go(+b.dataset.k, b.dataset.j ? +b.dataset.j : null); }
      if (b.dataset.ho === 'letra') return editar();
      if (b.dataset.ho === 'volver') { libre = 0; return render(); }
      if (b.dataset.ho) {
        const n = Math.min(160, Math.max(60, tam() + (b.dataset.ho === 'mas' ? 10 : -10)));
        try { localStorage.setItem('guitarlab_zoom', String(n)); } catch (err) { /* queda por esta vez */ }
        lista.style.setProperty('--ho', n / 100); render(true);
      }
    });
    let ancho = 0, alto = 0;
    new ResizeObserver(() => {
      if (ancho === lista.clientWidth && alto === lista.clientHeight) return;
      ancho = lista.clientWidth; alto = lista.clientHeight; setTimeout(() => render(true));
    }).observe(lista);
    document.fonts?.ready.then(() => render(true));
  }
  const tam = () => { const n = Number(localStorage.getItem('guitarlab_zoom')); return n >= 60 && n <= 160 ? n : 100; };

  function armar() {
    const song = api.song();
    lista.textContent = ''; celdas = []; inicio = []; act = null; filas = null;
    grupos().forEach((g, x) => {
      const sec = song.sections[g.i], ms = measures(sec, g.tab), parte = document.createElement('section'), cuerpo = document.createElement('div');
      let vez = 1, antes = null;
      parte.className = 'ho-parte' + (g.tab ? ' tab' : '');
      const letra = !g.tab && s.cola.slice(g.ini, g.fin + 1).some((_, n) => letraParte(g.ini + n));
      parte.innerHTML = `<header><button data-k="${g.ini}">${esc(corto(sec))}</button>${g.veces > 1 ? `<span>${g.veces} veces</span>` : ''}${g.tab ? '' : `<button class="ho-edit${letra ? ' tiene' : ''}" data-edit="${g.ini}" aria-label="Letra de ${esc(corto(sec))}">✎</button>`}</header>`;
      cuerpo.className = 'ho-cuerpo'; parte.append(cuerpo);
      // Un compás puede traer varios acordes: cada uno ocupa lo que dura
      const largo = {};
      ms.forEach(m => largo[m.num] = (largo[m.num] || 0) + (m.beats || 4));
      const pulsos = Math.max(...ms.map(m => m.barBeats || 0), ...Object.values(largo)), minimo = Math.min(...ms.map(m => m.beats || 4));
      for (let k = g.ini; k <= g.fin; k++) {
        const t = s.cola[k], repite = k > g.ini && t.a <= s.cola[k - 1].b, mano = !t.tab && letraParte(k) ? repartirLetra(letraParte(k), ms.length) : null;
        if (repite) vez++;
        inicio[k] = celdas.length;
        for (let j = t.a; j <= t.b; j++) {
          const m = ms[j], n = document.createElement('button'), num = m.num ?? j + 1, primero = j === t.a || num !== antes, v = t.tab ? null : api.voicing(m.chord);
          const rotulo = primero ? esc(num) + (repite && j === t.a ? ` · ${vez}.ª vez` : '') : '';
          n.type = 'button'; n.className = 'ho-compas' + (primero ? '' : ' sigue'); n.dataset.k = k; n.dataset.j = j;
          n.innerHTML = t.tab ? `<small>${rotulo}</small><svg></svg>`
            : `<small>${rotulo}<span>${'<i></i>'.repeat(m.beats || 4)}</span></small><div><b${(v ? api.name(m.chord) : m.cue || m.chord || 'Silencio').length > 4 ? ' class="largo"' : ''}>${esc(v ? api.name(m.chord) : m.cue || m.chord || 'Silencio')}</b>${v ? api.svg(v, 'small') : ''}</div><em>${(m.strum || '').trim().split(/\s+/).map(g => `<span>${esc(g)}</span>`).join('')}</em>`;
          const verso = mano ? mano[j] : hojaEn(k, j) || lrcEn(k, j);
          if (verso) n.append(pintaVerso(verso));
          cuerpo.append(n); antes = num;
          celdas.push({ n, k, j, m, tab: t.tab, ms, parte, x, pulsos, minimo, beats: m.beats || 4, puntos: n.querySelectorAll('small i'), golpes: n.querySelectorAll('em span') });
        }
      }
      lista.append(parte);
    });
    // El texto sin acordes ni tiempos no se puede calzar: se lee al lado
    const suelto = letras[song.id] && !lrcDe() && !(letras._hoja || {})[song.id] ? letras[song.id] : '', texto = host.querySelector('.ho-texto');
    texto.hidden = !suelto; texto.textContent = suelto;
  }
  const trazar = (c, vivo) => { c.n.querySelector('svg').outerHTML = api.tab(c.m, c.j, vivo, vivo, c.medida); };
  // Ancho que necesita la tablatura para que sus notas más juntas no se toquen
  const justo = ms => Math.min(420, Math.max(200, ...ms.map(m => {
    const t = (m.events || []).map(e => e.beat), sep = Math.min(m.beats || 4, ...t.slice(1).map((b, i) => b - t[i]).filter(d => d > 0));
    return 38 + (m.beats || 4) / sep * 23.5;
  })));
  // Cuántos compases caben por fila y dónde queda cada fila
  function medir() {
    const u = parseFloat(getComputedStyle(lista).fontSize) / 15, ancho = lista.clientWidth - 24;
    let parte = null, n = 1, medida = null, junto = false;
    for (const c of celdas) {
      if (c.parte !== parte) {
        parte = c.parte;
        const pide = c.tab && justo(c.ms);
        n = c.tab ? [4, 2].find(x => ancho / x - 30 >= pide * u * (pide > 380 ? .68 : .8)) || 1 : [4, 2].find(x => ancho / x >= 145 * u && ancho / x / c.pulsos * c.minimo >= 76 * u) || 1;
        junto = ancho / n / c.pulsos * c.minimo < 155 * u;
        if (c.tab) medida = { ancho: Math.round(Math.max(pide, (ancho / n - 30) / (1.05 * u))), alto: c.ms.some(m => (m.events || []).some(e => e.pick)) ? 134 : 122 };
        parte.lastElementChild.style.gridTemplateColumns = `repeat(${c.tab ? n : n * c.pulsos},minmax(0,1fr))`;
      }
      if (!c.tab) { c.n.style.gridColumn = 'span ' + c.beats; c.n.classList.toggle('angosto', junto); }
      else if (c.medida?.ancho !== medida.ancho) { c.medida = medida; trazar(c, c === act); }
    }
    // Un nombre largo en un compás corto se achica hasta caber
    const nombres = celdas.filter(c => !c.tab).map(c => c.n.querySelector('b'));
    nombres.forEach(b => b.style.fontSize = '');
    nombres.map(b => {
      const d = b.nextElementSibling, lado = d && !b.closest('.angosto') ? d.getBoundingClientRect().width : 0;
      return (b.parentElement.clientWidth - (lado && lado + 8)) / b.scrollWidth;
    }).forEach((r, i) => { if (r < 1) nombres[i].style.fontSize = Math.floor(r * 95) / 100 + 'em'; });
    filas = [];
    for (const c of celdas) {
      const top = c.n.offsetTop;
      let f = filas[filas.length - 1];
      if (!f || f.top !== top) filas.push(f = { top, alto: 0, total: 0 });
      c.fila = filas.length - 1; c.ini = f.total; f.total += c.beats; f.alto = Math.max(f.alto, c.n.offsetHeight);
    }
  }
  // La fila que suena queda arriba y avanza con el pulso, para leer siempre lo que viene
  function destino() {
    const f = filas[act.fila], sig = filas[act.fila + 1], H = lista.clientHeight;
    const a = (act.ini + (s.isCountingIn ? 0 : act.paso / api.step(act.m))) / f.total;
    const sube = x => x.top - Math.max(0, Math.min(Math.max(H * .3, x.alto + 10), H - x.alto - 10)), y = sube(f);
    // En pantallas bajas la fila que suena nunca se corta
    return Math.max(0, Math.min(lista.scrollHeight - H, f.top - (H > 260 ? 48 : 6), y + (sig ? Math.max(0, sube(sig) - y) * a : 0)));
  }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  function deslizar(t) {
    cuadro = 0;
    if (!act || !filas || libre || !host.offsetParent) { ultimo = 0; return; }
    const y = destino(), d = y - pos, dt = ultimo ? Math.min(100, t - ultimo) : 16;
    if (quieto.matches) { if (Math.abs(d) > filas[act.fila].alto * .9 || !s.isPlaying) pos = y; } else pos = Math.abs(d) > lista.clientHeight * 1.5 ? y : pos + d * (1 - Math.exp(-dt / (filas[act.fila].top + filas[act.fila].alto > pos + lista.clientHeight ? 80 : 240)));
    lista.scrollTop = pos; ultimo = t;
    if (s.isPlaying || Math.abs(destino() - pos) > .5 && !quieto.matches) { pedido = performance.now(); cuadro = requestAnimationFrame(deslizar); } else ultimo = 0;
  }

  function render(medidas) {
    if (!lista || !host.offsetParent) return;
    const clave = [api.song().id, s.voicingMode, s.anclado, letrasVer, s.completa, s.cola.map(t => [t.i, t.a, t.b, +t.tab].join(':')).join()].join('|'), nueva = lista.dataset.clave !== clave;
    if (nueva) { lista.dataset.clave = clave; armar(); }
    if (!filas || medidas) medir();
    const c = celdas[inicio[s.colaPos] + s.measureIdx - s.cola[s.colaPos].a], suena = s.isPlaying && !s.isCountingIn;
    if (!c) return;
    if (c !== act) {
      if (act) {
        act.n.classList.remove('on'); act.n.removeAttribute('aria-current');
        act.n.querySelectorAll('i.on,em .on').forEach(x => x.classList.remove('on'));
        if (act.tab) trazar(act, false);
        act.parte.classList.remove('actual');
      }
      act = c; dibujo = '';
      c.n.classList.add('on'); c.n.setAttribute('aria-current', 'true'); c.parte.classList.add('actual');
    }
    c.paso = s.step16;   // el reloj cambia de compás antes de dibujarlo: el avance se mide con lo ya dibujado
    const paso = [suena, s.step16, s.activeEventKey].join();
    if (dibujo !== paso) {
      dibujo = paso;
      if (c.tab) trazar(c, true);
      else {
        const sub = api.step(c.m), p = suena ? Math.floor(s.step16 / sub) : -1, g = suena ? Math.floor(s.step16 * c.golpes.length / (sub * c.beats)) : -1;
        c.puntos.forEach((x, i) => x.classList.toggle('on', i === p)); c.golpes.forEach((x, i) => x.classList.toggle('on', i === g));
      }
    }
    if (libre && s.isPlaying && Date.now() - libre > 8000) libre = 0;
    host.querySelector('.ho-volver').hidden = !libre || !s.isPlaying;
    if (libre) return;
    const ahora = performance.now();
    if (nueva) { pos = lista.scrollTop = destino(); ultimo = 0; }
    else if (!ultimo) pos = lista.scrollTop;
    // Si el navegador no está animando (pestaña tapada), se mueve igual
    else if (ahora - ultimo > 600) { pos = lista.scrollTop = destino(); ultimo = ahora; }
    // Un cuadro que nunca llegó no puede dejar la hoja detenida
    if (cuadro && ahora - pedido > 600) { cancelAnimationFrame(cuadro); cuadro = 0; pos = lista.scrollTop = destino(); }
    if (!cuadro) { pedido = ahora; cuadro = requestAnimationFrame(deslizar); }
  }
  // Mensaje grande sobre la hoja: cuenta de entrada o práctica de memoria
  function aviso(html) { const a = host.querySelector('.ho-aviso'); a.hidden = !html; if (a.innerHTML !== html) a.innerHTML = html; }

  /* ---------- Editar la letra ---------- */
  const dlg = document.createElement('dialog');
  dlg.className = 'ho-dlg';
  document.body.append(dlg);
  const el = n => dlg.querySelector('[data-id="' + n + '"]');
  function abrir(titulo, html) {
    if (s.isPlaying) api.pause();
    dlg.innerHTML = `<header><h2>${esc(titulo)}</h2><button data-id="cerrar" aria-label="Cerrar">×</button></header>${html}`;
    el('cerrar').onclick = () => dlg.close();
    if (!dlg.open) dlg.showModal();
  }
  const conAcordes = txt => leerHoja(txt).some(l => l.acordes.length);
  function editar() {
    const song = api.song(), q = song.lrclib || {}, nombre = q.track || song.title.split(' · ')[0].trim(), artista = q.artist || String(song.artist || '').split('(')[0].split('·').pop().trim();
    const busca = encodeURIComponent(nombre + ' ' + artista);
    abrir('Letra de ' + nombre, `<p>Pega la letra sola o con los acordes arriba de cada línea. Se guarda en este aparato y en tu respaldo. No se publica.</p>
      <p class="ho-links">Buscarla en <a href="https://acordes.lacuerda.net/busca.php?exp=${busca}" target="_blank" rel="noopener noreferrer">LaCuerda ↗</a> <a href="https://duckduckgo.com/?q=${encodeURIComponent('site:cifraclub.com ')}${busca}" target="_blank" rel="noopener noreferrer">Cifra Club ↗</a></p>
      <textarea data-id="texto" spellcheck="false" aria-label="Letra"></textarea>
      <div class="ho-sinc"><button data-id="traer">Traer letra sincronizada</button><span data-id="info" role="status"></span><div data-id="ajuste"><button data-id="antes">0,5 s antes</button><button data-id="despues">0,5 s después</button><button data-id="quitar">Quitar tiempos</button></div></div>
      <footer><button class="main" data-id="guardar">Guardar</button></footer>`);
    el('texto').value = (letras._hoja || {})[song.id] || letras[song.id] || '';
    const pinta = () => {
      const t = lrcDe();
      el('ajuste').hidden = !t;
      el('info').textContent = t ? `Tiempos de ${t.album || 'la grabación'}.${t.aj ? ` Ajuste: ${String(t.aj).replace('.', ',')} s.` : ''}` : '';
    };
    const mueve = d => { const t = lrcDe(); t.aj = Math.round(((t.aj || 0) + d) * 10) / 10; guardar(); pinta(); render(); };
    el('antes').onclick = () => mueve(-.5); el('despues').onclick = () => mueve(.5);
    el('quitar').onclick = () => { delete letras._lrc[song.id]; guardar(); pinta(); render(); };
    el('traer').onclick = async () => {
      el('info').textContent = 'Buscando en lrclib.net…';
      try {
        const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: nombre, artist_name: artista }));
        const todas = (await r.json()).filter(x => x.syncedLyrics && !/ac[uú]stic|live|en vivo/i.test((x.trackName || '') + ' ' + (x.albumName || '')) === !q.acustica), total = lineaDeTiempo().total;
        const pref = q.album ? todas.filter(x => (x.albumName || '').toLowerCase().includes(q.album.toLowerCase())) : [];
        const e = (pref.length ? pref : todas).sort((a, b) => Math.abs(a.duration - total) - Math.abs(b.duration - total))[0];
        if (!dlg.open || id() !== song.id) return;
        if (!e) { el('info').textContent = 'No la encontré. Puedes pegarla a mano.'; return; }
        const l = leerLrc(e.syncedLyrics);
        (letras._lrc = letras._lrc || {})[song.id] = { l, dur: e.duration, album: e.albumName || '', aj: 0 };
        if (!letras[song.id]) letras[song.id] = e.plainLyrics || l.map(x => x[1]).join('\n');
        if (!el('texto').value.trim()) el('texto').value = letras[song.id];
        guardar(); pinta(); render();
      } catch (e) { if (dlg.open) el('info').textContent = 'No me pude conectar. Revisa internet y prueba otra vez.'; }
    };
    el('guardar').onclick = () => {
      const txt = el('texto').value, hoja = letras._hoja = letras._hoja || {};
      if (txt.trim() && conAcordes(txt)) hoja[song.id] = txt;
      else { delete hoja[song.id]; if (txt.trim()) letras[song.id] = txt; else delete letras[song.id]; }
      guardar(); dlg.close(); render();
      const h = mapaHoja();
      if (h?.distintos) notify(`${h.distintos} de ${h.total} acordes de la hoja no coinciden. Van subrayados.`);
    };
    pinta();
  }
  // Afinar una parte: qué palabras caen en cada compás
  function editarParte(k) {
    const song = api.song(), t = s.cola[k], sec = song.sections[t.i], ms = measures(sec, false), clave = claveParte(k);
    const lugares = s.cola.map((x, n) => x.i === t.i && !x.tab ? n : -1).filter(n => n >= 0), veces = lugares.length, vez = +clave.split('#')[1];
    abrir('Letra de ' + corto(sec), `${veces > 1 ? `<label>Vez <select data-id="vez">${lugares.map((n, x) => `<option value="${n}" ${x === vez ? 'selected' : ''}>${x + 1} de ${veces}</option>`).join('')}</select></label>` : ''}<p>Una frase por línea. Usa <b>|</b> para marcar dónde empieza cada compás.</p>
      <div class="ho-estrofas" data-id="estrofas"></div><textarea data-id="texto" aria-label="Letra de la parte"></textarea><div class="ho-vista" data-id="vista"></div>
      <footer><button data-id="borrar">Borrar</button><button class="main" data-id="guardar">Guardar</button></footer>`);
    const texto = el('texto'), vista = () => {
      const v = repartirLetra(texto.value, ms.length);
      el('vista').innerHTML = ms.map((m, i) => `<div><b>${esc(m.num ?? i + 1)} · ${esc(api.name(m.chord))}</b>${esc(v[i] || '–')}</div>`).join('');
    };
    texto.value = letraParte(k); texto.oninput = vista;
    for (const e of String(letras[song.id] || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean)) {
      const b = document.createElement('button');
      b.textContent = e.split('\n')[0]; b.onclick = () => { texto.value = e; vista(); };
      el('estrofas').append(b);
    }
    const anota = txt => {
      const p = letras._partes = letras._partes || {}, c = p[song.id] = p[song.id] || {};
      if (txt.trim()) c[clave] = txt; else delete c[clave];
      guardar(); render();
    }, fin = txt => { anota(txt); dlg.close(); };
    el('guardar').onclick = () => fin(texto.value); el('borrar').onclick = () => fin('');
    if (veces > 1) el('vez').onchange = e => { anota(texto.value); editarParte(+e.target.value); };
    vista();
  }
  return { mount, render, grupos, aviso, reset() { libre = 0; } };
}
