/* Púa · motor de las canciones: sonido, reloj, estado y dibujos.
   Las pantallas son tutorial.js (Simple) y ensayo.js (Avanzado). hoja.js pone la letra. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);

  /* ---------- Sonido ---------- */
  // Cuerda 1 = Mi agudo (329,63 Hz) … cuerda 6 = Mi grave (82,41 Hz)
  const STRING_BASE_FREQ = { 6: 82.41, 5: 110.00, 4: 146.83, 3: 196.00, 2: 246.94, 1: 329.63 };
  const cejillo = () => (getSong() && getSong().capo) || 0;

  class AcousticEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
    }

    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.72;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    playClick(isAccent = false, isCountIn = false) {
      this.ensure();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const f = isCountIn ? (isAccent ? 1360 : 980) : (isAccent ? 1180 : 770);
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.52, now + 0.045);

      g.gain.setValueAtTime(isAccent ? 0.34 : 0.19, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    // Guitarra modelada (guitarra.js)
    get guitar() {
      if (!this._guitar) this._guitar = Guitarra.crear(this.ctx, this.master);
      return this._guitar;
    }

    // Apaga las notas que sigan sonando
    silence() {
      if (this._guitar) this._guitar.cortar();
    }

    playNote(s, f, options = {}) {
      this.ensure();
      const tech = options.tech || '';
      let duration = options.duration || 1.1;
      let vel = (options.volume || 0.2) * 2.1;

      if (tech === 'staccato') duration = Math.min(duration, 0.17);
      else if (tech === 'let-ring' || tech === 'tie') duration = Math.max(duration, 2.1);
      const soft = tech === 'pull-off-target' || tech === 'hammer-on-target';
      if (soft) vel *= 0.8;

      this.guitar.tocar({
        freq: STRING_BASE_FREQ[s] * Math.pow(2, (f + cejillo()) / 12),
        t: options.startTime || this.ctx.currentTime,
        dur: duration,
        vel,
        cuerda: s,
        bend: tech === "bend" ? 2 : 0,
        suave: soft,
        corta: tech === 'staccato'
      });
    }

    playTabEvent(ev, beatSec, isBeginnerMode) {
      if (ev.tech === 'rest') return;
      if (ev.mutedStrings) this.playMutedStrum(ev.mutedStrings);
      const notes = (isBeginnerMode && ev.begNotes) ? ev.begNotes : (ev.notes || []);
      if (!notes.length) return;

      this.ensure();
      const baseTime = this.ctx.currentTime;
      const durSec = Math.max(0.18, ev.dur * beatSec * 1.15);

      if (ev.tech === 'arpeggio' || notes.length > 1) {
        const ordered = [...notes].sort((a, b) => ev.pick === 'U' ? a.s - b.s : b.s - a.s);
        const spread = ev.pick ? Math.min(.015, ev.dur * beatSec * .45 / Math.max(1,notes.length-1)) : .025;
        ordered.forEach((n, idx) => {
          this.playNote(n.s, n.f, {
            startTime: baseTime + idx * spread,
            duration: Math.max(durSec, 1.45),
            volume: 0.16,
            tech: ev.tech === 'hammer-on-target' ? ev.tech : 'let-ring'
          });
        });
      } else {
        const n = notes[0];
        this.playNote(n.s, n.f, {
          startTime: baseTime,
          duration: durSec,
          volume: 0.21,
          tech: ev.tech || ''
        });
      }
    }

    strumChordFrets(frets, mode = 'strum', volume = 0.14, duration = 1.4) {
      this.ensure();
      const now = this.ctx.currentTime;
      const stepDelay = mode === 'arpeggio' ? 0.11 : 0.025;
      const indices = mode === 'up' ? [5,4,3,2,1,0] : [0,1,2,3,4,5];
      let idxCount = 0;

      indices.forEach((i) => {
        const f = frets[i];
        if (f !== undefined && f >= 0) {
          const s = 6 - i; // frets[0]=string 6 (E), frets[5]=string 1 (e)
          this.playNote(s, f, {
            startTime: now + idxCount * stepDelay + (idxCount ? Math.random() * 0.004 : 0),
            duration: mode === 'arpeggio' ? 1.7 : duration,
            volume: volume * (0.88 + Math.random() * 0.2),
            tech: 'let-ring'
          });
          idxCount++;
        }
      });
    }

    // Rasgueo con las cuerdas tapadas («chuck»)
    playMutedStrum(strings = [6, 5, 4, 3, 2, 1]) {
      this.ensure();
      const now = this.ctx.currentTime;
      strings.forEach((s, i) => {
        this.guitar.tocar({ freq: STRING_BASE_FREQ[s] * 2, t: now + i * 0.006, dur: 0.12, vel: 0.22, cuerda: s, apagada: true });
      });
    }
  }

  const audio = new AcousticEngine();

  let seccionLista = null;
  function precargarSeccion() {
    const sec = getSection();
    if (!sec || sec === seccionLista) return;
    seccionLista = sec;
    const notas = [];
    const nota = (s, f, vel) => notas.push({ freq: STRING_BASE_FREQ[s] * Math.pow(2, (f + cejillo()) / 12), cuerda: s, vel });
    (sec.tabMeasures || []).forEach(m => (m.events || []).forEach(ev => {
      const varias = (ev.notes || []).length > 1;
      [...(ev.notes || []), ...(ev.begNotes || [])].forEach(n => nota(n.s, n.f, varias ? 0.34 : 0.44));
    }));
    (sec.chordMeasures || []).forEach(m => {
      const v = m.chord && getChordVoicing(m.chord);
      if (v) v.frets.forEach((f, i) => { if (f >= 0) { nota(6 - i, f, 0.3); nota(6 - i, f, 0.18); } });
    });
    Guitarra.preparar(notas);
  }

  /* ---------- Canciones y estado ---------- */
  const STORE_STATE = 'guitarlab_state_v2', STORE_CUSTOM_SONGS = 'guitarlab_custom_songs_v2';
  const songLibrary = Repertorio.build();
  // Las canciones propias se suman; si repiten un id, reemplazan a la incluida
  for (const song of Ruta.customSongs()) {
    const copia = { transitions: {}, specialChords: [], ...song, chords: song.chords || {} };
    const k = songLibrary.findIndex(x => x.id === song.id);
    if (k >= 0) songLibrary[k] = copia; else songLibrary.push(copia);
  }

  // Si un compás trae varios acordes, cada uno sabe en qué pulso entra: así la cuenta va 1-2-3-4
  for (const sec of songLibrary.flatMap(x => x.sections)) {
    const l = sec.chordMeasures || [];
    for (let i = 0, j; i < l.length; i = j) {
      for (j = i + 1; j < l.length && l[j].num != null && l[j].num === l[i].num;) j++;
      if (j - i < 2 || l[i].barBeats) continue;
      const total = l.slice(i, j).reduce((n, m) => n + (m.beats || 4), 0);
      for (let k = i, pulso = 0; k < j; pulso += l[k++].beats || 4) Object.assign(l[k], { barBeats: total, beatOffset: pulso });
    }
  }

  const state = {
    songId: songLibrary[0].id, sectionIndex: 0,
    cola: [], colaPos: 0, completa: false,   // tramos que se tocan seguidos
    hybridPlayTarget: 'tab',                 // en partes mixtas: 'tab' o 'chords'
    measureIdx: 0, step16: 0,                // compás y subdivisión que suenan
    activeEventKey: null,                    // nota encendida, `compás:evento`
    voicingMode: 'beg',                      // 'beg' (fácil) | 'orig'
    anclado: localStorage.getItem('guitarlab_anclado') === '1',
    speedPct: 55, autoSpeedEnabled: false, loopCount: 0,
    isPlaying: false, isCountingIn: false, countInRemaining: 0,
    countInEnabled: true, metronomeEnabled: true, guitarEnabled: true,
    mastered: {}
  };
  const guardado = Ruta.read(STORE_STATE, {});
  if (guardado.mastered) state.mastered = guardado.mastered;
  function saveState() {
    try { localStorage.setItem(STORE_STATE, JSON.stringify({ ...guardado, mastered: state.mastered })); } catch (e) { /* sin espacio */ }
  }

  function getSong() { return songLibrary.find(s => s.id === state.songId) || songLibrary[0]; }
  function getSection() { const song = getSong(); return song.sections[state.sectionIndex] || song.sections[0]; }

  // Partes que se tocan seguidas: cada elemento es {i: sección, tab: bool, a, b: primer y último compás (índices)}
  function medidasDe(sec, tab) { return (tab ? sec.tabMeasures : sec.chordMeasures) || []; }
  function tramos(entrada) {
    const [id, a, b] = Array.isArray(entrada) ? entrada : [entrada];
    const song = getSong(), i = song.sections.findIndex(x => x.id === id);
    if (i < 0) return [];
    const sec = song.sections[i], out = [];
    if (a !== 'tab' && a !== undefined) {
      const l = medidasDe(sec, false), x = l.findIndex(m => m.num >= a);
      let y = -1; l.forEach((m, k) => { if (m.num <= b) y = k; });
      if (x >= 0 && y >= x) out.push({ i, tab: false, a: x, b: y });
      return out;
    }
    for (const tab of [true, false]) {
      const l = medidasDe(sec, tab);
      if (l.length && !(a === 'tab' && !tab)) out.push({ i, tab, a: 0, b: l.length - 1 });
    }
    return out;
  }

  function cargarTramo(k) {
    const t = state.cola[k];
    if (!t) return;
    state.colaPos = k;
    state.sectionIndex = t.i;
    state.hybridPlayTarget = t.tab ? 'tab' : 'chords';
    state.measureIdx = t.a;
    state.step16 = 0;
    state.activeEventKey = null;
    dibujar();
  }
  function armarCola(cola, completa) {
    stopPlayback();
    state.cola = cola;
    state.completa = !!completa;
    state.loopCount = 0;
    cargarTramo(0);
  }

  function isTabActive() {
    if(leccion?.custom)return !!leccion.custom[0]?.events;
    const sec = getSection();
    return sec.type === 'tab' || (sec.type === 'hybrid' && state.hybridPlayTarget === 'tab');
  }

  // Pasos en que se divide cada pulso: 4 (semicorcheas) o lo que diga el compás (3 = tresillos)
  const pasos = m => (m && m.sub) || 4;

  function getActiveMeasures() {
    if(leccion?.custom)return leccion.custom;
    const sec = getSection();
    if (sec.type === 'tab') return sec.tabMeasures || [];
    if (sec.type === 'chords') return sec.chordMeasures || [];
    // hybrid
    return state.hybridPlayTarget === 'tab' ? (sec.tabMeasures || []) : (sec.chordMeasures || []);
  }

  function getEffectiveBpm() {
    const sec = getSection();
    const tempo = sec.baseBpm * state.speedPct / 100;
    return Math.max(30, state.speedPct === 100 ? tempo : Math.round(tempo));
  }

  // Con «Anclar arriba», Am7 suena como A7sus4 y C como Cadd9 (solo en las canciones que lo permiten)
  function altDe(k) { const a = getSong().alternativas; return (state.anclado && a && a[k]) || k; }
  function nombreDe(k) { const j = altDe(k); return getSong().chords[j]?.display || j; }

  function getChordVoicing(key, modeOverride = null) {
    const song = getSong();
    const entry = song.chords && song.chords[altDe(key)];
    if (!entry) return null;
    const m = modeOverride || state.voicingMode;
    return m === 'beg' ? (entry.beg || entry.orig) : entry.orig;
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('on'), 2500);
  }

  /* ---------- Dibujos ---------- */
  function renderChordSVG(voicing, size = 'large') {
    if (!voicing) return '';
    const isLarge = size === 'large';
    const w = isLarge ? 182 : 144;
    const h = isLarge ? 204 : 164;
    const pL = isLarge ? 32 : 26;
    const pR = isLarge ? 18 : 14;
    const pT = isLarge ? 32 : 26;
    const pB = isLarge ? 18 : 14;

    const gW = w - pL - pR;
    const gH = h - pT - pB;
    const sGap = gW / 5;
    const fGap = gH / 5;
    const r = isLarge ? 10 : 8;
    const baseFret = voicing.baseFret || 1;

    let svg = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" class="select-none">`;

    if (baseFret > 1) {
      svg += `<text x="${pL - 8}" y="${pT + fGap * 0.5 + 4}" text-anchor="end" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="${isLarge ? 11.5 : 10}" font-weight="700">${baseFret}fr</text>`;
    }

    // Nut or top fret
    if (baseFret === 1) {
      svg += `<rect x="${pL - 1}" y="${pT - 3}" width="${gW + 2}" height="5" rx="2" fill="var(--nut-color)" />`;
    } else {
      svg += `<line x1="${pL}" y1="${pT}" x2="${pL + gW}" y2="${pT}" stroke="var(--fret-line)" stroke-width="1.5" />`;
    }

    // Frets
    for (let f = 1; f <= 5; f++) {
      const y = pT + f * fGap;
      svg += `<line x1="${pL}" y1="${y}" x2="${pL + gW}" y2="${y}" stroke="var(--fret-line)" stroke-width="1.3" />`;
    }

    // Strings
    for (let s = 0; s < 6; s++) {
      const x = pL + s * sGap;
      svg += `<line x1="${x}" y1="${pT}" x2="${x}" y2="${pT + gH}" stroke="var(--string-line)" stroke-width="${(1.9 - s * 0.15).toFixed(2)}" />`;
    }

    // Open / Muted
    voicing.frets.forEach((f, s) => {
      const x = pL + s * sGap;
      const y = pT - 12;
      if (f === -1) {
        svg += `<text x="${x}" y="${y + 3}" text-anchor="middle" fill="var(--text-faint)" font-family="JetBrains Mono, monospace" font-size="${isLarge ? 12 : 10}" font-weight="600">×</text>`;
      } else if (f === 0) {
        svg += `<circle cx="${x}" cy="${y - 1}" r="${isLarge ? 4.2 : 3.5}" fill="none" stroke="var(--text-muted)" stroke-width="1.5" />`;
      }
    });

    // Barre
    if (voicing.barre) {
      const rel = voicing.barre.fret - baseFret;
      if (rel >= 0 && rel < 5) {
        const x1 = pL + voicing.barre.from * sGap - r * 0.85;
        const x2 = pL + voicing.barre.to * sGap + r * 0.85;
        const y = pT + (rel + 0.5) * fGap - r * 0.82;
        const bh = r * 1.64;
        svg += `<rect x="${x1}" y="${y}" width="${x2 - x1}" height="${bh}" rx="${bh / 2}" fill="var(--accent)" opacity="0.92" />`;
        svg += `<text x="${(x1 + x2) / 2}" y="${y + bh / 2 + 3.8}" text-anchor="middle" fill="var(--dot-text)" font-family="JetBrains Mono, monospace" font-size="${isLarge ? 10.5 : 9}" font-weight="700">1</text>`;
      }
    }

    // Finger dots
    voicing.frets.forEach((f, s) => {
      if (f > 0) {
        if (voicing.barre && f === voicing.barre.fret && s >= voicing.barre.from && s <= voicing.barre.to && voicing.fingers[s] === '1') return;
        const rel = f - baseFret;
        if (rel >= 0 && rel < 5) {
          const cx = pL + s * sGap;
          const cy = pT + (rel + 0.5) * fGap;
          const finger = voicing.fingers[s] || '';
          svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--accent)" />`;
          if (finger) {
            svg += `<text x="${cx}" y="${cy + (isLarge ? 3.8 : 3.2)}" text-anchor="middle" fill="var(--dot-text)" font-family="JetBrains Mono, monospace" font-size="${isLarge ? 10.5 : 9}" font-weight="700">${finger}</text>`;
          }
        }
      }
    });

    // Bottom string labels
    ['E','A','D','G','B','e'].forEach((lbl, s) => {
      svg += `<text x="${pL + s * sGap}" y="${h - 3}" text-anchor="middle" fill="var(--text-faint)" font-family="JetBrains Mono, monospace" font-size="9">${lbl}</text>`;
    });

    svg += `</svg>`;
    return svg;
  }

  // Un compás de tablatura. `actual` muestra el cabezal y `vivo` enciende la nota que suena
  function dibujarCompas(m, mIdx, actual, vivo = true, medida = null) {
    const isBeg = state.voicingMode === 'beg', stringLabels = ['e', 'B', 'G', 'D', 'A', 'E'];
    // `medida` ajusta el dibujo a su celda: las notas quedan del mismo tamaño y cambia la separación
    const W = medida ? medida.ancho : 420;
    const H = medida ? medida.alto : 148;
    const pL = 24;
    const pR = 14;
    const pT = 26;
    const strGap = 15.5;
    const staffH = strGap * 5;
    const usableW = W - pL - pR;
    const beats = m.beats || 4;

    let svg = `<svg viewBox="0 ${medida ? 4 : 0} ${W} ${medida ? H - 4 : H}" xmlns="http://www.w3.org/2000/svg">`;

    // Beat guide vertical ticks
    for (let b = 0; b < beats; b++) {
      const bx = pL + (b / beats) * usableW + 8;
      svg += `<line x1="${bx}" y1="${pT - 2}" x2="${bx}" y2="${pT + staffH + 2}" stroke="var(--border-color)" stroke-width="0.8" stroke-dasharray="2 3" />`;
    }

    // Barlines
    svg += `<line x1="${pL}" y1="${pT}" x2="${pL}" y2="${pT + staffH}" stroke="var(--border-strong)" stroke-width="1.6" />`;
    svg += `<line x1="${W - pR}" y1="${pT}" x2="${W - pR}" y2="${pT + staffH}" stroke="var(--border-strong)" stroke-width="1.8" />`;

    // 6 horizontal string lines
    for (let s = 0; s < 6; s++) {
      const y = pT + s * strGap;
      svg += `<line x1="${pL}" y1="${y}" x2="${W - pR}" y2="${y}" stroke="var(--string-line)" stroke-width="0.9" opacity="0.7" />`;
      svg += `<text x="9" y="${y + 3.5}" text-anchor="middle" fill="var(--text-faint)" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">${stringLabels[s]}</text>`;
    }

    // Playhead bar if currently playing this measure
    if (actual && state.isPlaying && !state.isCountingIn) {
      const curBeatPos = state.step16 / pasos(m);
      const px = pL + (curBeatPos / beats) * usableW + 14;
      svg += `<line x1="${px}" y1="${pT - 12}" x2="${px}" y2="${pT + staffH + 24}" stroke="var(--accent)" stroke-width="2" opacity="0.55" />`;
    }

    // Events
    (m.events || []).forEach((ev, evIdx) => {
      const x = pL + (ev.beat / beats) * usableW + 14;
      const evKey = `${mIdx}:${evIdx}`;
      const isActiveEv = vivo && state.activeEventKey === evKey;

      svg += `<g>`;

      if (ev.tech === 'rest') {
        const ry = pT + 2.5 * strGap;
        const sym = ev.dur >= 4 ? '𝄻 (4t)' : ev.dur >= 1 ? '𝄽' : '𝄾';
        svg += `<rect x="${x - 16}" y="${ry - 10}" width="32" height="20" rx="5" fill="${isActiveEv ? 'var(--accent-soft)' : 'var(--bg-elevated)'}" stroke="${isActiveEv ? 'var(--accent)' : 'var(--border-color)'}" stroke-width="1" />`;
        svg += `<text x="${x}" y="${ry + 4}" text-anchor="middle" fill="${isActiveEv ? 'var(--accent)' : 'var(--text-muted)'}" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600">${sym}</text>`;
      } else {
        const notes = (isBeg && ev.begNotes) ? ev.begNotes : (ev.notes || []);

        // Chord label or technique badge above staff
        if (ev.chordLabel) {
          const lbl = (isBeg && ev.begNotes) ? `${ev.chordLabel}*` : ev.chordLabel;
          svg += `<text x="${x}" y="${pT - 12}" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">${lbl}</text>`;
        } else if (ev.tech === 'staccato') {
          svg += `<circle cx="${x}" cy="${pT - 9}" r="2.2" fill="var(--accent)" />`;
        } else if (ev.tech === 'pull-off') {
          const nextEv = m.events[evIdx + 1];
          if (nextEv) {
            const nx = pL + (nextEv.beat / beats) * usableW + 14;
            const midX = (x + nx) / 2;
            svg += `<path d="M ${x} ${pT - 6} Q ${midX} ${pT - 15} ${nx} ${pT - 6}" fill="none" stroke="var(--accent)" stroke-width="1.2" />`;
            svg += `<text x="${midX}" y="${pT - 15}" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">${isBeg ? 'p(opc)' : 'p'}</text>`;
          }
        } else if (ev.tech === 'let-ring' && evIdx === 0) {
          svg += `<text x="${x}" y="${pT - 11}" text-anchor="start" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5" font-style="italic">let ring ───</text>`;
        }

        // Arpeggio vertical wave symbol
        if (ev.tech === 'arpeggio' && notes.length > 1) {
          const topS = Math.min(...notes.map(n => n.s));
          const botS = Math.max(...notes.map(n => n.s));
          const y1 = pT + (topS - 1) * strGap;
          const y2 = pT + (botS - 1) * strGap;
          svg += `<line x1="${x - 12}" y1="${y1}" x2="${x - 12}" y2="${y2}" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="2 2" />`;
        }

        // Una cuerda apagada se marca con una cruz.
        const marks = (ev.mutedStrings || []).map(s => ({s, f:'×'}));
        [...notes, ...marks].forEach((n) => {
          const y = pT + (n.s - 1) * strGap;
          const pillW = n.f >= 10 ? 19 : 15;
          svg += `<rect x="${x - pillW / 2}" y="${y - 7}" width="${pillW}" height="14" rx="4" fill="${isActiveEv ? 'var(--accent)' : 'var(--bg-card)'}" stroke="${isActiveEv ? 'var(--accent)' : 'var(--border-strong)'}" stroke-width="1.1" />`;
          svg += `<text x="${x}" y="${y + 3.6}" text-anchor="middle" fill="${isActiveEv ? 'var(--dot-text)' : 'var(--text-main)'}" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">${n.f}</text>`;
        });

        // Bottom row: Left-hand finger + Pick direction
        const mainFinger = notes.length === 1 && notes[0].finger > 0 ? `d${notes[0].finger}` : (notes.length === 1 && notes[0].finger === 0 ? '0' : '');
        const pickSym = ev.pick === 'D' ? '↓' : ev.pick === 'U' ? '↑' : '';

        if (mainFinger) {
          svg += `<text x="${x}" y="${pT + staffH + 14}" text-anchor="middle" fill="var(--text-muted)" font-family="JetBrains Mono, monospace" font-size="8.5">${mainFinger}</text>`;
        }
        if (pickSym) {
          svg += `<text x="${x}" y="${pT + staffH + 26}" text-anchor="middle" fill="var(--accent)" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">${pickSym}</text>`;
        }
      }

      svg += `</g>`;
    });

    svg += `</svg>`;
    return svg;
  }

  /* ---------- Ejercicios que preparan cada parte ---------- */
  const PRACTICAS = {
    md3: 'Cambios de cuerda con alternada', md5: 'Saltos de cuerda', md6: 'Semicorcheas a tempo',
    md8: 'Cruce de 2 cuerdas: por fuera y por dentro', md9: 'Una nota por cuerda (arpegio con alternada)',
    md10: 'Cuerda pedal: ir y volver', md11: 'Octavas saltando una cuerda', md12: 'Frase que camina por las cuerdas',
    c6: 'Dos acordes por compás', mi5: 'Cejilla: de Fa mini a Fa completo',
    r2: 'Corcheas continuas ↓↑', r7: 'Ritmo en 6/8 (balada y cueca)'
  };
  window.PRACTICAS = PRACTICAS;
  // Mira lo que pide la parte (cuerdas, saltos, ritmo, cejillas) y elige hasta 3 ejercicios
  function practicasDe(sec, chords) {
    if (sec.practica) return sec.practica;
    const out = [], suma = (les, why) => { if (out.length < 3 && !out.some(x => x.les === les)) out.push({ les, why }); };
    const evs = (sec.tabMeasures || []).flatMap(m => m.events || []).filter(e => e.notes && e.notes.length);
    let cambios = 0, saltos = 0, seguidas = 0, rachas = 0;
    for (let i = 1; i < evs.length; i++) {
      const a = evs[i - 1].notes, b = evs[i].notes, d = a.length === 1 && b.length === 1 ? Math.abs(a[0].s - b[0].s) : 0;
      if (d) cambios++;
      if (d > 1) saltos++;
      seguidas = d === 1 ? seguidas + 1 : 0;
      if (seguidas === 3) rachas++;
    }
    if (saltos >= 2) suma('md5', 'salta cuerdas');
    if (rachas) suma('md9', 'recorre cuerdas seguidas');
    if (cambios >= 3) { suma('md8', 'cambia mucho de cuerda'); suma('md3', 'alterna al cruzar'); }
    if (evs.some(e => e.dur <= 0.25)) suma('md6', 'tiene notas rápidas');
    if (evs.length) suma('md3', 'ordena la púa');
    const ms = sec.chordMeasures || [];
    if (ms.length) {
      if (/6\/8/.test(sec.meterLabel || '')) suma('r7', 'va en 6/8');
      if (ms.some((m, i) => m.num !== undefined && ms[i + 1] && ms[i + 1].num === m.num)) suma('c6', 'cambia dos veces por compás');
      if (ms.some(m => { const p = (chords?.[m.chord]?.orig?.frets || []).filter(x => x > 0); return p.length >= 5 && p.filter(x => x === Math.min(...p)).length >= 2; })) suma('mi5', 'usa cejilla');
      if (ms.some(m => (m.strum || '').includes('↑'))) suma('r2', 'rasgueo abajo y arriba');
      suma('c6', 'afirma los cambios de acorde');
    }
    return out;
  }

  /* ---------- Reloj ---------- */
  let ensayo = null, leccion = null, playTimer = null;
  function dibujar() {
    try { precargarSeccion(); } catch (e) { /* suena igual, con la primera nota más lenta */ }
    if (leccion?.open) leccion.draw();
    else if (ensayo?.open) ensayo.draw(true);
  }

  function stopPlayback() {
    audio.silence();
    clearTimeout(playTimer);
    playTimer = null;
    state.isPlaying = state.isCountingIn = false;
    ensayo?.stopped();
    dibujar();
  }

  function startPlayback() {
    audio.ensure();
    const list = getActiveMeasures(), tramo = state.cola[state.colaPos];
    if (!list.length) return;
    if (tramo && (state.measureIdx < tramo.a || state.measureIdx > tramo.b)) state.measureIdx = tramo.a;
    state.isPlaying = true;
    state.step16 = 0;
    state.isCountingIn = state.countInEnabled;
    if (state.isCountingIn) {
      const first = list[state.measureIdx];
      state.countInRemaining = (first.barBeats || first.beats || 4) + 1;
    }
    ensayo?.started();
    nextAt = performance.now();
    tickEngine();
  }

  // Cada paso se agenda contra el reloj: los retrasos no se acumulan
  let nextAt = 0;
  function schedule(ms) {
    const now = performance.now();
    nextAt = (now - nextAt > 500) ? now + ms : nextAt + ms;
    playTimer = setTimeout(tickEngine, Math.max(0, nextAt - now));
  }

  function tickEngine() {
    if (!state.isPlaying) return;
    const beatSec = 60 / getEffectiveBpm(), list = getActiveMeasures(), m = list[state.measureIdx] || list[0], sub = pasos(m);

    // Cuenta de entrada: el número queda visible hasta el siguiente clic
    if (state.isCountingIn && --state.countInRemaining === 0) state.isCountingIn = false;
    if (state.isCountingIn) {
      if (state.metronomeEnabled) audio.playClick(state.countInRemaining === (m.barBeats || m.beats), true);
      if (leccion.open) leccion.tick(); else ensayo.draw();
      return schedule(beatSec * 1000);
    }

    const enPulso = state.step16 % sub === 0, pulso = state.step16 / sub;
    if (enPulso && state.metronomeEnabled) audio.playClick(pulso === 0 && !m.beatOffset, false);

    if (isTabActive()) {
      (m.events || []).forEach((ev, k) => {
        if (Math.abs(ev.beat - pulso) >= 0.001) return;
        if (state.guitarEnabled) audio.playTabEvent(ev, beatSec, state.voicingMode === 'beg');
        state.activeEventKey = `${state.measureIdx}:${k}`;
      });
    } else if (state.guitarEnabled && m.chord) {
      // Cada signo del rasgueo escrito suena en su lugar (↓ baja, ↑ sube, X tapado, · silencio)
      const v = getChordVoicing(m.chord), g = (m.strum || '↓').trim().split(/\s+/), total = (m.beats || 4) * sub;
      const cada = total % g.length === 0 ? total / g.length : total;
      const golpe = state.step16 % cada === 0 ? g[state.step16 / cada] : null, suena = beatSec * (cada / sub) * 3;
      if (golpe === 'X') audio.playMutedStrum();
      else if (golpe === '↓' && v) audio.strumChordFrets(v.frets, 'strum', state.step16 === 0 ? 0.14 : 0.1, suena);
      else if (golpe === '↑' && v) audio.strumChordFrets(v.frets, 'up', 0.08, suena);
    }

    if (leccion.open) leccion.tick();
    else if (enPulso) ensayo.pulse();
    else ensayo.step();

    if (++state.step16 >= (m.beats || 4) * sub) {
      state.step16 = 0;
      state.measureIdx++;
      const tramo = state.cola[state.colaPos];
      if (state.measureIdx > (tramo ? tramo.b : list.length - 1)) {
        state.measureIdx = tramo ? tramo.a : 0;
        const k = tramo ? (state.colaPos + 1) % state.cola.length : 0;
        if (k === 0) {
          // Vuelta completa: la pantalla decide si termina aquí
          if (leccion.open ? leccion.lap() : ensayo.finished()) return;
          state.loopCount++;
          if (state.autoSpeedEnabled && state.loopCount % 2 === 0 && state.speedPct < 100) {
            state.speedPct = Math.min(100, state.speedPct + 5);
            showToast(`Subiste a ${state.speedPct} %`);
          }
        }
        if (tramo) cargarTramo(k);
      }
    }
    schedule(beatSec * 1000 / sub);
  }

  /* ---------- Elegir canción ---------- */
  function selectSong(id) {
    stopPlayback();
    Object.assign(state, { cola: [], colaPos: 0, completa: false, measureIdx: 0, step16: 0, sectionIndex: 0, activeEventKey: null, loopCount: 0, songId: id });
    state.hybridPlayTarget = getSection().type === 'chords' ? 'chords' : 'tab';
    ensayo?.changed();
    leccion?.changed();
  }
  const whole = () => (getSong().form || getSong().sections.map(x => x.id)).flatMap(tramos);

  // De dónde sale el arreglo, consejos y tutoriales: lo mismo para los dos modos
  function about() {
    const { esc } = Ruta, song = getSong(), g = song.guide || {}, meta = Ruta.list().find(a => a.id === song.id) || {}, ref = Ruta.references[song.id];
    const link = (v, t) => `<a href="https://www.youtube.com/watch?v=${v}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`;
    const nota = song.studyNote || song.about || g.intro;
    const dlg = $('es-about');
    dlg.innerHTML = `<header><h2>${esc(meta.title || song.title)}</h2><button data-cerrar aria-label="Cerrar">×</button></header>
      <p>${esc(song.artist || '')}</p>${song.capo ? `<p><b>Cejillo en el traste ${esc(song.capo)}.</b> Los trastes se cuentan desde el cejillo.</p>` : ''}${nota ? `<p>${esc(nota)}</p>` : ''}
      ${(g.techniques || []).map(t => `<h3>${esc(t.title)}</h3><ul>${(t.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>`).join('')}
      ${ref ? `<h3>Para mirar y escuchar</h3><p class="ho-links">${link(ref.tutorial, 'Tutorial de ' + ref.teacher)}${ref.video ? link(ref.video, 'Versión original') : ''}${ref.uke ? link(ref.uke, 'En ukelele') : ''}</p><p>${esc([ref.note, 'Se abren en YouTube y pueden diferir de este arreglo.'].filter(Boolean).join(' '))}</p>` : ''}`;
    dlg.querySelector('[data-cerrar]').onclick = () => dlg.close();
    dlg.showModal();
  }

  const api = {
    state, song: getSong, measures: medidasDe, tramos, whole, load: cargarTramo, queue: armarCola, active: getActiveMeasures, isTab: isTabActive,
    play: startPlayback, pause: stopPlayback, bpm: getEffectiveBpm, step: pasos, audio, selectSong, library: () => songLibrary,
    voicing: getChordVoicing, name: nombreDe, alt: altDe, svg: renderChordSVG, tab: dibujarCompas,
    practices: practicasDe, practiceName: id => PRACTICAS[id], notify: showToast, saveMastery: saveState,
    draw: dibujar, about,
    // Las dos pantallas comparten canción: cambiar de modo no pierde el lugar
    // y el último modo elegido queda para la próxima canción
    mode(name, opts) { if (window.Estudio) Ruta.setMode(name); if (name === 'simple') { ensayo.close(); leccion.show(opts); } else { leccion.close(); ensayo.show(opts); } }
  };
  api.sheet = montarHoja(api);
  ensayo = montarEnsayo(api);
  leccion = montarLeccion(api);

  const params = new URLSearchParams(location.search), id = Ruta.songId(params.get('song'));
  if (songLibrary.some(x => x.id === id)) state.songId = id;
  api.mode(['simple', 'detalle'].includes(params.get('mode')) ? 'simple' : 'avanzado', { entry: params.get('mode') });
  addEventListener('pagehide', () => { if (state.isPlaying) stopPlayback(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) return; if (leccion.open) leccion.halt(); else if (state.isPlaying) stopPlayback(); });
  window.Estudio = api;
})();
