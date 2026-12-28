/* Vista de ensayo. Usa el mismo reloj, digitaciones y tramos del estudio. */
function montarEnsayo(api){
  const {state:s,song,measures,tramos,load,queue,play,pause,speed,selectSong,selectSection,views,voicing,name,svg,tab,step,practices,notify}=api;
  const {esc,put,current,helps,art,outcomes}=Ruta;
  const params=new URLSearchParams(location.search),embedded=parent!==window&&params.has('mode');
  const $=id=>document.getElementById(id);
  const send=msg=>{if(embedded)parent.postMessage(msg,location.origin==='null'?'*':location.origin)};
  let stage=false,help=0,mode='libre',from=0,to=0,goalAt=1,restoring=false,activeSince=0,ms=0,marked=null,complete=false,interrupted=false,initialSpeed=0,attempt=false;
  let seq=[],entries=[],lastSave='',lastPaint='',warning=false;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,Number.isFinite(+n)?Math.round(+n):min));
  const label=t=>song().sections[t.i].name.replace(/^\d+\.\s*/,'');
  const section=t=>song().sections[t.i],bars=t=>measures(section(t),t.tab);
  const items=()=>s.cola.length?s.cola:[{i:s.sectionIndex,tab:api.isTab(),a:api.isTab()?s.loopStart:0,b:api.isTab()?s.loopEnd:api.active().length-1}];
  const at=()=>s.cola.length?s.colaPos:0;
  let changingSong=false, saving=null;
  const meta=()=>Ruta.list().find(a=>a.id===s.songId);
  function structure(){
    seq=(song().form||song().sections.map(x=>x.id)).flatMap(tramos);
    entries=[];seq.forEach((t,k)=>{
      const seen=new Map();
      bars(t).forEach((m,j)=>{if(j<t.a||j>t.b)return;
        const key=m.num??j;
        if(!seen.has(key)){seen.set(key,true);entries.push({k,j,num:key,part:label(t)})}
      })
    });
  }
  function slice(a,b){
    const l=entries[a],r=entries[b],end=entries[b+1];
    if(!l||!r)return [];
    return seq.slice(l.k,r.k+1).map((t,i)=>({...t,a:i? t.a:l.j,b:l.k+i===r.k&&end?.k===r.k?end.j-1:t.b}));
  }
  function seconds(){
    return Math.round(seq.reduce((v,t)=>v+bars(t).slice(t.a,t.b+1).reduce((x,m)=>x+(m.beats||4),0)*60/Math.max(30,s.speedPct===100?section(t).baseBpm:Math.round(section(t).baseBpm*s.speedPct/100)),0))
  }
  function persist(){
    if(changingSong||restoring||s.leccion||!embedded||!seq.length||!meta())return;
    const snap={revision:song().revision,speed:s.speedPct,queue:s.cola.map(({i,tab,a,b})=>({i,tab,a,b})),pos:at(),bar:s.measureIdx,part:s.sectionIndex,section:label(items()[at()]),target:s.hybridPlayTarget,loop:[s.loopStart,s.loopEnd],whole:s.completa,voice:s.voicingMode,click:s.metronomeEnabled,guitar:s.guitarEnabled,count:s.countInEnabled,help,stage,mode,from,to,goalAt,seconds:seconds()};
    const stamp=s.songId+JSON.stringify(snap);if(lastSave===stamp)return;
    try{put(s.songId,snap,true);lastSave=stamp}catch{if(!warning){warning=true;notify('No pude guardar el ensayo. Revisa el espacio del dispositivo.')}}
  }
  function restore(id,action){
    restoring=true;
    const r=current(id);
    if(id!==s.songId)selectSong(id);
    structure();if(!seq.length){restoring=false;return}
    help=clamp(r.help||0,0,5);s.speedPct=clamp(r.speed||55,30,100);
    from=clamp(r.from||0,0,entries.length-1);to=clamp(r.to??3,from,entries.length-1);
    goalAt=clamp(r.goalAt??1,0,seq.length-1);
    s.metronomeEnabled=r.click!==false;s.guitarEnabled=r.guitar!==false;s.countInEnabled=r.count!==false;
    s.autoSpeedEnabled=false;
    sync();api.setVoice(r.voice==='orig'?'orig':'beg');
    const q=r.revision===song().revision?r.queue:null;
    if(Array.isArray(q)&&q.length&&q.length<1000&&q.every(t=>t&&section(t)&&typeof t.tab==='boolean'&&Number.isInteger(t.a)&&Number.isInteger(t.b)&&t.a>=0&&t.b>=t.a&&t.b<bars(t).length)){
      queue(q,!!r.whole);load(clamp(r.pos,0,q.length-1));
    }else if(r.speed&&r.revision===song().revision){
      selectSection(clamp(r.part,0,song().sections.length-1));
      if(song().sections[s.sectionIndex].type==='hybrid'&&r.target==='chords')s.hybridPlayTarget='chords';
    }else if(action!=='detalle'&&action!=='mesa')queue(seq,true);
    if(r.revision===song().revision&&api.isTab()&&r.loop&&r.loop[0]>=0&&r.loop[1]>=r.loop[0]&&r.loop[1]<api.active().length){s.loopStart=r.loop[0];s.loopEnd=r.loop[1]}
    const part=items()[at()];s.measureIdx=clamp(r.revision===song().revision?r.bar??part.a:part.a,part.a,part.b);
    s.step16=0;mode=r.mode==='enlace'&&s.cola.length?'enlace':'libre';restoring=false;
    views();speed();lastSave='';
    if(action!=='detalle'&&action!=='mesa'){
      show();
      if(action==='concierto')concert();
      else if(action==='enlace')linkAt(clamp(r.last?.k??goalAt,0,seq.length-1),r.last?.bar)
    }else persist()
  }
  function sync(){
    for(const [id,v] of Object.entries({metronome:s.metronomeEnabled,guitar:s.guitarEnabled,countin:s.countInEnabled,autospeed:s.autoSpeedEnabled}))$('chk-'+id).checked=v
  }
  const root=document.createElement('section');root.id='ensayo';root.hidden=true;root.setAttribute('aria-label','Ensayo de canción');document.body.append(root);
  root.innerHTML=`<header class="en-head"><button data-do="exit" aria-label="Volver a canciones">‹ <span>Biblioteca</span></button><div id="en-art"></div><div class="en-title"><h1 id="en-title"></h1><small id="en-artist"></small></div><button data-do="details">Estudio detallado</button></header>
  <div class="en-body">
    <div class="en-options"><button data-do="route">Mi ruta</button><button data-do="whole">Completa</button><button data-do="links">Enlaces</button><button data-do="concert">Concierto</button><button data-do="settings">Ajustes</button></div>
    <div id="en-seq" aria-label="Partes de la canción"></div>
    <div class="en-position"><span id="en-mode"></span><span id="en-bar"></span></div>
    <div id="en-track"><i></i></div>
    <div id="en-board"></div>
    <div id="en-beat" aria-label="Pulsos"></div>
    <details id="en-notes" class="pu-mapdetails">
      <summary>Mástil en vivo · Notas y tablatura</summary>
      <div id="en-position-map"></div><div id="en-pitches"></div><div id="en-frets"></div>
    </details>
    <div class="en-under"><span id="en-hint"></span><button data-do="mark" id="en-mark">Marcar dificultad</button></div>
    <div class="en-under" id="en-practice"></div>
    <div id="en-meter" role="status"></div>
  </div>
  <footer class="en-foot">
    <div class="en-trans"><button data-do="rewind" aria-label="Volver al inicio">↤</button><button data-do="play" id="en-play"></button><button data-do="rate" id="en-rate">Evaluar</button></div>
    <div class="en-tempo"><button data-do="slower" aria-label="Bajar velocidad">−</button><button data-do="tempo" id="en-tempo"></button><button data-do="faster" aria-label="Subir velocidad">+</button></div>
    <button data-do="mic" id="en-mic">● Grabar</button>
  </footer><dialog id="en-pop" aria-labelledby="en-question"></dialog>`;
  const pop=$('en-pop');
  const live=$('en-notes');
  const notation=Ruta.read('gd1',{})?.study?.lang;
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
  live.ontoggle=()=>{if(!stage)return;try{put(s.songId,{live:live.open})}catch{notify('No se guardó la vista del mástil.')}draw(true)};
  const btn=document.createElement('button');btn.className='en-enter';btn.textContent='Abrir vista de ensayo';
  $('btn-completa').before(btn);btn.onclick=()=>{mode='libre';show()};
  function show(){
    send({gdMode:'continuar',id:s.songId});
    pause(false);stage=true;root.hidden=false;document.documentElement.classList.add('en-open');
    s.autoSpeedEnabled=false;live.open=!!current(s.songId).live;sync();lastPaint='';paintHeader();draw(true);persist();$('en-play').focus({preventScroll:true})
  }
  function leave(){
    stopMic();pause(false);stage=false;mode='libre';attempt=false;root.hidden=true;document.documentElement.classList.remove('en-open');
    if(pop.open)pop.close();sync();views();persist()
  }
  function paintHeader(){
    const a=meta();$('en-art').innerHTML=art(a?.art);$('en-title').textContent=a?.title||song().title;
    $('en-artist').textContent=[a?.artist||song().artist,a?.version,song().capo?'Capo '+song().capo:''].filter(Boolean).join(' · ');
    const l=items();$('en-seq').innerHTML=l.map((t,k)=>`<button data-go="${k}" ${mode==='concierto'?'disabled':''}><small>${String(k+1).padStart(2,'0')}</small> ${esc(label(t))}</button>`).join('');
    root.querySelectorAll('.en-options button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do===(mode==='concierto'?'concert':mode==='enlace'?'links':s.completa?'whole':'-'))))
  }
  function draw(force=false){
    if(!stage||restoring)return;
    const l=items(),k=at(),t=l[k],j=s.measureIdx,m=bars(t)[j];if(!m)return;
    const nxt=j<t.b?t:l[k+1]||(mode!=='concierto'?l[0]:null),nj=j<t.b?j+1:nxt?.a,n=nxt?bars(nxt)[nj]:null;
    const beat=Math.floor(s.step16/step(m)),count=s.isCountingIn,p=s.isPlaying;
    const signature=[k,j,p,count,help,s.speedPct,t.tab?s.activeEventKey:'',s.countInRemaining].join('|');
    if(force||lastPaint!==signature){
      lastPaint=signature;
      drawMap(t,m);
      const sec=section(t),nameNow=label(t);
      $('en-mode').textContent=(mode==='concierto'?'Concierto':mode==='enlace'?'Enlace en bucle':s.completa?'Ensayo completo':'Práctica')+'  /  '+(help>=4?'De memoria':nameNow);
      $('en-bar').textContent=help>=4?'':`Compás ${m.num??j+1} · ${m.meter||sec.meterLabel||''}`;
      $('ensayo').classList.toggle('playing', !!p);
      $('en-play').textContent=p?'Ⅱ  Pausar':'▶  Tocar';
      $('en-rate').textContent=mode==='concierto'?'Terminar':'Evaluar';
      $('en-tempo').innerHTML=`${s.speedPct} %<small>${api.bpm()} BPM</small>`;
      $('en-mark').textContent=marked?'Marcado ✓':'Marcar dificultad';
      const seqEl=$('en-seq');seqEl.hidden=help>=4;
      if(seqEl.children[k]&&!seqEl.children[k].matches('.live')){
        seqEl.querySelector('.live')?.classList.remove('live');const b=seqEl.children[k];b.classList.add('live');seqEl.scrollLeft=b.offsetLeft-(seqEl.clientWidth-b.offsetWidth)/2
      }
      const card=(part,bar,idx,now)=>{
        if(!bar)return '<div class="en-next"><small>Después</small><b>Final</b></div>';
        const display=part.tab?label(part):bar.cue||name(bar.chord);
        return `<div class="${now?'en-now':'en-next'}"><small>${now?'Ahora':'Después'} · ${esc(label(part))}</small>
        ${help>=3?`<b>${esc(label(part))}</b>`:part.tab?'<div class="en-tab"></div>':`<div class="en-chord"><b>${esc(display)}</b>${help===0?svg(voicing(bar.chord),'small'):''}</div><div class="en-strum">${help<=1?(bar.strum||'').trim().split(/\s+/).map(g=>'<span>'+esc(g)+'</span>').join(''):''}</div>`}</div>`
      };
      const board=$('en-board');
      const single=l.length===1&&t.a===t.b&&mode!=='concierto';
      board.innerHTML=count?`<div class="en-count"><small>Prepárate</small>${s.countInRemaining}</div>`:help>=4?`<div class="en-count"><small>${helps[help]}</small>${help===4?'Sigue el pulso':'Toca de memoria'}</div>`:card(t,m,j,true)+(single?'':card(nxt,n,nj,false));
      if(!count&&help<3)for(const [part,measure,idx,isNow,el] of [[t,m,j,true,'.en-now'],[nxt,n,nj,false,'.en-next']]){
        if(part?.tab&&measure&&(isNow||!single)){
          const target=board.querySelector(el+' .en-tab'),box=tab(section(part),measure,idx,{actual:isNow,k:isNow?k:k+1,i:part.i},isNow);
          const diagram=box.querySelector('svg');if(diagram)target.appendChild(diagram.cloneNode(true))
        }
      }
      $('en-hint').textContent=help>=3?'':j===t.b&&nxt&&nxt!==t?'Prepara la entrada · '+label(nxt):mode==='concierto'?'Si te pierdes, vuelve a entrar sin detener el pulso.':t.tab?(m.coachTip||'Escucha primero y luego toca con la guía.'):'Mantén la mano derecha en movimiento.';
      const rec=practices(sec,song().chords)[0];
      $('en-practice').innerHTML=(!p&&mode!=='concierto'&&rec&&embedded)?`<button data-drill="${esc(rec.les)}">Ejercicio · ${esc(window.PRACTICAS[rec.les]||rec.why)}</button><button data-do="section">Aislar parte</button>`:'';
      $('en-beat').innerHTML=Array.from({length:m.barBeats||m.beats||4},(_,b)=>`<i>${b+1+(m.barBeats?0:m.beatOffset||0)}</i>`).join('');
      $('en-beat').hidden=help===5&&!count;
      const nBars=l.reduce((a,x)=>a+x.b-x.a+1,0),done=l.slice(0,k).reduce((a,x)=>a+x.b-x.a+1,0)+j-t.a;
      $('en-track').firstChild.style.width=(done+1)*100/nBars+'%';
      persist()
    }
    Array.from($('en-beat').children).forEach((el,b)=>el.classList.toggle('on',p&&(count?((m.barBeats||m.beats)-s.countInRemaining):beat+(m.barBeats?m.beatOffset||0:0))===b));
    strum();
  }
  function strum(){
    if(!stage||!s.isPlaying||s.isCountingIn||help>1||api.isTab())return;
    const m=api.active()[s.measureIdx],row=root.querySelector('.en-now .en-strum');
    if(!m||!row)return;
    const selected=Math.floor(s.step16*row.children.length/(step(m)*m.beats));
    if(row.dataset.current===String(selected))return;
    row.dataset.current=selected;
    [...row.children].forEach((el,i)=>el.classList.toggle('strike',i===selected));
  }

  function reset(kind,q,whole=false){
    stopMic();attempt=false;complete=false;marked=null;interrupted=false;mode=kind;queue(q,whole);paintHeader();draw(true)
  }
  function concert(){reset('concierto',seq,true);s.countInEnabled=true;sync();$('en-hint').textContent='Una pasada, hasta el final. Pulsa Tocar para empezar.'}
  function linkAt(k,j){
    goalAt=k;let mid=entries.findIndex(e=>e.k===k);
    if(Number.isInteger(j))entries.forEach((e,i)=>{if(e.k===k&&e.j<=j)mid=i});
    from=Math.max(0,mid-2);to=Math.min(entries.length-1,mid+1);reset('enlace',slice(from,to))
  }
  function panel(title,html){
    if(s.isPlaying)pause(false);
    pop.innerHTML=`<div class="en-dialoghead"><h2 id="en-question">${title}</h2><button data-do="close" aria-label="Cerrar">×</button></div>${html}`;
    if(!pop.open)pop.showModal()
  }
  const opts=(arr,v)=>arr.map((txt,i)=>`<option value="${i}" ${i===v?'selected':''}>${esc(txt)}</option>`).join('');
  const partNames=()=>seq.map((t,i)=>`${i+1} · ${label(t)}${t.tab?' · TAB':''}`);
  function pathway(){
    const r=current(s.songId), parts=song().sections;
    const checked=i=>!!s.mastered[s.songId+':'+parts[i].id];
    const done=parts.filter((_,i)=>checked(i)).length;
    const difficult=r.last&&['stop','back'].includes(r.last.result);
    const suggestion=difficult?'<button data-do="repeat-link" class="en-main">Repetir el punto difícil</button>':'';
    panel('Mi ruta',`<p>${esc(Ruta.hint(r))}</p>${suggestion}
      <h3>1 · Aprende las partes</h3><p>${done} de ${parts.length} dominadas. Elige una y tócala tres veces sin perder el pulso. Marca la casilla cuando te salga.</p>
      ${parts.map((p,i)=>`<div class="en-part"><input type="checkbox" data-learn="${i}" aria-label="Marcar ${esc(p.name)} como dominada" ${checked(i)?'checked':''}><button data-practice="${i}">${esc(p.name)} <small>${p.type==='tab'?'TAB':p.type==='hybrid'?'Mixta':'Acordes'} ↗</small></button></div>`).join('')}
      <h3>2 · Une dos partes</h3><p>Primero marca el pulso. Después suma el rasgueo. Si fallas, espera la próxima entrada sin parar.</p>
      <button data-do="links">Entrenar un enlace</button>
      <h3>3 · Llega al final</h3><p>${r.best?'Mejor pasada sin parar · '+esc(r.best)+' %. Prueba quitar una ayuda en Ajustes.':'Empieza lento. Después de dos pasadas seguidas al mismo tempo, decide si quieres acelerar.'}</p>
      <button data-do="concert" class="en-main">Preparar concierto</button>`);
    pop.querySelectorAll('[data-learn]').forEach(box=>box.onchange=()=>{
      const idx=+box.dataset.learn;s.mastered[s.songId+':'+parts[idx].id]=box.checked;
      api.saveMastery();pop.querySelector('h3+p').textContent=parts.filter((_,i)=>checked(i)).length+' de '+parts.length+' dominadas. Repite cada parte tres veces sin parar.'
    })
  }
  function links(){
    const all=entries.map(e=>`${e.k+1} · ${e.part} / C. ${e.num}`);
    panel('Practicar un enlace',`<p>Elige la entrada que te cuesta. Repite los dos compases anteriores y los dos que siguen, o ajusta el rango.</p>
    <label>Entrada a<select id="en-target">${opts(partNames(),goalAt)}</select></label>
    <label>Desde<select id="en-from">${opts(all,from)}</select></label>
    <label>Hasta<select id="en-to">${opts(all,to)}</select></label>
    <button class="en-main" data-do="apply">Preparar bucle</button>`);
    const update=()=>{const pos=entries.findIndex(e=>e.k===+$('en-target').value);$('en-from').value=Math.max(0,pos-2);$('en-to').value=Math.min(entries.length-1,pos+1)};
    $('en-target').onchange=update;if(mode!=='enlace')update()
  }
  function settings(){
    const r=current(s.songId);
    panel('Tu ensayo',`<label>Velocidad · <output id="en-val">${s.speedPct} %</output><input type="range" min="30" max="100" value="${s.speedPct}" id="en-range"></label>
    <p id="en-time"></p><label>Ayudas<select id="en-help">${opts(helps,help)}</select></label>
    <label>Digitación<select id="en-voice">${opts(['Adaptada','Original'],s.voicingMode==='beg'?0:1)}</select></label>
    <label class="en-check"><input id="en-click" type="checkbox" ${s.metronomeEnabled?'checked':''}> Metrónomo</label>
    <label class="en-check"><input id="en-count" type="checkbox" ${s.countInEnabled?'checked':''}> Cuenta de entrada</label>
    <p>${esc(Ruta.hint(r))}</p><button class="en-main" data-do="save">Aplicar cambios</button>
    ${embedded?'<button data-do="tune">Abrir afinador</button>':''}`);
    const calc=()=>{const v=+$('en-range').value;$('en-val').textContent=v+' %';const dur=Math.round(seconds()*s.speedPct/v);$('en-time').textContent='Canción completa · aprox. '+Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0')};
    $('en-range').oninput=calc;calc();
    $('en-help').onchange=()=>{$('en-click').checked=+$('en-help').value!==5}
  }
  function changeSpeed(v){
    if(v!==s.speedPct&&attempt)interrupted=true;
    s.speedPct=clamp(v,30,100);speed();draw(true)
  }
  function where(){
    const t=items()[at()];let k=s.completa?at():mode==='enlace'?entries[from].k+at():seq.findIndex(v=>v.i===t.i&&v.tab===t.tab);
    k=clamp(k,0,seq.length-1);return {k,bar:s.measureIdx}
  }
  function assess(){
    const pos=marked||where();stopMic();pause(false);const ok=complete&&!interrupted&&initialSpeed===s.speedPct;
    panel(complete?'Llegaste al final':'¿Cómo fue el ensayo?',`<p>${ok?'¿Pudiste seguir el pulso hasta el final?':'Para registrar una pasada completa, usa Concierto desde el inicio sin pausar ni cambiar el tempo.'}</p>
    <label>Resultado<select id="en-result">${Object.entries(outcomes).map(([k,v])=>`<option value="${k}" ${!ok&&['clean','back'].includes(k)?'disabled':''} ${(ok&&!marked?k==='clean':ok?k==='back':k==='stop')?'selected':''}>${v}</option>`).join('')}</select></label>
    <div id="en-problem"><label>Parte<select id="en-point">${opts(partNames(),pos.k)}</select></label>
    <label>¿Qué te costó?<select id="en-reason"><option>Cambio de acorde</option><option>Ritmo</option><option>Recordar la parte</option><option>Digitación</option></select></label></div>
    <label>Nota para mañana<input type="text" maxlength="250" placeholder="Algo que quieras recordar" id="en-note"></label>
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
    marked=null;complete=false;attempt=false;
    if(mode==='concierto')concert();
    const msg=result==='listen'?'Escucha guardada. Tu marca se mantiene.':Ruta.hint(current(s.songId));
    panel('Práctica guardada',`<p>${esc(msg)}</p>${hard?'<button class="en-main" data-do="repeat-link">Practicar ese punto</button>':''}${update.offer?`<button class="en-main" data-do="rise">Probar al ${update.offer} %</button>`:''}<button data-do="concert">Nueva pasada</button><button data-do="exit">Volver a canciones</button>`)
  }
  function toggle(){
    if(s.isPlaying){pause(false);return}
    if(complete){complete=false;concert()}
    if(mode==='concierto'&&!attempt){attempt=true;initialSpeed=s.speedPct;interrupted=at()!==0||s.measureIdx!==items()[0].a}
    play();draw(true)
  }
  async function action(a){
    if(!a)return;
    if(a==='log')return record();
    if(a==='apply'&&+$('en-from').value>+$('en-to').value){$('en-question').textContent='Revisa el orden de los compases';return}
    if(pop.open)pop.close();
    switch(a){
      case 'close':return;
      case 'exit':case 'tune':stopMic();pause(false);persist();if(saving)await saving;if(embedded)send(a==='exit'?'gd-salir':'gd-afin');else leave();break;
      case 'details':leave();break;
      case 'route':pathway();break;
      case 'links':links();break;
      case 'apply':from=+$('en-from').value;to=+$('en-to').value;goalAt=+$('en-target').value;reset('enlace',slice(from,to));break;
      case 'repeat-link':{const x=current(s.songId).last;linkAt(x.k,x.bar);break}
      case 'section':{const t=items()[at()];reset('libre',[{...t,a:0,b:bars(t).length-1}]);break}
      case 'whole':reset('libre',seq,true);break;
      case 'concert':concert();break;
      case 'rate':assess();break;
      case 'rise':changeSpeed(current(s.songId).offer);concert();break;
      case 'play':toggle();break;
      case 'rewind':reset(mode,items(),s.completa);break;
      case 'slower':case 'faster':changeSpeed(s.speedPct+(a==='slower'?-5:5));break;
      case 'settings':case 'tempo':settings();break;
      case 'save':
        help=+$('en-help').value;s.guitarEnabled=help<=1;s.metronomeEnabled=help!==5&&$('en-click').checked;s.countInEnabled=$('en-count').checked;
        sync();api.setVoice(+$('en-voice').value?'orig':'beg');changeSpeed(+$('en-range').value);break;
      case 'mark':marked=marked?null:where();draw(true);break;
      case 'mic':if(recorder)stopMic();else panel('Grabar y escuchar',`<p>Usa audífonos. La toma queda en este dispositivo, en Progreso y Cuaderno. El indicador estima ataques cerca del pulso y notas aisladas. No califica acordes ni silencios.</p><button data-do="startmic" class="en-main">Activar micrófono</button>`);break;
      case 'startmic':startMic();break
    }
  }
  root.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.practice!=null){
      const i=+b.dataset.practice;pop.close();const parts=tramos(song().sections[i].id);
      if(parts.length)reset('libre',parts);return
    }
    if(b.dataset.drill){stopMic();pause(false);persist();if(saving)await saving;send({gdLeccion:b.dataset.drill});return}
    if(b.dataset.go!=null){const k=+b.dataset.go;pause(false);if(s.cola.length)load(k);else s.measureIdx=items()[0].a;draw(true);return}
    action(b.dataset.do)
  });
  document.addEventListener('keydown',e=>{
    if(!stage||pop.open||e.target.closest('input,select,textarea'))return;
    if(e.key==='Escape'){e.preventDefault();if(s.isPlaying)toggle();else action('exit');return}
    if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();toggle()}
  },true);
  function clock(){
    const now=performance.now();
    if(activeSince)ms+=Math.min(60000,now-activeSince);
    activeSince=s.isPlaying?now:0;
    if(ms>=1000){const sec=Math.floor(ms/1000);ms-=1000*sec;send({gdTime:sec})}
  }
  function stopped(){
    if(restoring)return;
    if(attempt&&!complete)interrupted=true;
    clock();stopMic();if(stage)draw(true);persist()
  }
  function finished(){
    if(!stage||mode!=='concierto')return false;
    complete=true;s.measureIdx=items()[at()].b;s.step16=0;
    pause(false);assess();return true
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
      if(!stage||!root.isConnected){stopMic();return}
      const mic=new MediaRecorder(stream),chunks=[],t=Date.now(),id=s.songId,title=song().title+' · '+s.speedPct+' %';
      mic.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      let saved;
      mic.onstop=async()=>{
        clearTimeout(limit);
        try{if(!chunks.length)throw Error();const blob=new Blob(chunks,{type:mic.mimeType||'audio/webm'});
          await parent.guardarTomaGD({ctx:'cancion:'+id,title:title+(n?' · '+near+'/'+n+' ataques cerca del pulso':''),t,dur:(Date.now()-t)/1000,blob});
          info.textContent='Toma guardada · Compárala en Progreso'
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
  if(!embedded)root.querySelector('[data-do="exit"]').textContent='‹ Estudio';
  if(embedded){
    const id=Ruta.songId(params.get('song'));restore(api.library().some(x=>x.id===id)?id:s.songId,params.get('mode'));
    $('song-selector').addEventListener('change',()=>{persist();changingSong=true},true);
    $('song-selector').addEventListener('change',()=>{changingSong=false;mode='libre';restore(s.songId,'mesa');send({gdMode:'mesa',id:s.songId})});
    $('btn-salir').addEventListener('click',()=>{pause(false);persist()},true);
    ['click','input','change'].forEach(type=>document.addEventListener(type,()=>{if(!stage)queueMicrotask(persist)}));
    setInterval(()=>{if(s.isPlaying){clock();persist()}},3000)
  }else structure();
  addEventListener('pagehide',()=>{stopMic();clock();persist()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(s.isPlaying)pause(false);stopMic();persist()}});
  return {get open(){return stage},finished,stopped,strum,started(){beatAt=0;activeSince=performance.now();persist()},pulse(){beatAt=performance.now();draw()},draw,changed(){structure();persist()}}
}
