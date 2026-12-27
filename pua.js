/* Púa · escuela y progreso. Mantiene gd1 y los resultados anteriores. */
const Pua=(()=>{
 const {grid,note,pitch,midi,names,follow,caption,strip}=Diapason;
 const steps=[
   ['md1','Conoce las seis cuerdas','Sin pisar ningún traste, toca cada cuerda cuatro veces. Parte por la más gruesa.','Distinguir la 6ª de la 1ª y dar cuatro pulsos parejos por cuerda.'],
   ['mi1','Pisa tu primera nota','Apoya la yema detrás del metal del traste 3. Toca y suelta un poco de presión.','Conseguir una nota limpia sin apretar de más.'],
   ['th1','Aprende los nombres','La cuerda al aire es el traste 0. Un traste a la derecha sube un semitono.','Reconocer las cuerdas y ubicar notas naturales.'],
   ['can2','Lee tu primera tablatura','La línea superior representa la cuerda más fina. Lee de izquierda a derecha.','Seguir los números sin invertir el orden de las cuerdas.'],
   ['mi3','Arma tus primeros acordes','Forma Mi menor. Toca cada cuerda por separado y escucha si alguna queda apagada.','Hacer sonar las cuerdas indicadas sin rozar las vecinas.'],
   ['r1','Sostén el pulso','Mantén Mi menor y baja la mano con cada clic. Cuenta hasta cuatro y vuelve a empezar.','Completar cuatro vueltas sin acelerar.'],
   ['c1','Cambia entre dos acordes','Pasa de Mi menor a La menor. Prepara el movimiento antes del primer pulso.','Llegar al cambio sin detener la mano derecha.'],
   ['rp1','Toca tu primera pieza','Une las dos posiciones y sigue hasta el final. Si te equivocas, recupera el pulso.','Terminar cuatro vueltas seguidas sin parar.'],
   ['md2','Alterna la púa','Haz un golpe hacia abajo y otro hacia arriba, con el mismo volumen.','Alternar las direcciones sin tensar la muñeca.'],
   ['r2','Divide cada pulso','Cuenta «uno y dos y» en voz alta. Sube la mano en cada «y».','Tocar dos golpes del mismo largo por clic.'],
   ['c2','Encadena tres acordes','Prepara el próximo acorde mientras todavía suena el actual.','Repetir el ciclo sin cortar el ritmo.'],
   ['can1','Acompaña una canción','Lee el nombre del acorde antes del cambio y conserva el movimiento de la mano.','Seguir una secuencia de principio a fin.']
 ];
 const chapters=['Primeras notas','Acordes y pulso','Tocar de corrido'];
 const icons={
  tune:'M8 3v7a4 4 0 0 0 8 0V3M12 14v7M9 21h6M6 3h4m4 0h4',
  neck:'M3 4h18v16H3zM3 9h18M3 15h18M8 4v16M16 4v16',
  metro:'M3 20h18L15 4H9ZM10 16l8-11M8 16h8',
  arrow:'M5 12h14m-6-6 6 6-6 6',check:'m5 12 4 4L19 6',
  go:'M8 4l12 8-12 8Z',chart:'M4 19V9m8 10V4m8 15v-6',
  back:'M19 12H5m6 6-6-6 6-6',down:'m5 9 7 7 7-7'
 };
 function icon(k){return `<svg class="pu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`}
 function mark(){return '<img class="pu-iconmark" alt="" src="icons/icon-192.png">'}
 function brand(){return `<div class="brand pu-brand">${mark()}<div><h1>Púa</h1><p>${view==='ukelele'?'Ukelele':st.setup?'Guitarra':'Escuela'}</p></div></div>`}
 const artwork=()=>`<div class="pu-art" aria-hidden="true"><svg viewBox="0 0 500 360" preserveAspectRatio="xMidYMid slice">
 <defs>
 <linearGradient id="sunset"><stop stop-color="#f95d55"/><stop offset="1" stop-color="#ffbd67"/></linearGradient>
 <linearGradient id="grain" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#ffdc91"/><stop offset="1" stop-color="#ff7957"/></linearGradient>
 <pattern id="fibra" width="11" height="14" patternUnits="userSpaceOnUse"><path d="M4 0v14M8 0v14" stroke="#ec6850" stroke-width=".8" opacity=".35"/></pattern>
 </defs>
 <circle cx="332" cy="179" r="202" fill="#5e4a8b"/><circle cx="329" cy="172" r="165" fill="#c28dd9"/>
 <g fill="none" stroke="#efd6ff" opacity=".38">${Array.from({length:11},(_,i)=>`<circle cx="331" cy="171" r="${174+i*7}"/>`).join('')}</g>
 <g transform="translate(280 226) rotate(33)">
 <path id="body-guitar" d="M0 -119C-70 -119 -100 -82 -84 -34C-69 7 -91 18 -115 42C-167 94 -150 226 0 226S167 94 115 42C91 18 69 7 84 -34C100 -82 70 -119 0 -119Z" fill="url(#sunset)" stroke="#501f3c" stroke-width="12"/>
 <use href="#body-guitar" fill="url(#grain)" stroke="#ffda86" stroke-width="4"/><use href="#body-guitar" fill="url(#fibra)"/>
 <path d="M51 2C110 -6 89 95 56 74Q30 57 51 2" fill="#a23a40"/>
 <circle cy="0" r="51" fill="#83303b"/><circle r="48" fill="none" stroke="#ffd392" stroke-width="3"/><circle r="40" fill="#151827" stroke="#ffb171" stroke-width="3"/>
 <path d="M-21 -32L-17 -362H17L21 -32Z" fill="#2b2436" stroke="#141625" stroke-width="3"/>
 ${Array.from({length:19},(_,i)=>`<path d="M-20 ${-41-i*10-i*i*.44}h40" stroke="#d7b3a2" stroke-width="2"/>`).join('')}
 <g fill="#ffe6ac"><circle cy="-92" r="3"/><circle cy="-137" r="3"/><circle cy="-189" r="3"/></g>
 <rect x="-52" y="95" width="104" height="25" rx="5" fill="#392432"/><path d="M-28 102H28" stroke="#ffe9c3" stroke-width="4"/>
 ${Array.from({length:6},(_,i)=>`<path d="M${-16+i*6.4} -342L${-21+i*8.4} 112" stroke="#fff6d9" stroke-width="${1.55-i*.14}"/><circle cx="${-21+i*8.4}" cy="112" r="2.4" fill="#ffdf97"/>`).join('')}
 </g>
 <path d="M151 53Q154 82 180 84Q154 87 151 116Q148 87 122 84Q148 82 151 53M440 201Q443 218 460 220Q443 221 440 240Q437 221 420 220Q437 218 440 201" fill="#ffeab5"/>
 </svg></div>`;
 function welcome(){
   return `<div class="pu-intro">${brand()}<section class="pu-welcome">
     <div><div class="pu-kicker">Guitarra y ukelele</div>
     <h2>Aprende a tocar a tu ritmo.</h2><p>Elige tu punto de partida. Puedes cambiar de ruta cuando quieras.</p>
     <div class="pu-choices">${Object.entries(PRESETS).map(([k,v])=>`<button data-a="setup:${k}"><span><strong>${esc(v.l)}</strong><small>${k==='p'?'De tu primera cuerda a una pieza completa':'Explora técnicas y ensaya tus canciones'}</small></span>${icon('arrow')}</button>`).join('')}</div>
     <button class="uk-start" data-a="setup:uke">${Uke.icon} Empezar con ukelele ${icon('arrow')}</button>
     <button class="pu-link" data-a="imp">Recuperar mi respaldo</button><input id="impf" type="file" accept=".json" hidden></div>
     ${artwork()}</section><p class="pu-foot">Guardado en este navegador · Exporta tu progreso para llevarlo a otro dispositivo.</p></div>`
 }
 function normalize(state){
   const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
   if(!obj(state.study))state.study={guided:!state.setup};
   const s=state.study;
   if(!obj(s.draft)||!Object.hasOwn(LBY,s.draft.id))delete s.draft;
   if(!Object.hasOwn(LBY,s.recent))delete s.recent;
   if(s.notes&&!['good','best','n'].every(k=>Number.isSafeInteger(s.notes[k])&&s.notes[k]>=0))delete s.notes;
   if(!obj(state.les))state.les={};
   for(const [id,r] of Object.entries(state.les)){
     if(!obj(r)){delete state.les[id];continue}
     if(!Number.isInteger(r.n))r.n=1;
     for(const key of ['nextBpm','bestBpm']){
       if(key==='bestBpm'&&r[key]===0)continue;
       if(!Number.isInteger(r[key])||r[key]<30||r[key]>240)delete r[key]
     }
     if(r.history)r.history=Array.isArray(r.history)?r.history.filter(x=>obj(x)&&Number.isFinite(x.at)&&Number.isFinite(x.score)&&
       (x.clean==null||Number.isInteger(x.clean))&&(x.bpm==null||Number.isFinite(x.bpm))).slice(-60):[];
   }
 }
 const latest=()=>st.study?.recent;
 const draft=()=>st.study?.draft;
 const due=()=>steps.findIndex(x=>!passed(x[0]));
 const progress=()=>steps.filter(x=>passed(x[0])).length;
 const guided=()=>st.study?.guided!==false&&progress()<steps.length;
 function guide(){
   const d=draft(),id=d?.id,idx=steps.findIndex(t=>t[0]===id);
   const i=idx<0?due():idx;
   const item=steps[i];if(!item)return '';
   const [code,title,text]=item,n=progress(),r=st.les[code];
   return `<section class="pu-hero">${artwork()}<div class="pu-copy">
    <div class="pu-kicker">${id===code?'Continuar ejercicio':'Desde cero'} <span>/</span> Paso ${i+1} de 12</div>
    <h2>${title}</h2><p>${text}</p>
    <div class="pu-actions"><button class="pu-primary" data-a="les:${code}">${icon('go')} ${id===code?'Retomar':r?'Volver a intentar':'Empezar ejercicio'}</button><button class="pu-link" data-a="tab:afin">${icon('tune')} Afinar</button></div>
    <div class="pu-segments">${steps.map(([id],k)=>`<i class="${passed(id)?'ok':k===i?'next':''}"></i>`).join('')}</div>
    <small>${n} de 12 pasos aprobados · ${chapters[Math.floor(i/4)]}</small></div></section>`
 }
 const btn=(id,title,cls='pu-link')=>`<button class="${cls}" data-a="les:${id}">${esc(title)} ${icon('arrow')}</button>`;
 function path(full){
   const first=due(),chapter=first<0?2:Math.floor(first/4);
   return `<section class="pu-path"><div class="pu-rowhead"><h3>${full?'Desde cero':'Tu ruta'}</h3>${full?`<button class="pu-link" data-pu="guide">${guided()?'Priorizar canciones':'Priorizar esta ruta'}</button>`:'<button class="pu-link" data-a="tab:ruta">Ver 12 pasos →</button>'}</div>
   ${full?'<p class="sub">Aprueba con 70 % o más. En los ejercicios con pulso cuenta las vueltas limpias. Puedes volver a practicar cualquier paso.</p>':''}
   ${chapters.map((chapterName,j)=>!full&&chapter!==j?'':`<div class="pu-group"><div class="pu-kicker">0${j+1} / ${chapterName}</div>${steps.slice(j*4,j*4+4).map(([id,n],pos)=>{
      const i=j*4+pos,r=st.les[id],ok=passed(id);
      return `<button class="pu-step ${ok?'done':i===first?'active':''}" data-a="les:${id}"><i>${ok?icon('check'):i+1}</i><span><b>${n}</b><small>${esc(AR[LBY[id].a].n)}${r?' · Mejor '+r.best+' %':''}</small></span>${i===first?'<em>Ahora</em>':icon('arrow')}</button>`
    }).join('')}</div>`).join('')}
    ${first<0?'<button class="pu-primary" data-a="tab:canciones">Ensayar una canción</button>':''}</section>`
 }
 function weekly(){
   const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i-6);return {sec:st.hist[dk(d)]?.sec||0,label:d.toLocaleDateString('es-CL',{weekday:'short'}).replace('.','')}});
   const t=week.reduce((a,x)=>a+x.sec,0),max=Math.max(60*st.mins,...week.map(x=>x.sec));
   return `<section class="pu-week"><div class="pu-rowhead"><h3>Últimos 7 días</h3><button class="pu-link" data-a="tab:prog">Progreso →</button></div><div class="pu-total"><b>${Math.floor(t/60)}</b> min <small>${week.filter(d=>d.sec>0).length} días con práctica</small></div>
   <div class="pu-chart">${week.map(d=>`<div aria-label="${d.label} ${fmt(d.sec)}"><small>${d.sec?fmt(d.sec):'–'}</small><div><i style="height:${100*d.sec/max}%"></i></div>${d.label}</div>`).join('')}</div>
   <div class="pu-rowhead"><span>Meta diaria</span><div class="pu-pills">${[10,20,30].map(m=>`<button aria-pressed="${st.mins===m}" data-a="mins:${m}">${m} min</button>`).join('')}</div></div></section>`
 }
 function dashboard(){
    const pl=plan(st.mins),h=today(),dn=pl.filter(b=>h.done?.[b[0]]).length;
    const song=Biblioteca.goal();
    return `${guide()}${draft()&&!steps.some(s=>s[0]===draft().id)?focusLesson():''}${song?`<div class="pu-resume"><span>Mi canción · ${esc(song.title)}</span>${Biblioteca.action(song,'continuar','Retomar ensayo','main')}</div>`:''}<div class="pu-home"><div>${path(false)}${repasoCard()}${dueCard()}</div>
      <div>${weekly()}<button class="pu-explore" data-a="tab:mastil">${icon('neck')}<span><b>Explorar el mástil</b><small>Escucha notas y ponte a prueba</small></span>${icon('arrow')}</button></div></div>
      <details class="pu-extra"><summary>Rutina de ${st.mins} minutos y lecciones sugeridas</summary>${planCard(pl,h,dn,dn===pl.length)}</details>`
 }
 function focusLesson(){
   const id=draft()?.id||latest(),l=LBY[id];if(!l)return '';
   return `<div class="pu-resume"><span>${draft()?'En curso':'Último ejercicio'} · ${esc(l.n)}</span>${btn(l.id,draft()?'Retomar':'Repetir')}</div>`
 }
 function adapt(){
   if(!st.setup)return;
   const app=$('#app');
   if(view==='hoy'&&!guided())app.insertAdjacentHTML('afterbegin',focusLesson());
   if(view==='escuela'&&escF==='all')app.insertAdjacentHTML('afterbegin',`<div class="pu-resume"><span>Desde cero · ${progress()} / 12 pasos</span><button class="pu-link" data-a="tab:ruta">Ver ruta →</button></div>`);
   if(view==='prog'){app.insertAdjacentHTML('afterbegin',metrics());fillMetric()}
   if(view==='hoy'||view==='prog'){
     const hero=app.querySelector('.pu-hero,.gd-hero,.pu-metrics');
     if(hero)hero.insertAdjacentHTML('afterend',Uke.link());else app.insertAdjacentHTML('afterbegin',Uke.link())
   }
   if(view==='afin'&&guided())app.insertAdjacentHTML('afterbegin',`<div class="pu-resume"><span>¿Ya afinaste las seis cuerdas?</span>${btn(steps[due()][0],'Seguir mi ruta')}</div>`);
   if(view!=='mastil')quiz=null;
   else if(quiz&&$('#pu-mapview'))app.querySelector('.subnav')?.remove();
   else{app.innerHTML='<div id="pu-mapview"></div>';mapPage()}
 }

 function recording(){return P?.mode==='les'&&P.L&&!P.res}
 function checkpoint(){
   if(!recording()||!st.setup)return;
   st.study??={};
   const elapsed=Math.max(0,P.ela||0),extra=elapsed-(P.paid||0);
   if(extra>0)addTime(extra);
   P.paid=elapsed;
   st.study.draft={id:P.L.id,bpm:P.bpm,elapsed,idx:P.guideIdx||0,phase:P.phase,laps:P.laps||0};
   save()
 }
 function resume(){
   if(!recording())return;
   const d=draft(),r=st.les[P.L.id],b=P.L.b;
   if(b&&r?.nextBpm)P.bpm=r.nextBpm;
   if(d?.id===P.L.id&&P.phase==='play'){
     if(Number.isInteger(d.bpm)&&d.bpm>=30&&d.bpm<=240)P.bpm=d.bpm;
     P.ela=P.paid=Math.min(86400,Math.max(0,d.elapsed|0));P.guideIdx=Math.max(0,d.idx|0);
     P.laps=Math.max(0,d.laps|0)
   }
   checkpoint()
 }
 function track(r,nr,score){
   const b=P.L.b, list=Array.isArray(r?.history)?r.history.slice():[];
   if(!list.length&&r?.t&&Number.isFinite(r.last))list.push({at:r.t,score:r.last,bpm:b?r.bpm:null,legacy:true});
   const attempt={at:nr.t,score,bpm:b?P.bpm:null,clean:b?(P.v||0):null,sec:P.ela||0,quiz:!!P.L.quiz,laps:P.laps||0};
   const prev=list.at(-1);
   if(b){
     const clean=attempt.clean===4&&score>=85;
     const faster=clean&&prev?.bpm===P.bpm&&prev.clean===4&&prev.score>=85;
     const slower=attempt.clean<2||score<70;
     nr.nextBpm=faster&&P.bpm<b[1]?Math.min(b[1],P.bpm+(b[2]||5)):slower?Math.max(30,P.bpm-(b[2]||5)):P.bpm;
     nr.bestBpm=Math.max(r?.bestBpm||0,clean?P.bpm:0)
   }
   nr.history=[...list,attempt].slice(-60);st.study??={};st.study.recent=P.L.id;delete st.study.draft;
 }
 function after(){
   if(P.mode!=='les')return '';
   const id=P.L.id,r=st.les[id],n=due(),i=steps.findIndex(z=>z[0]===id);
   const neighbor=n<0?'':steps[n][0],passedNow=r.last>=70;
   const msg=r.nextBpm?(r.nextBpm>r.bpm?'Dos intentos con cuatro vueltas limpias. Prueba a ':r.nextBpm<r.bpm?'Vuelve a intentarlo más lento, a ':'Vuelve a trabajar a ')+r.nextBpm+' BPM.':'';
   const next=passedNow&&i>=0&&neighbor&&guided()?neighbor:id;
   return `<section class="pu-outcome"><span class="pu-kicker">${r.n} ${r.n===1?'intento':'intentos'} · Mejor ${r.best} %</span>
   <p>${msg} ${i>=0?progress()+' de 12 pasos aprobados.':''}</p>
   ${passedNow&&n<0&&i>=0?'<button class="pu-primary" data-a="tab:canciones" data-pu="songs">Elegir una canción</button>':btn(next,next===id?'Repetir ejercicio':'Siguiente · '+LBY[next].n,'pu-primary')}
   ${next!==id?btn(id,'Repetir este ejercicio'):''}</section>`
 }
 function metrics(){
   const ids=LES.filter(l=>st.les[l.id]).sort((a,b)=>st.les[b.id].t-st.les[a.id].t);
   return `<section class="pu-metrics"><div class="pu-rowhead"><h3>Tu evolución</h3><button data-a="tab:ruta" class="pu-link">Ruta · ${progress()}/12 →</button></div>
   ${ids.length?`<label class="pu-select">Ejercicio<select id="pu-which">${ids.map(l=>`<option value="${l.id}">${esc(l.n)}</option>`).join('')}</select></label><div id="pu-results"></div>`:
    '<p class="sub">Aquí verás la primera comparación al completar dos intentos de una lección.</p>'+btn(steps[0][0],'Empezar desde cero','pu-primary')}
   <p class="cap">${quizText()} · <button class="pu-link" data-a="tab:mastil">Practicar notas</button></p>
   <div class="pu-local">${avisoGuardar?'Error al guardar. Exporta una copia.':'Guardado local en este navegador'} · <button class="pu-link" data-a="exp">Exportar progreso</button></div></section>`
 }
 function fillMetric(){
   const sel=$('#pu-which');if(!sel)return;sel.onchange=fillMetric;
   const id=sel.value,r=st.les[id],l=LBY[id],list=r.history?.length?r.history:[{score:r.last,at:r.t,bpm:l.b?r.bpm:null,legacy:true}];
   const prev=list.at(-2),delta=prev?r.last-prev.score:0;
   const stats=[[r.n||list.length,'Intentos'],[r.last+' %','Último'],[r.best+' %','Mejor'],[prev?(delta>0?'+':'')+delta+' pts':'—','Cambio']];
   if(l.b)stats.push([r.bestBpm||'—','BPM limpios'],[r.nextBpm||r.bpm,'Próximos BPM']);
   $('#pu-results').innerHTML=`<div class="pu-stats">${stats.map(([v,n])=>`<span><b>${esc(v)}</b>${n}</span>`).join('')}</div>
   <div class="pu-hist">${list.slice(-10).map(x=>`<div title="${new Date(x.at).toLocaleString('es-CL')}"><b>${x.score}%</b><div><i style="height:${Math.max(2,Math.min(100,x.score))}%" class="${x.score>=70?'pass':''}"></i></div><small>${new Date(x.at).toLocaleDateString('es-CL',{day:'numeric',month:'numeric'})}</small></div>`).join('')}</div>
   <p class="cap">${l.quiz?'Puntaje según respuestas correctas.':l.b?'Autoevaluación y vueltas limpias. Tu marca de BPM exige 4/4 limpias y 85 % o más. Tras dos intentos así al mismo tempo, la app propone subir un paso.':'Según los criterios de tu autoevaluación.'} ${passed(id)?'Repaso desde el '+new Date(venceRepaso(r)).toLocaleDateString('es-CL')+'.':'Apruebas desde 70 %.'}</p>
   <details><summary>Ver intentos guardados</summary>${list.slice().reverse().map(h=>`<div class="pu-log"><span>${new Date(h.at).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'})}</span><b>${h.score} %</b><span>${h.bpm?h.bpm+' BPM':''} ${h.clean!=null?h.clean+'/4 limpias':''}${Number.isInteger(h.laps)&&h.laps>0?' · Guía × '+h.laps:''}${h.legacy?' Anterior':''}</span></div>`).join('')}</details>${btn(id,'Volver a practicar','pu-primary')}`
 }
 function lessonTip(l){
   const i=steps.findIndex(z=>z[0]===l.id);
   return i<0?'':`<div class="pu-task"><b>Paso ${i+1} / 12 · Objetivo</b><p>${steps[i][3]}</p></div>`
 }
 function laps(l){
   return `<div class="pu-laps"><div class="pu-rowhead"><b>Vueltas con metrónomo · <span id="pu-laps">${P.laps||0}</span></b><button class="pu-link" data-pu="restart">Ir al inicio</button></div>
     <progress id="pu-cycle" aria-label="Avance de la vuelta" max="1" value="0"></progress>
     <small>${l.b?'Intenta tocar cuatro vueltas limpias. Al terminar, indica cuántas te salieron seguidas.':'Sigue cada nota hasta el final y escucha si suena limpia.'}</small></div>`
 }
 function pulse(el,idx){
   if(!recording()||!P.running||P.phase!=='play')return;
   const n=VZ[el.dataset.vz]?.fr.length,display=$('#pu-laps');
   if(!n||!display)return;
   if(idx%n===0&&P.cycleStart===idx-n){
     P.laps=(P.laps||0)+1;display.textContent=P.laps
   }
   if(idx%n===0)P.cycleStart=idx;
 }
 function showFrame(el,fr,i){
   const x=fr[i];if(!x)return;
   if(P?.mode==='les'&&el.closest('#player')){
     P.guideIdx=i;
     const bar=$('#pu-cycle');if(bar){bar.max=fr.length;bar.value=i+1}
   }
   const d=el.querySelector('.pu-guide');if(!d)return;
   const holder=d.querySelector('[data-dots]'),shape=x.shape||[];
   const key=Object.keys(CH).find(k=>lab(k)===x.t);
   if(key&&el.closest('#player')&&P?.L?.cue){
     const cues=P.L.cue,bar=Math.floor(i/((P.L.sub||1)*(P.L.cb||beatsDe(P.L))))%cues.length;
     const selected=lab(cues[bar])===x.t?bar:cues.findIndex(k=>lab(k)===x.t);
     document.querySelectorAll('#player #cues>div').forEach((c,j)=>c.classList.toggle('on',j===selected))
   }
   const info=d.querySelector('.pu-now');
   info.textContent=`${i+1}/${fr.length}  ·  ${x.t?x.t+'  ·  ':''}${x.n.length>1?x.n.map(([s,f])=>note(midi(s,f),language())).join('   '):x.n.length?caption(x.n,0,language()):x.d==='x'?'Apaga las cuerdas':'Deja sonar'}`;
   if((key||'')!==d.dataset.chord){
     d.dataset.chord=key||'';
     d.querySelector('.pu-position').innerHTML=key?strip(CH[key].f,language(),0,CH[key].n)+'<small>T = traste · D = dedo (1 es el índice) · × = evita esa cuerda</small>':'';
   }
   if(holder.parentElement.open)follow(holder,x.n,{shape,lang:language()});
 }
 function visuals(fr){
   if(!fr.some(x=>x.n.length||x.shape))return '';
   return `<div class="pu-guide"><div class="pu-now"></div><div class="pu-position"></div>
     <details class="pu-mapdetails"><summary>Notas por cuerda y traste</summary><div data-dots></div><small>El color sólido indica qué tocar. El contorno marca la posición del acorde.</small></details>
     <div class="pu-stepper"><button data-pu="prev" aria-label="Nota anterior">←</button><button data-pu="hear">Escuchar paso</button><button data-pu="next" aria-label="Nota siguiente">→</button></div></div>`
 }
 function initVizes(){
   document.querySelectorAll('.viz:not([data-ready])').forEach(el=>{
     el.dataset.ready='1';const v=VZ[el.dataset.vz];if(!v)return;
     const details=el.querySelector('.pu-mapdetails');
     if(details){details.open=!!st.study?.live;details.ontoggle=()=>{if(!el.isConnected)return;st.study??={};st.study.live=details.open;save();showFrame(el,v.fr,v.i)}}
     const player=el.closest('#player');
     if(player&&P?.focus)focusView(player.querySelector('[data-pu="focus"]'),true);
     vzShow(el,player&&P?.mode==='les'?P.guideIdx||0:0);
   })
 }

 const language=()=>[0,1,2].includes(st.study?.lang)?st.study.lang:0;
 let chosen=[5,0],filter=-1,tune='std',chord='',quiz=null;
 const quizText=()=>{const q=st.study?.notes;return q?.n?`Mástil · ${q.good}/${q.n} aciertos · Mejor serie de 8 preguntas: ${q.best||0}/8`:'Mástil · Aún no hay intentos'};
 function sound(s,f){stopSounds();Met.ensure();tone(midi(s,f,TUNINGS[tune][1]),Met.ctx.currentTime+.02,1.5,.32,6-s)}
 function newQ(){
   const q=quiz;const s=Math.floor(Math.random()*6),f=Math.floor(Math.random()*(q.limit+1));
   q.pos=[s,f];q.answer=midi(s,f,TUNINGS[tune][1])%12;q.used=false;
   q.options=shuffle([q.answer,(q.answer+1)%12,(q.answer+5)%12,(q.answer+10)%12]);
   mapPage();const el=$('.pu-ask .pu-shape');if(el)el.scrollIntoView({block:'nearest',inline:'center'})
 }
 function answer(k){
   if(!quiz||quiz.used||quiz.n>=8)return;
   const q=quiz;q.used=true;q.n++;const right=k===q.answer;
   st.study??={};const v=st.study.notes??={n:0,good:0,best:0};
   v.n++;if(right){q.good++;v.good++}if(q.n===8){v.best=Math.max(v.best,q.good);v.last=q.good}
   save();sound(...q.pos);
   $('#pu-feedback').textContent=(right?'¡Correcto! ':'La respuesta es ')+note(q.answer,language())+' · '+q.good+' de '+q.n+' aciertos';
   $('.pu-ask .pu-shape span').textContent=note(q.answer,language());
   document.querySelectorAll('[data-answer]').forEach(b=>{b.disabled=true;if(+b.dataset.answer===q.answer)b.classList.add('right')});
   const b=$('#pu-again');b.hidden=false;b.focus({preventScroll:true});
   $('#pu-quiztext').textContent=quizText()
 }
 function mapPage(){
   if(view!=='mastil')return;
   const lang=language(),q=quiz,app=$('#pu-mapview'),b=TUNINGS[tune][1];
   if(!app)return;
   app.innerHTML=`<section class="pu-map"><div class="pu-rowhead"><div><div class="pu-kicker">6 cuerdas / 24 trastes</div><h3>${q?'Reconoce la nota':'Explora el mástil'}</h3></div>
    <button data-pu="quiz" class="pu-primary">${q?'Salir del reto':'Reto de 8 notas'}</button></div>
    ${q?`<div class="pu-question">${q.n+1}/8 · ${TUNINGS[tune][0]} · ¿Qué nota hay en la ${6-q.pos[0]}ª cuerda, ${q.pos[1]?'traste '+q.pos[1]:'al aire'}?</div>`:`<div class="pu-filters">
    <label>Notación<select id="pu-lang">${['Do · Re · Mi (♯)','C · D · E (♯)','Do · Re · Mi (♭)'].map((t,i)=>`<option value="${i}" ${lang===i?'selected':''}>${t}</option>`).join('')}</select></label>
    <label>Afinación<select id="pu-tune">${Object.entries(TUNINGS).map(([k,v])=>`<option value="${k}" ${tune===k?'selected':''}>${v[0]}</option>`).join('')}</select></label>
    <label>Destacar nota<select id="pu-filter"><option value="-1">Todas</option>${names[lang].map((v,i)=>`<option value="${i}" ${filter===i?'selected':''}>${v}</option>`).join('')}</select></label>
    <label>Acorde<select id="pu-chord" ${tune!=='std'?'disabled':''}><option value="">${tune!=='std'?'Usa Estándar':'Sin acorde'}</option>${Object.keys(CH).map(c=>`<option value="${c}" ${chord===c?'selected':''}>${lab(c)}</option>`).join('')}</select></label></div>`}
    <div class="${q?'pu-ask':''}">${grid({lang,b,quiz:!!q,max:q?q.limit:24})}</div>
    ${q?`<div class="pu-answers">${q.options.map(x=>`<button data-answer="${x}">${note(x,lang)}</button>`).join('')}</div>
    <div id="pu-feedback" role="status">Elige una de las cuatro notas.</div><button hidden class="pu-primary" id="pu-again" data-pu="again">${q.n===7?'Ver resultado':'Siguiente nota'}</button>`:
    `<div id="pu-picked"></div><p class="sub">La 1ª es la cuerda más delgada. El 0 indica la cuerda al aire. Cada traste suma un semitono. Desliza para llegar al traste 24.</p>`}
    <p class="cap" id="pu-quiztext">${quizText()}</p></section>
    ${q?'':`<div class="pu-resume"><span>¿Quieres practicar con la guitarra?</span>${btn('can2','Leer tablatura')}${btn('mi3','Formar acordes')}</div>`}`;
   if(q){$('.pu-ask [data-cell="'+q.pos.join('-')+'"]').classList.add('pu-shape');return}
   $('#pu-lang').onchange=e=>{st.study??={};st.study.lang=+e.target.value;save();mapPage()};
   $('#pu-tune').onchange=e=>{tune=e.target.value;chord='';mapPage()};
   $('#pu-filter').onchange=e=>{filter=+e.target.value;chord='';paintMap()};
   $('#pu-chord').onchange=e=>{chord=e.target.value;filter=-1;paintMap()};
   paintMap()
 }
 function paintMap(){
   const b=TUNINGS[tune][1],[s,f]=chosen,m=midi(s,f,b),l=language();
   $('#pu-filter').value=filter;$('#pu-chord').value=chord;
   document.querySelectorAll('.pu-map .pu-cell').forEach(c=>{
     const [r,t]=c.dataset.cell.split('-').map(Number);
     c.classList.toggle('pu-shape',filter===+c.dataset.pc);
     c.classList.toggle('pu-sound',chord?CH[chord].f[r]===t:filter<0&&s===r&&f===t);
     c.classList.toggle('pu-fade',filter>=0&&filter!==+c.dataset.pc)
   });
   const next=$('#pu-picked');
   if(chord){
      next.innerHTML=`<div class="pu-chordviewer"><div>${chordSVG(chord)}</div><div><div class="pu-rowhead"><h3>${lab(chord)}</h3><button data-pu="chord" class="pu-link">▶ Escuchar</button></div>${strip(CH[chord].f,l,0,CH[chord].n)}<p class="cap">T = traste · D = dedo · × = no tocar. Los dedos se cuentan desde el índice.</p></div></div>`;
      const sc=$('.pu-map .pu-scroll');sc.scrollLeft=0
   }else next.innerHTML=filter<0?`<div class="pu-listen"><b>${pitch(m,l)}</b><span>${6-s}ª cuerda · ${f?'Traste '+f:'Al aire'} · ${(440*2**((m-69)/12)).toFixed(1)} Hz</span><button class="pu-link" data-pu="listen">▶ Oír de nuevo</button></div>`:`<p>Se destacan todas las posiciones de <b>${note(filter,l)}</b>. Pulsa una para escucharla.</p>`
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-pu],[data-answer],.pu-map .pu-cell');if(!b)return;
   if(b.dataset.cell){if(!quiz){chosen=b.dataset.cell.split('-').map(Number);chord='';filter=-1;sound(...chosen);paintMap()}else sound(...b.dataset.cell.split('-').map(Number));return}
   if(b.dataset.answer!=null)return answer(+b.dataset.answer);
   switch(b.dataset.pu){
     case 'focus':focusView(b,!P.focus);break;
     case 'restart':{
       pausePractice();const el=$('#player .viz');if(el)vzShow(el,0,true);
       checkpoint();break
     }
     case 'guide':st.study??={};st.study.guided=!guided();save();view='hoy';render();window.scrollTo(0,0);break;
     case 'listen':sound(...chosen);break;
     case 'songs':closePlayer();break;
     case 'chord':vzSound({n:CH[chord].f.map((f,i)=>[i,f]).filter(x=>x[1]>=0)});break;
     case 'quiz':if(quiz){quiz=null;mapPage()}else{quiz={n:0,good:0,limit:st.study?.notes?.best>=7?12:5};newQ()}break;
     case 'again':if(!quiz)return;if(quiz.n===8){const p=quiz.good;quiz=null;mapPage();toast(`${p}/8 · ${p>=7?'Sigue hasta el traste 12.':'Repite con calma las posiciones.'}`)}else newQ();break;
     default:{
       const el=b.closest('.viz'),v=el&&VZ[el.dataset.vz];if(!v)return;
       const i=(v.i+v.fr.length+(b.dataset.pu==='prev'?-1:b.dataset.pu==='next'?1:0))%v.fr.length;
       pausePractice();
       vzShow(el,i,true);vzSound(v.fr[i]);checkpoint()
     }
   }
 });
 addEventListener('pagehide',checkpoint);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording()){
   if(P.running){P.running=false;Met.stop();const go=$('#go');if(go)go.textContent='▶ Seguir'}
   checkpoint()
 }});
 function pausePractice(){
   if(P?.running){P.running=false;Met.stop();const go=$('#go');if(go)go.textContent='▶ Seguir'}
   stopSounds()
 }
 function focusView(button,on){
   if(!button)return;
   P.focus=on;button.closest('.in').classList.toggle('pu-focus',on);
   button.textContent=on?'Ver instrucciones':'Vista de práctica';
   button.setAttribute('aria-pressed',String(on));$('#player').scrollTop=0
 }
 function criteria(){
   const cr=AR[P.a].cr;
   if(P.L.id!=='md1')return cr;
   return cr.map((c,i)=>i===1?['Pulso constante','Das cuatro golpes hacia abajo en cada cuerda, uno por clic.','Cuenta en voz alta y cambia de cuerda en el siguiente uno.']:c)
 }
 return {normalize,pausePractice,criteria,laps,pulse,brand,icon,welcome,adapt,path,guide,progress,steps,guided,dashboard,checkpoint,resume,track,after,lessonTip,visuals,showFrame,initVizes,mapPage,clearQuiz(){quiz=null}}
})();
