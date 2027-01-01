/* Modo Avanzado: la canción completa o las partes que elijas, con el reloj de motor.js.
   La canción se desliza sola en hoja.js. Cuatro formas de tocar: completa, partes, punto difícil en bucle y concierto. */
function montarEnsayo(api){
  const {state:s,song,measures,whole,load,queue,play,pause,voicing,name,step,notify,sheet}=api;
  const {esc,put,current,helps,art,outcomes}=Ruta;
  const params=new URLSearchParams(location.search),embedded=parent!==window&&params.has('mode');
  const $=id=>document.getElementById(id);
  const send=msg=>{if(embedded)parent.postMessage(msg,location.origin==='null'?'*':location.origin)};
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(+n)?Math.round(+n):min));
  let open=false,help=0,mode='libre';                      // mode: libre | enlace | concierto
  let from=0,to=0,goalAt=1;                                            // bucle del punto difícil
  let marked=null,complete=false,interrupted=false,initialSpeed=0,attempt=false; // pasada de concierto
  let seq=[],entries=[],groups=[],lastSave='',lastPaint='',warned=false,activeSince=0,ms=0,saving=null;

  const section=t=>song().sections[t.i],bars=t=>measures(section(t),t.tab),label=t=>section(t).name.replace(/^\d+\.\s*/,'');
  const at=()=>s.colaPos,items=()=>s.cola,meta=()=>Ruta.list().find(a=>a.id===s.songId);
  // Toda la canción, compás por compás, para ubicar bucles y dificultades
  function structure(){
    seq=whole();entries=[];
    seq.forEach((t,k)=>{
      const seen=new Set();
      bars(t).forEach((m,j)=>{
        const num=m.num??j;if(j<t.a||j>t.b||seen.has(num))return;
        seen.add(num);entries.push({k,j,num,part:label(t)})
      })
    })
  }
  function slice(a,b){
    const l=entries[a],r=entries[b],end=entries[b+1];
    if(!l||!r)return [];
    return seq.slice(l.k,r.k+1).map((t,i)=>({...t,a:i? t.a:l.j,b:l.k+i===r.k&&end?.k===r.k?end.j-1:t.b}));
  }
  function seconds(){
    return Math.round(seq.reduce((v,t)=>v+bars(t).slice(t.a,t.b+1).reduce((x,m)=>x+(m.beats||4),0)*60/Math.max(30,s.speedPct===100?section(t).baseBpm:Math.round(section(t).baseBpm*s.speedPct/100)),0))
  }

  /* ---------- Guardar y retomar ---------- */
  function persist(){
    if(!open||!embedded||!seq.length||!meta())return;
    const snap={revision:song().revision,speed:s.speedPct,queue:s.cola.map(({i,tab,a,b})=>({i,tab,a,b})),pos:at(),bar:s.measureIdx,part:s.sectionIndex,section:s.completa?'Canción completa':label(items()[at()]),
      whole:s.completa,voice:s.voicingMode,click:s.metronomeEnabled,guitar:s.guitarEnabled,count:s.countInEnabled,auto:s.autoSpeedEnabled,help,elegidas:mode==='libre'&&!s.completa,mode,from,to,goalAt,seconds:seconds()};
    const stamp=s.songId+JSON.stringify(snap);if(lastSave===stamp)return;
    try{put(s.songId,snap,true);lastSave=stamp}catch{if(!warned){warned=true;notify('No pude guardar el ensayo. Revisa el espacio del dispositivo.')}}
  }
  function options(r){
    help=clamp(r.help||0,0,5);s.speedPct=clamp(r.speed||55,30,100);
    from=clamp(r.from||0,0,entries.length-1);to=clamp(r.to??3,from,entries.length-1);goalAt=clamp(r.goalAt??1,0,seq.length-1);
    s.metronomeEnabled=r.click!==false;s.guitarEnabled=r.guitar!==false;s.countInEnabled=r.count!==false;s.autoSpeedEnabled=r.auto===true;
    if(r.voice)s.voicingMode=r.voice==='orig'?'orig':'beg'
  }
  function restore(){
    const r=current(s.songId),same=r.revision===song().revision,q=same?r.queue:null;
    mode='libre';
    const ok=Array.isArray(q)&&q.length&&q.length<1000&&q.every(t=>t&&song().sections[t.i]&&typeof t.tab==='boolean'&&Number.isInteger(t.a)&&Number.isInteger(t.b)&&t.a>=0&&t.b>=t.a&&t.b<bars(t).length);
    if(ok&&(r.mode==='enlace'||r.elegidas)){
      queue(q);load(clamp(r.pos,0,q.length-1));
      const t=items()[at()];s.measureIdx=clamp(r.bar??t.a,t.a,t.b);
      if(r.mode==='enlace')mode='enlace'
    }else{
      // Se abre siempre la canción entera, en el compás donde quedaste
      queue(seq,true);
      const t=ok&&q[clamp(r.pos,0,q.length-1)];
      if(t)place(r.whole?clamp(r.pos,0,seq.length-1):seq.findIndex(v=>v.i===t.i&&v.tab===t.tab&&v.a<=r.bar&&v.b>=r.bar),r.bar)
    }
  }
  function place(k,j){
    if(!seq[k])return;
    load(k);s.measureIdx=clamp(j??seq[k].a,seq[k].a,seq[k].b)
  }

  /* ---------- Pantalla ---------- */
  const root=document.createElement('section');root.id='ensayo';root.hidden=true;root.setAttribute('aria-label','Modo avanzado');document.body.append(root);
  root.innerHTML=`<header class="en-head"><button data-do="exit" aria-label="Volver a canciones">‹ <span>Canciones</span></button><div id="en-art"></div><div class="en-title"><h1 id="en-title"></h1><small id="en-artist"></small></div><button class="es-info" data-do="about" aria-label="Sobre esta canción">i</button><div class="es-modo" role="group" aria-label="Modo de práctica"><button data-do="simple" aria-pressed="false">Simple</button><button aria-pressed="true">Avanzado</button></div></header>
  <div class="en-body">
    <div class="en-options"><button data-do="whole">Completa</button><button data-do="parts">Partes</button><button data-do="links">Punto difícil</button><button data-do="concert">Concierto</button><button data-do="settings">Ajustes</button></div>
    <div id="en-seq" aria-label="Partes que suenan"></div>
    <div class="en-position"><span id="en-mode"></span><div id="en-beat" aria-label="Pulsos"></div><span id="en-bar"></span></div>
    <div id="en-track"><i></i></div>
    <div id="en-sheet"></div>
    <div class="en-extra"><details id="en-notes" class="pu-mapdetails"><summary>Mástil y notas en vivo</summary><div id="en-position-map"></div><div id="en-pitches"></div><div id="en-frets"></div></details>
    <div class="en-under"><span id="en-hint"></span><button data-do="mark" id="en-mark">Marcar dificultad</button></div></div>
    <div id="en-meter" role="status"></div>
  </div>
  <footer class="en-foot">
    <div class="en-trans"><button data-do="rewind" aria-label="Volver al inicio" title="Volver al inicio (Inicio)">↤</button><button data-do="play" id="en-play" title="Tocar o pausar (Espacio)"></button><button data-do="rate" id="en-rate">Terminar</button></div>
    <div class="en-tempo"><button data-do="slower" aria-label="Bajar velocidad" title="Bajar velocidad (↓)">−</button><button data-do="settings" id="en-tempo"></button><button data-do="faster" aria-label="Subir velocidad" title="Subir velocidad (↑)">+</button></div>
    <button data-do="mic" id="en-mic">● Grabar</button>
  </footer><dialog id="en-pop" aria-labelledby="en-question"></dialog>`;
  const pop=$('en-pop'),live=$('en-notes'),notation=Ruta.read('gd1',{})?.study?.lang;
  const ir=(k,j)=>{const p=s.isPlaying;pause();load(k);if(j!=null)s.measureIdx=j;draw(true);if(p&&mode!=='concierto')play();$('en-play').focus({preventScroll:true})};
  sheet.mount($('en-sheet'),ir);
  function drawMap(t,m){
    live.hidden=help>=3;if(live.hidden||!live.open)return;
    const capo=Number(song().capo)||0, lang=[0,1,2].includes(notation)?notation:0;
    let notes=[],shape=[],v,muted=false;
    if(t.tab){
      const ev=(m.events||[]).filter(e=>e.beat<=s.step16/step(m)+.001).at(-1);
      muted=ev?.tech==='mute';
      const ns=s.voicingMode==='beg'&&ev?.begNotes?ev.begNotes:ev?.notes;
      if(ev?.tech!=='rest')notes=(ns||[]).map(n=>[6-n.s,+n.f])
    }else{
      v=voicing(m.chord);
      shape=(v?.frets||[]).map((f,i)=>[i,f]).filter(p=>Number.isInteger(p[1])&&p[1]>=0);
      notes=shape
    }
    Diapason.follow($('en-position-map'),notes,{capo,lang,shape});
    $('en-pitches').textContent=(capo?'Cejillo '+capo+' · Trastes de TAB relativos al cejillo. ':'')+(t.tab?(Diapason.caption(notes,capo,lang)||(muted?'Apagado':'Silencio')):'Posición de '+name(m.chord)+' · T = traste · D = dedo');
    $('en-frets').innerHTML=v?Diapason.strip(v.frets,lang,capo,v.fingers):''
  }
  live.ontoggle=()=>{if(!open)return;try{put(s.songId,{live:live.open})}catch{notify('No se guardó la vista del mástil.')}draw(true)};

  function show(o={}){
    if(open)return;
    structure();if(!seq.length)return;
    options(current(s.songId));if(!o.whole&&o.part==null)restore();
    open=true;root.hidden=false;live.open=!!current(s.songId).live;lastPaint='';
    if(o.speed)s.speedPct=clamp(o.speed,30,100);
    if(o.whole||Number.isInteger(o.part)){reset('libre',seq,true);if(o.part!=null)place(seq.findIndex(v=>v.i===o.part),null)}
    else if(o.entry==='concierto')concert();
    else if(o.entry==='enlace'){const l=current(s.songId).last;linkAt(clamp(l?.k??goalAt,0,seq.length-1),l?.bar)}
    send({gdMode:'avanzado',id:s.songId});
    header();draw(true);persist();$('en-play').focus({preventScroll:true})
  }
  function close(){
    if(!open)return;
    stopMic();pause();persist();open=false;mode='libre';attempt=false;root.hidden=true;s.autoSpeedEnabled=false;
    if(pop.open)pop.close()
  }
  function header(){
    const a=meta();$('en-art').innerHTML=art(a?.art);$('en-title').textContent=a?.title||song().title;
    $('en-artist').textContent=[a?.artist||song().artist,a?.version].filter(Boolean).join(' · ');
    groups=sheet.grupos();
    $('en-seq').innerHTML=groups.map(g=>`<button data-go="${g.ini}" ${mode==='concierto'?'disabled':''}>${esc(label(g))}${g.veces>1?` <small>×${g.veces}</small>`:''}</button>`).join('');
    const on={whole:mode==='libre'&&s.completa,parts:mode==='libre'&&!s.completa,links:mode==='enlace',concert:mode==='concierto'};
    root.querySelectorAll('.en-options button').forEach(b=>{if(b.dataset.do!=='settings')b.setAttribute('aria-pressed',String(!!on[b.dataset.do]))});
    $('en-rate').hidden=$('en-mark').hidden=mode!=='concierto'
  }
  function draw(force=false){
    if(!open)return;
    const l=items(),k=at(),t=l[k],j=s.measureIdx,m=t&&bars(t)[j];if(!m)return;
    const beat=Math.floor(s.step16/step(m)),count=s.isCountingIn,p=s.isPlaying;
    const signature=[k,j,p,count,help,s.speedPct,t.tab?s.activeEventKey:'',s.countInRemaining].join('|');
    if(force||lastPaint!==signature){
      lastPaint=signature;drawMap(t,m);
      const gi=groups.findIndex(g=>k>=g.ini&&k<=g.fin),g=groups[gi],next=groups[gi+1]||(mode==='concierto'?null:groups.length>1&&groups[0]);
      $('en-mode').innerHTML=(mode==='enlace'?'Punto difícil · ':mode==='concierto'?'Concierto · ':'')+(help>=4?'De memoria':`${esc(label(t))}${g?.veces>1?` · ${1+items().slice(g.ini,k+1).filter((x,i,a)=>i&&x.a<=a[i-1].b).length} de ${g.veces}`:''}<small>${next?'Después: '+esc(label(next)):groups.length>1?'Última parte':''}</small>`);
      $('en-bar').textContent=[help>=4?'':`Compás ${m.num??j+1} · ${m.meter||section(t).meterLabel||''}`,song().capo?'Cejillo '+song().capo:''].filter(Boolean).join(' · ');
      root.classList.toggle('playing',p);
      $('en-play').textContent=p?'❚❚  Pausar':'▶  Tocar';
      $('en-tempo').innerHTML=`${s.speedPct} %<small>${Math.round(api.bpm())} bpm</small>`;
      $('en-mark').textContent=marked?'Marcado ✓':'Marcar dificultad';
      const seqEl=$('en-seq'),chip=seqEl.children[gi];seqEl.hidden=help>=4||groups.length<2;
      if(chip&&!chip.matches('.live')){
        seqEl.querySelector('.live')?.classList.remove('live');chip.classList.add('live');seqEl.scrollTo({left:chip.offsetLeft-(seqEl.clientWidth-chip.offsetWidth)/2,behavior:'smooth'})
      }
      root.dataset.ayuda=help;
      sheet.aviso(count?`<small>Prepárate</small>${s.countInRemaining}`:help>=4?`<small>${helps[help]}</small>${help===4?'Sigue el pulso':'Toca de memoria'}`:'');
      $('en-hint').textContent=help>=3?'':mode==='concierto'?'Si te pierdes, vuelve a entrar sin detener el pulso.':m.coachTip||'';
      $('en-beat').innerHTML=Array.from({length:m.barBeats||m.beats||4},(_,b)=>`<i>${b+1}</i>`).join('');
      $('en-beat').hidden=help===5&&!count;
      const nBars=l.reduce((a,x)=>a+x.b-x.a+1,0),done=l.slice(0,k).reduce((a,x)=>a+x.b-x.a+1,0)+j-t.a;
      $('en-track').firstChild.style.width=(done+1)*100/nBars+'%';
      persist()
    }
    Array.from($('en-beat').children).forEach((el,b)=>el.classList.toggle('on',p&&(count?((m.barBeats||m.beats)-s.countInRemaining):beat+(m.barBeats?m.beatOffset||0:0))===b));
    sheet.render(force)
  }
  /* ---------- Formas de tocar ---------- */
  function reset(kind,q,all=false){
    stopMic();attempt=complete=interrupted=false;marked=null;mode=kind;sheet.reset();queue(q,all);header();draw(true)
  }
  function concert(){reset('concierto',seq,true);s.countInEnabled=true;s.autoSpeedEnabled=false}
  function linkAt(k,j){
    goalAt=k;let mid=entries.findIndex(e=>e.k===k);
    if(Number.isInteger(j))entries.forEach((e,i)=>{if(e.k===k&&e.j<=j)mid=i});
    from=Math.max(0,mid-2);to=Math.min(entries.length-1,mid+1);reset('enlace',slice(from,to))
  }
  function panel(title,html){
    if(s.isPlaying)pause();
    pop.innerHTML=`<div class="en-dialoghead"><h2 id="en-question">${title}</h2><button data-do="close" aria-label="Cerrar">×</button></div>${html}`;
    if(!pop.open)pop.showModal()
  }
  const opts=(arr,v)=>arr.map((txt,i)=>`<option value="${i}" ${i===v?'selected':''}>${esc(txt)}</option>`).join('');
  const partNames=()=>seq.map((t,i)=>`${i+1} · ${label(t)}${t.tab?' · TAB':''}`);
  function parts(){
    const vel=current(s.songId).leccion?.vel||{},chosen=s.completa||mode!=='libre'?[]:items().map(t=>t.i);
    panel('Partes',`<button class="en-main" data-do="whole">Toda la canción</button><p>O elige una o varias. Se repiten seguidas, en el orden de la canción.</p>
    ${song().sections.map((x,i)=>`<label class="en-check"><input type="checkbox" data-part="${i}" ${chosen.includes(i)?'checked':''}><span>${esc(x.name.replace(/^\d+\.\s*/,''))}</span><small>${s.mastered[s.songId+':'+x.id]||vel[x.id]>=100?'Dominada':vel[x.id]?esc(vel[x.id])+' %':''}</small></label>`).join('')}
    <button data-do="chosen">Practicar las elegidas</button>`)
  }
  function links(){
    const all=entries.map(e=>`${e.k+1} · ${e.part} / C. ${e.num}`);
    panel('Punto difícil',`<p>Elige la entrada que te cuesta. Se repiten los dos compases de antes y los dos que siguen.</p>
    <label>Entrada a<select id="en-target">${opts(partNames(),goalAt)}</select></label>
    <label>Desde<select id="en-from">${opts(all,from)}</select></label>
    <label>Hasta<select id="en-to">${opts(all,to)}</select></label>
    <button class="en-main" data-do="apply">Repetir este trozo</button>`);
    const update=()=>{const pos=entries.findIndex(e=>e.k===+$('en-target').value);$('en-from').value=Math.max(0,pos-2);$('en-to').value=Math.min(entries.length-1,pos+1)};
    $('en-target').onchange=update;if(mode!=='enlace')update()
  }
  function settings(){
    const easy=Object.values(song().chords||{}).some(c=>c.beg&&JSON.stringify(c.beg.frets)!==JSON.stringify(c.orig?.frets))||song().sections.some(x=>x.tabMeasures?.some(m=>m.events?.some(e=>e.begNotes)));
    const check=(id,on,txt)=>`<label class="en-check"><input id="${id}" type="checkbox" ${on?'checked':''}><span>${txt}</span></label>`;
    panel('Ajustes',`<label>Velocidad · <output id="en-val"></output><input type="range" min="30" max="100" value="${s.speedPct}" id="en-range"></label><p id="en-time"></p>
    <label>Ayudas en pantalla<select id="en-help">${opts(helps,help)}</select></label>
    ${easy?`<label>Digitación<select id="en-voice">${opts(['Fácil','Original'],s.voicingMode==='beg'?0:1)}</select></label>`:''}
    ${song().alternativas?check('en-fixed',s.anclado,'Dejar dos dedos fijos ('+Object.entries(song().alternativas).map(([a,b])=>esc(a)+' como '+esc(b)).join(', ')+')'):''}
    <div class="en-checks">${check('en-click',s.metronomeEnabled,'Metrónomo')}${check('en-guide',s.guitarEnabled,'Guitarra guía')}${check('en-count',s.countInEnabled,'Cuenta de entrada')}${mode==='concierto'?'':check('en-auto',s.autoSpeedEnabled,'Subir 5 % cada dos vueltas')}</div>
    <p class="en-teclas"><b>Con el teclado</b><span><kbd>Espacio</kbd> tocar o pausar</span><span><kbd>←</kbd> <kbd>→</kbd> cambiar de parte</span><span><kbd>↑</kbd> <kbd>↓</kbd> velocidad</span><span><kbd>Inicio</kbd> volver al comienzo</span><span><kbd>Esc</kbd> pausar o salir</span></p>
    <button class="en-main" data-do="save">Aplicar</button>${embedded?'<button data-do="tune">Abrir afinador</button>':''}`);
    const calc=()=>{const v=+$('en-range').value,dur=Math.round(seconds()*s.speedPct/v);$('en-val').textContent=v+' %';$('en-time').textContent='La canción completa dura '+Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0')+' a esta velocidad.'};
    $('en-range').oninput=calc;calc();
    $('en-help').onchange=()=>{const h=+$('en-help').value;$('en-guide').checked=h<=1;$('en-click').checked=h!==5}
  }
  function changeSpeed(v){
    if(v!==s.speedPct&&attempt)interrupted=true;
    s.speedPct=clamp(v,30,100);draw(true)
  }
  function where(){
    const t=items()[at()];
    const k=s.completa?at():mode==='enlace'?entries[from].k+at():seq.findIndex(v=>v.i===t.i&&v.tab===t.tab);
    return {k:clamp(k,0,seq.length-1),bar:s.measureIdx}
  }

  /* ---------- Concierto: una pasada y su registro ---------- */
  function assess(){
    const pos=marked||where();stopMic();pause();const ok=complete&&!interrupted&&initialSpeed===s.speedPct;
    panel(complete?'Llegaste al final':'¿Cómo te fue?',`<p>${ok?'¿Pudiste seguir el pulso hasta el final?':'Una pasada cuenta como completa si empieza en el inicio y llega al final sin pausas ni cambios de velocidad.'}</p>
    <label>Resultado<select id="en-result">${Object.entries(outcomes).map(([k,v])=>`<option value="${k}" ${!ok&&['clean','back'].includes(k)?'disabled':''} ${(ok&&!marked?k==='clean':ok?k==='back':k==='stop')?'selected':''}>${v}</option>`).join('')}</select></label>
    <div id="en-problem"><label>Parte<select id="en-point">${opts(partNames(),pos.k)}</select></label>
    <label>¿Qué te costó?<select id="en-reason"><option>Cambio de acorde</option><option>Ritmo</option><option>Recordar la parte</option><option>Digitación</option></select></label></div>
    <label>Nota para mañana<input type="text" maxlength="250" id="en-note"></label>
    <button class="en-main" data-do="log">Guardar en mi progreso</button>`);
    const toggle=()=>$('en-problem').hidden=['clean','listen'].includes($('en-result').value);
    $('en-result').onchange=toggle;toggle();$('en-point').onchange=()=>{marked=null}
  }
  function record(){
    const r=current(s.songId),result=$('en-result').value,k=+$('en-point').value,hard=['back','stop'].includes(result),pos=marked||where();
    if(['clean','back'].includes(result)&&(!complete||interrupted||s.speedPct!==initialSpeed))return;
    const a={date:Date.now(),speed:s.speedPct,help,result,k,part:hard?partNames()[k]:'',bar:hard&&k===pos.k?pos.bar:seq[k].a,reason:hard?$('en-reason').value:'',note:$('en-note').value.trim()};
    const update={log:[...(r.log||[]),a].slice(-200)};
    if(result!=='listen'){
      update.last=a;
      update.offer=result==='clean'&&r.last?.result==='clean'&&r.last.speed===a.speed&&a.speed<100?Math.min(a.speed+5,100):0;
      if(result==='clean')update.best=Math.max(a.speed,r.best||0)
    }
    try{put(s.songId,update,true)}catch{$('en-question').textContent='No se guardó. Revisa el espacio.';return}
    if(result!=='listen')send({gdPractice:a});
    concert();
    panel('Pasada guardada',`<p>${esc(result==='listen'?'Tu mejor marca se mantiene.':Ruta.hint(current(s.songId)))}</p>${hard?'<button class="en-main" data-do="repeat">Practicar ese punto</button>':''}${update.offer?`<button class="en-main" data-do="rise">Probar al ${update.offer} %</button>`:''}<button data-do="close">Otra pasada</button>`)
  }
  function toggle(){
    if(s.isPlaying){pause();return}
    if(complete)concert();
    if(mode==='concierto'&&!attempt){attempt=true;initialSpeed=s.speedPct;interrupted=at()!==0||s.measureIdx!==items()[0].a}
    play();draw(true)
  }
  async function leave(msg){stopMic();pause();persist();if(saving)await saving;send(msg)}
  function action(a){
    if(!a)return;
    if(a==='log')return record();
    if(a==='apply'&&+$('en-from').value>+$('en-to').value){$('en-question').textContent='El final va antes que el inicio';return}
    if(a==='chosen'){
      const ids=[...pop.querySelectorAll('[data-part]:checked')].map(x=>song().sections[+x.dataset.part].id);
      if(!ids.length){$('en-question').textContent='Elige al menos una parte';return}
      pop.close();return reset('libre',ids.flatMap(api.tramos))
    }
    if(pop.open)pop.close();
    switch(a){
      case 'exit':leave('gd-salir');break;
      case 'tune':leave('gd-afin');break;
      case 'about':if(s.isPlaying)pause();api.about();break;
      case 'simple':api.mode('simple',{part:items()[at()]?.i});break;
      case 'parts':parts();break;
      case 'links':links();break;
      case 'apply':from=+$('en-from').value;to=+$('en-to').value;goalAt=+$('en-target').value;reset('enlace',slice(from,to));break;
      case 'repeat':{const x=current(s.songId).last;linkAt(x.k,x.bar);break}
      case 'whole':reset('libre',seq,true);break;
      case 'concert':if(mode==='concierto')reset('libre',seq,true);else concert();break;
      case 'rate':assess();break;
      case 'rise':changeSpeed(current(s.songId).offer);concert();break;
      case 'play':toggle();break;
      case 'rewind':reset(mode,items(),s.completa);break;
      case 'slower':case 'faster':changeSpeed(s.speedPct+(a==='slower'?-5:5));break;
      case 'settings':settings();break;
      case 'save':
        help=+$('en-help').value;s.guitarEnabled=$('en-guide').checked;s.metronomeEnabled=$('en-click').checked;s.countInEnabled=$('en-count').checked;
        s.autoSpeedEnabled=!!$('en-auto')?.checked;s.loopCount=0;if($('en-voice'))s.voicingMode=+$('en-voice').value?'orig':'beg';
        if($('en-fixed')){s.anclado=$('en-fixed').checked;try{localStorage.setItem('guitarlab_anclado',s.anclado?'1':'0')}catch{}}
        changeSpeed(+$('en-range').value);break;
      case 'mark':marked=marked?null:where();draw(true);break;
      case 'mic':if(recorder)stopMic();else panel('Grabar y escuchar',`<p>Usa audífonos. La toma queda en este dispositivo y la comparas en Progreso. El indicador estima ataques cerca del pulso y notas sueltas; no califica acordes ni silencios.</p><button data-do="startmic" class="en-main">Activar micrófono</button>`);break;
      case 'startmic':startMic();break
    }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.go!=null){pause();load(+b.dataset.go);draw(true)}else action(b.dataset.do);
    // Con el mouse, el foco vuelve a «Tocar»: así Espacio toca y no repite el último botón
    if(e.detail&&open&&!document.querySelector('dialog[open]'))$('en-play').focus({preventScroll:true})
  });
  // Flechas: parte anterior o siguiente y velocidad. Inicio: volver al comienzo
  function saltar(d){
    if(mode==='concierto')return notify('En Concierto se toca de corrido. Elige Completa para cambiar de parte.');
    const k=at(),g=groups[groups.findIndex(x=>k>=x.ini&&k<=x.fin)+d];
    if(g){sheet.reset();ir(g.ini)}
  }
  const teclas={ArrowLeft:()=>saltar(-1),ArrowRight:()=>saltar(1),ArrowUp:()=>action('faster'),ArrowDown:()=>action('slower'),Home:()=>action('rewind')};
  document.addEventListener('keydown',e=>{
    if(!open||document.querySelector('dialog[open]')||e.target.closest('input,select,textarea'))return;
    if(e.key==='Escape'){e.preventDefault();if(s.isPlaying)toggle();else action('exit');return}
    if(teclas[e.key]&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){e.preventDefault();e.stopPropagation();return teclas[e.key]()}
    if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();toggle()}
  },true);

  // El tiempo tocado se abona en los dos modos
  function clock(){
    const now=performance.now();
    if(activeSince)ms+=Math.min(60000,now-activeSince);
    activeSince=s.isPlaying?now:0;
    if(ms>=1000){const sec=Math.floor(ms/1000);ms-=1000*sec;send({gdTime:sec})}
  }
  function stopped(){
    if(open&&attempt&&!complete)interrupted=true;
    clock();stopMic();if(open)persist()
  }
  function finished(){
    if(!open||mode!=='concierto')return false;
    complete=true;s.measureIdx=items()[at()].b;s.step16=0;
    pause();assess();return true
  }

  let recorder=null,stream=null,ctx=null,watch=0,asking=false,beatAt=0;
  function stopMic(){
    clearInterval(watch);
    if(recorder?.state==='recording')recorder.stop();
    recorder=null;stream?.getTracks().forEach(t=>t.stop());stream=null;ctx?.close().catch(()=>{});ctx=null;$('en-mic').textContent='● Grabar'
  }
  async function startMic(){
    if(asking||recorder||saving||!embedded)return;
    asking=true;
    const info=$('en-meter');
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false}});
      if(!open||!root.isConnected){stopMic();return}
      const mic=new MediaRecorder(stream),chunks=[],t=Date.now(),id=s.songId,title=song().title+' · '+s.speedPct+' %';
      mic.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      let saved;
      mic.onstop=async()=>{
        clearTimeout(limit);
        try{if(!chunks.length)throw Error();const blob=new Blob(chunks,{type:mic.mimeType||'audio/webm'});
          await parent.guardarTomaGD({ctx:'cancion:'+id,title:title+(n?' · '+near+'/'+n+' ataques cerca del pulso':''),t,dur:(Date.now()-t)/1000,blob});
          info.textContent='Toma guardada. Compárala en Progreso.'
        }catch{info.textContent='No se pudo guardar la toma. Revisa el espacio.'}
        finally{saving=null;saved?.()}
      };
      const limit=setTimeout(stopMic,20*60000);
      ctx=new AudioContext();const analyzer=ctx.createAnalyser();analyzer.fftSize=4096;
      ctx.createMediaStreamSource(stream).connect(analyzer);const buf=new Float32Array(4096);
      let floor=.006,prev=0,n=0,near=0,lastPitch=0,note='';
      recorder=mic;mic.start(1000);saving=new Promise(ok=>{saved=ok});$('en-mic').textContent='■ Detener';info.textContent='Grabando · Usa audífonos';
      watch=setInterval(()=>{
        analyzer.getFloatTimeDomainData(buf);let sum=0;
        for(let i=buf.length-1024;i<buf.length;i++)sum+=buf[i]**2;
        const level=Math.sqrt(sum/1024),now=performance.now(),beat=60000/api.bpm();
        if(s.isPlaying&&!s.isCountingIn&&beatAt&&level>Math.max(.014,floor*1.85)&&now-prev>120){
          n++;prev=now;const d=(now-beatAt)%beat;
          if(Math.min(d,beat-d)<Math.min(95,beat*.19))near++
        }
        floor=.75*floor+.25*level;
        if(now-lastPitch>220){
          lastPitch=now;const f=level>.012?parent.detectPitch(buf,ctx.sampleRate):-1;
          note=f>55&&f<1400?' · Nota aprox. '+['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','Sol♯','La','Si♭','Si'][Math.round(69+12*Math.log2(f/440))%12]:'';
          info.textContent='Grabando · '+Math.floor((Date.now()-t)/1000)+' s'+note+(n?' · '+near+'/'+n+' ataques cerca del pulso':'')
        }
      },25)
    }catch{stopMic();info.textContent='No pude grabar. Revisa el permiso del micrófono y usa HTTPS o localhost.'}
    finally{asking=false}
  }

  $('en-mic').hidden=!embedded;
  if(embedded)setInterval(()=>{if(s.isPlaying){clock();persist()}},3000);
  addEventListener('pagehide',()=>{stopMic();clock();persist()});
  return {get open(){return open},show,close,finished,stopped,draw,step(){if(open)sheet.render()},
    started(){sheet.reset();beatAt=0;activeSince=performance.now();persist()},pulse(){beatAt=performance.now();draw()},changed(){if(open){open=false;show()}}}
}
