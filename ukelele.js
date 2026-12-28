/* Púa · Ukelele. Orden interno de las cuerdas: cuarta a primera.
   El Sol alto es reentrante. Solo cambia de octava la cuarta cuerda. */
const Uke=(()=>{
 const shapes={
   C:['Do mayor','0003','0003'],Am:['La menor','2000','2000'],F:['Fa mayor','2010','2010'],
   G7:['Sol séptima','0212','0213'],G:['Sol mayor','0232','0132'],C7:['Do séptima','0001','0001'],
   Dm:['Re menor','2210','2310'],A:['La mayor','2100','2100'],A7:['La séptima','0100','0100'],
   D:['Re mayor','2220','1230'],Em:['Mi menor','0432','0321'],E7:['Mi séptima','1202','1203']
 };
 const strings=['G','C','E','A'];
 const chord=k=>[...shapes[k][1]].map((f,s)=>[s,+f]);
 const stroke=(k,up=false)=>({k,up,points:chord(k)});
 const bars=(keys,alternate=false)=>keys.split(' ').flatMap(k=>Array.from({length:4},(_,i)=>stroke(k,alternate&&i%2===1)));
 const single=(s,f=0,k='')=>({points:[[s,f]],k});
 const vuelta='F G Am G ',coro='F F G G F F G G ';
 // Un paso por pulso. Las dos corcheas comparten la postura del acorde.
 const takeBars=names=>bars(names).map((step,i)=>({...step,hits:['↓↑','X↑','·↑','X↑'][i%4]}));
 const sections={
   'take-on-me':[[1,'Estrofa'],[17,'Coro']],
   luna:[[1,'Intro'],[17,'Estrofa 1'],[33,'Interludio'],[41,'Estrofa 2'],[57,'Coro 1'],[73,'Estrofa 3'],[89,'Coro 2'],[105,'Vocalización'],[109,'Cierre']]
 };
 const course=[
   ['aire','Tus cuatro cuerdas','Toca al aire','Sujeta el cuerpo contra el pecho. Pulsa desde la 4ª cuerda, la más cerca de tu cara, hasta la 1ª. El 0 significa al aire.',55,[0,1,2,3,0,1,2,3].map(s=>single(s))],
   ['do','Tu primer acorde','Do mayor','Pon el anular en el traste 3 de la 1ª cuerda. Escucha cada cuerda y luego rasguea las cuatro hacia abajo con el índice.',55,[...chord('C').map(([s,f])=>single(s,f,'C')),...bars('C')]],
   ['cambio','Cambia sin parar','Do y La menor','Al pasar a La menor, suelta el anular y apoya el dedo medio en el segundo traste de la 4ª cuerda. Cambia cada cuatro pulsos.',60,bars('C Am C Am')],
   ['fa','Un dedo más','La menor y Fa','Mantén el dedo medio en su lugar. Añade el índice en el primer traste de la 2ª cuerda para formar Fa.',60,bars('Am F Am F')],
   ['vuelta','Vuelve a Do','Sol séptima y Do','Forma el triángulo de Sol séptima. Para llegar a Do, desliza el anular un traste hacia el cuerpo y levanta los otros dedos.',55,bars('G7 C G7 C')],
   ['ritmo','Alterna el rasgueo','Abajo y arriba','Haz un movimiento por clic. Baja de la 4ª a la 1ª y vuelve hacia arriba sin tensar la muñeca. Mantén el movimiento al cambiar.',75,bars('C Am F G7',true)],
   ['pasada','De corrido','Ocho compases','Da cuatro golpes por acorde. Si te pierdes, conserva el pulso y vuelve a entrar en el siguiente cambio. Termina los ocho compases sin pausar.',65,bars('C Am F G7 C Am G7 C')],
   ['luna','Luna','Zoé · Acompañamiento','Versión simplificada del PDF para ukelele. Da cuatro golpes por acorde. En el coro permanece dos compases en Fa y dos en Sol. Mantén la mano en movimiento al volver a la estrofa.',85,
    bars((vuelta.repeat(14)+coro.repeat(2)+vuelta.repeat(4)+coro.repeat(2)+vuelta+'F G F G F G F G').trim())],
   ['take-on-me','Take On Me','a-ha · Estrofa y coro','Base del tutorial de Flor Ansaldo. Sigue el rasgueo de 4:29. Apaga con la palma en 2 y 4. En 3, baja sin tocar y vuelve hacia arriba. La estrofa se explica en 1:55 y el coro en 5:08.',75,
    takeBars(('Am D G C '.repeat(4)+'G D Em C '.repeat(4)).trim())]
 ].map(([id,title,subtitle,tip,tempo,steps])=>({id,title,subtitle,tip,tempo,steps}));
 const el=id=>document.getElementById('uk-'+id);
 const data=()=>st.uke;
 const cur=()=>course.find(l=>l.id===data().id)||course[0];
 const record=(l=cur())=>data().log[l.id];
 const tuning=()=>[data().low?55:67,60,64,69];
 const pitch=m=>Diapason.pitch(m,st.study?.lang===1?1:0);
 const number=(x,lo,hi,fallback=0)=>Number.isInteger(x)&&x>=lo&&x<=hi?x:fallback;
 function normalize(state){
   const u=state.uke||{},log={};
   for(const l of course){
     const r=u.log?.[l.id]||{};
     const tries=number(r.tries,0,1e7);
     log[l.id]={bpm:number(r.bpm,35,160,l.tempo),pos:number(r.pos,0,l.steps.length-1),
       tries,clean:number(r.clean,0,tries),best:number(r.best,35,160),seconds:number(r.seconds,0,1e9),
       result:['clean','miss','stop'].includes(r.result)?r.result:'',lastTempo:number(r.lastTempo,35,160)}
   }
   state.uke={id:course.find(l=>l.id===u.id)?.id||course[0].id,low:u.low===true,guide:u.guide!==false,log,home:u.home===true,map:u.map===true}
 }
 const passed=()=>course.filter(l=>record(l).clean>0).length;
 const total=()=>Object.values(data().log).reduce((a,r)=>a+r.seconds,0);
 const icon='<svg class="pu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8 18 2l4 4-6 6c.7 3-1 3-2 4-1 1-1 6-6 6a6 6 0 0 1-6-6c0-5 5-5 6-6 1-1 1-2 4-2Z"/><circle cx="10" cy="14" r="2"/><path d="m5 16 3 3m4-7 7-7"/></svg>';
 function link(){
   return `<button class="uk-link" data-a="tab:ukelele">${icon}<span><b>Ukelele</b><small>${passed()}/${course.length} pasos · ${cur().title} · ${fmt(total())}</small></span>${Pua.icon('arrow')}</button>`
 }
 const art=`<svg class="uk-art" viewBox="0 0 310 180" aria-hidden="true">
   <circle cx="170" cy="97" r="82" fill="#ffdb98"/><g fill="none" stroke="#d8ffed" opacity=".4">
   ${[93,102,111,120].map(r=>`<circle cx="170" cy="97" r="${r}"/>`).join('')}</g>
   <g transform="translate(156 87) rotate(45)">
   <path fill="#923e32" d="M0-30C-28-30-39-12-32 9Q-27 21-37 34C-65 80-35 112 0 112S65 80 37 34Q27 21 32 9C39-12 28-30 0-30Z"/>
   <path stroke="#ffcb7e" stroke-width="3" fill="#f58854" d="M0-32C-25-32-35-12-29 6Q-24 18-34 31C-60 69-32 103 0 103S60 69 34 31Q24 18 29 6C35-12 25-32 0-32Z"/>
   <circle cy="30" r="18" fill="#19202c" stroke="#ffedb2" stroke-width="3"/>
   <path fill="#38282a" d="M-11 8V-82L-17-109H17L11-82V8Z"/>
   <rect x="-22" y="66" width="44" height="10" rx="3" fill="#36242a"/>
   <path stroke="#fff0cd" stroke-width="1.1" d="M-7-98V71M-2-98V71M2-98V71M7-98V71M-11-80H11M-11-65H11M-11-51H11M-11-38H11M-11-26H11M-11-15H11M-11-5H11"/>
   <path d="M-20-103h40m-38 13h36" stroke="#f5ae6d" stroke-width="5" stroke-linecap="round"/></g>
   <path fill="#fff5ce" d="M56 15Q56 36 78 36Q56 36 56 57Q56 36 34 36Q56 36 56 15M263 93Q263 109 279 109Q263 109 263 125Q263 109 247 109Q263 109 263 93"/>
 </svg>`;
 // Las referencias de práctica se sintetizan localmente. No dependen de muestras de guitarra.
 function sound(points,t,up=false,muted=false){
   const ctx=Met.ctx,base=tuning(),seq=up?points.slice().reverse():points;
   seq.forEach(([s,f],i)=>{
     const start=t+i*(muted ? .004 : .018),hz=midiHz(base[s]+f);
     [1,2,3].forEach((p,h)=>{
       const o=ctx.createOscillator(),v=ctx.createGain(),a=[.16,.055,.02][h]/Math.sqrt(points.length);
       o.frequency.value=hz*p;v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(a,start+.006);
       v.gain.exponentialRampToValueAtTime(.0001,start+(muted ? .055 : 1.35)/p);
       o.connect(v);v.connect(Met.out());o.start(start);o.stop(start+1.4/p)
     })
   })
 }
 function preview(points,up=false){stopSounds();Met.ensure();sound(points,Met.ctx.currentTime+.025,up)}
 function hit(step,slot,t){
   const symbol=step.hits?.[slot]||(step.up?'↑':'↓');
   if(symbol!=='·')sound(step.points,t,symbol==='↑',symbol==='X');
 }
 function diagram(k){
   const [name,frets,fingers]=shapes[k];
   return `<svg class="uk-diag" role="img" aria-label="${name}, trastes de cuarta a primera: ${[...frets].join(', ')}" viewBox="0 0 134 155">
    <path stroke="currentColor" opacity=".55" stroke-width="1.5" d="M22 22V134M52 22V134M82 22V134M112 22V134M22 50H112M22 78H112M22 106H112M22 134H112"/>
    <path stroke="currentColor" stroke-width="5" d="M21 22H113"/>
    ${[...frets].map((f,s)=>{
      const x=22+s*30,y=8+28*(+f);
      return `<text x="${x}" y="151" fill="currentColor">${strings[s]}</text>`+(f==='0'?`<circle cx="${x}" cy="9" r="5" stroke="currentColor" stroke-width="2" fill="none"/>`:
        `<circle cx="${x}" cy="${y}" r="12" fill="#91e4c9"/><text x="${x}" y="${y+5}" fill="#142634">${fingers[s]}</text>`)
    }).join('')}</svg>`
 }
 let tab='practice',key='C',selected=[0,0],target=0,running=false,started=0,extra=0,finish=false,feedback='',continuous=false;
 const modes=[['practice','Practicar'],['tune','Afinar'],['chords','Acordes'],['neck','Mástil'],['stats','Mi avance']];
 const modeButton=([id,label])=>`<button data-uk="mode:${id}" aria-pressed="${id===tab}">${label}</button>`;
 function draw(){
   const u=data();
   $('#app').innerHTML=`<section class="uk-root">
     <div class="uk-head"><div class="uk-modes">${modes.map(modeButton).join('')}<button data-a="tab:folclore">Folclore</button></div>
     <label>4ª cuerda <select id="uk-low" aria-label="Afinación de la cuarta cuerda"><option value="0">Sol alto · G4</option><option value="1" ${u.low?'selected':''}>Sol grave · G3</option></select></label></div>
     <div class="uk-body">${({practice,tune,chords,neck,stats})[tab]()}</div>
     <div id="uk-warning" role="alert">${avisoGuardar?'Sin espacio para guardar. Exporta tu progreso antes de salir.':''}</div></section>`;
   if(tab==='practice'){
     paint();
     el('map').open=!!u.map;
     el('map').ontoggle=e=>{if(!e.target.isConnected)return;u.map=e.target.open;live();checkpoint()}
   }
   if(tab==='neck')selectCell();
   el('low').onchange=e=>{halt();u.low=e.target.value==='1';feedback='';finish=false;save();draw()}
 }
 function practice(){
   const l=cur(),r=record(),i=course.indexOf(l);
   return `<div class="uk-hero"><div><span class="pu-kicker">Ukelele · Paso ${i+1} de ${course.length}</span><h2>${l.title}</h2><p>${l.tip}</p></div>${art}</div>
   <div class="uk-layout">
   <article class="uk-panel uk-player">
    <div class="uk-transport"><button id="uk-play" class="pu-primary" data-uk="play">${r.pos?'Continuar':'Empezar'}</button>
     <div class="uk-speed"><button aria-label="Bajar velocidad" data-uk="bpm:-5">−</button><strong>${r.bpm} BPM</strong><button aria-label="Subir velocidad" data-uk="bpm:5">+</button></div>
     <button data-uk="reset">Reiniciar</button></div>
    ${sections[l.id]?`<label class="uk-jump">Practicar desde <select id="uk-jump">${sections[l.id].map(([bar,name])=>`<option value="${(bar-1)*4}">${name} · compás ${bar}</option>`).join('')}</select></label>`:''}
    <div id="uk-status" role="status"></div>
    <div id="uk-score"></div>
    <div class="uk-now"><div id="uk-diagram"></div><div><div class="pu-kicker" id="uk-bar"></div><h3 id="uk-current"></h3><p id="uk-action"></p><p id="uk-next"></p></div></div>
    <div class="pu-rowhead"><b>Tablatura</b><div class="uk-controls">
      <button data-uk="move:-1" aria-label="Pulso anterior">←</button><button data-uk="listen">Escuchar paso</button><button data-uk="move:1" aria-label="Pulso siguiente">→</button></div></div>
    <div id="uk-tab"></div>
    <p class="cap">Arriba va la 1ª cuerda (La). El 0 se toca al aire. Los números de la TAB son trastes. Pulsa una columna para escucharla.</p>
    <details id="uk-map"><summary>Notas por cuerda y traste</summary><div id="uk-live"></div></details>
    <div class="uk-end"><label><input id="uk-guide" type="checkbox" ${data().guide?'checked':''}> Sonido guía</label><button data-uk="mode:tune">Afinar antes de tocar</button></div>
   </article>
   <aside class="uk-panel uk-path"><div class="pu-rowhead"><h3>Tu ruta</h3><b>${passed()}/${course.length}</b></div>
     ${course.map((v,j)=>`<button data-uk="lesson:${j}" aria-pressed="${i===j}"><i>${record(v).clean?'✓':j+1}</i><span>${v.title}<small>${v.subtitle}</small></span></button>`).join('')}
     <button data-uk="mode:stats">Ver mi avance →</button></aside></div>`
 }
 function paint(){
   if(!el('tab'))return;
   const l=cur(),r=record(),i=r.pos,x=l.steps[i],b=tuning(),k=x.k;
   if(el('jump'))el('jump').value=(sections[l.id].filter(([n])=>(n-1)*4<=i).at(-1)[0]-1)*4;
   el('bar').textContent=`Compás ${1+Math.floor(i/4)}/${l.steps.length/4} · Pulso ${1+i%4}/4`;
   el('diagram').innerHTML=k?diagram(k):`<div class="uk-string">${4-x.points[0][0]}ª</div>`;
   el('current').textContent=k?k+' · '+shapes[k][0]:pitch(b[x.points[0][0]]);
   const [s,f]=x.points[0];
   el('action').textContent=x.hits?x.hits+' · '+({'↓↑':'Baja y sube','X↑':'Apaga y sube','·↑':'Pasa sin tocar y sube'})[x.hits]:x.points.length===1?`Pulsa la ${4-s}ª cuerda · ${f?'traste '+f:'al aire'}`:(x.up?'↑ Rasguea hacia arriba':'↓ Rasguea hacia abajo');
   if(x.hits){
     const line=document.createElement('div');
     line.className='uk-hits';
     line.innerHTML=l.steps.slice(i-i%4,i-i%4+4).flatMap(a=>[...a.hits]).map((h,k)=>'<span class="'+(k===i%4*2?'on':'')+'">'+h+'</span>').join('');
     el('action').appendChild(line);
   }
   const next=l.steps.slice(i+1).find(a=>a.k!==k);
   el('next').textContent=next?'Siguiente acorde · '+next.k:k?'Círculo = al aire · Números = dedos':'De 4ª a 1ª · Sol, Do, Mi, La';
   const start=Math.floor(i/8)*8;
   el('tab').innerHTML=`<div class="uk-lines"><span></span>${strings.slice().reverse().map(s=>`<b>${s}</b>`).join('')}</div>`+
    l.steps.slice(start,start+8).map((a,n)=>`<button data-uk="seek:${start+n}" aria-label="Pulso ${start+n+1} ${a.k}" aria-current="${start+n===i}"><span>${n%4===0&&a.k?a.k:(n%4+1)}</span>${[3,2,1,0].map(s=>`<b>${a.points.find(p=>p[0]===s)?.[1]??'–'}</b>`).join('')}</button>`).join('');
   live()
 }
 function live(){
   if(!el('map')?.open)return;
   const x=cur().steps[record().pos];
   Diapason.follow(el('live'),x.points,{max:15,b:tuning(),lang:st.study?.lang===1?1:0,shape:x.k?chord(x.k):[]})
 }
 function chords(){
   const [name,frets,fingers]=shapes[key];
   return `<article class="uk-panel"><div class="pu-kicker">Biblioteca de ukelele</div><h3>Forma el acorde</h3>
    <div class="uk-bank">${Object.keys(shapes).map(k=>`<button data-uk="key:${k}" aria-pressed="${key===k}">${k}</button>`).join('')}</div>
    <div class="uk-now">${diagram(key)}<div><h3>${key} · ${name}</h3><p>${[...frets].join(' · ')} desde la cuarta cuerda</p>
    <button class="pu-primary" data-uk="strum">Escuchar acorde</button></div></div>
    <div class="uk-tuning">${chord(key).map(([s,f])=>`<button data-uk="pick:${s}"><small>${4-s}ª · ${strings[s]}</small><strong>${pitch(tuning()[s]+f)}</strong>${f?'T'+f+' · D'+fingers[s]:'Al aire'}</button>`).join('')}</div>
    <p class="sub">T indica el traste y D el dedo. 1 es el índice, 2 el medio, 3 el anular y 4 el meñique. El círculo indica cuerda al aire. Toca cada cuerda para comprobar su sonido.</p></article>`
 }
 function neck(){
   return `<article class="uk-panel"><div class="pu-kicker">4 cuerdas / 15 trastes</div><h3>Explora el mástil</h3>
   <p class="sub">Pulsa una nota para escucharla y ubicarla en las demás cuerdas. El 0 es la cuerda al aire.</p>
   ${Diapason.grid({b:tuning(),lang:st.study?.lang===1?1:0,max:15})}<h3 id="uk-pitch"></h3><button data-uk="note">Volver a escuchar</button></article>`
 }
 function selectCell(){
   const [s,f]=selected,m=tuning()[s]+f;
   document.querySelectorAll('.uk-root [data-cell]').forEach(c=>{
     c.classList.toggle('pu-sound',c.dataset.cell===selected.join('-'));
     c.classList.toggle('pu-shape',+c.dataset.pc===m%12&&c.dataset.cell!==selected.join('-'))
   });
   el('pitch').textContent=`${pitch(m)} · ${4-s}ª cuerda · ${f?'traste '+f:'al aire'} · ${midiHz(m).toFixed(1)} Hz`
 }
 function stats(){
   const sum=k=>course.reduce((a,l)=>a+record(l)[k],0);
   return `<article class="uk-panel"><div class="pu-kicker">Solo ukelele</div><h3>Tu avance</h3>
   <div class="pu-stats">${[[passed()+'/'+course.length,'Pasos'],[sum('tries'),'Intentos'],[sum('clean'),'Sin parar'],[fmt(total()),'Tiempo']].map(([v,n])=>`<span><b>${v}</b>${n}</span>`).join('')}</div>
   <p class="sub">La app mide el tiempo de reproducción. Al terminar una pasada, tú indicas si tocaste sin parar. Tu marca es el tempo más alto que completaste así.</p>
   ${course.map((l,i)=>{const r=record(l);return `<button class="uk-result" data-uk="lesson:${i}"><span>${l.title}<small>${r.clean} de ${r.tries} sin parar · ${fmt(r.seconds)}</small></span><b>${r.best?r.best+' BPM':'Practicar'} →</b></button>`}).join('')}
   <button class="pu-primary" data-a="exp">Exportar progreso de ambos instrumentos</button></article>`
 }
 let mic=null,request=0,pending=false;
 function tune(){
   return `<article class="uk-panel"><div class="pu-kicker">Sol · Do · Mi · La</div><h3>Afina cuerda a cuerda</h3>
    <p class="sub">${data().low?'La cuarta usa una cuerda especial de Sol grave.':'Con Sol alto, la 4ª cuerda suena más aguda que la 3ª. Es normal.'} Elige la afinación que corresponde a tus cuerdas.</p>
    <div class="uk-tuning">${tuning().map((m,i)=>`<button data-uk="target:${i}" aria-pressed="${target===i}"><small>${4-i}ª · ${strings[i]}</small><strong>${pitch(m)}</strong>${midiHz(m).toFixed(1)} Hz</button>`).join('')}</div>
    <div class="uk-controls"><button data-uk="ref">Escuchar referencia</button><button id="uk-mic" class="pu-primary" data-uk="mic">Activar micrófono</button></div>
    <div id="uk-read" role="status">Pulsa la cuerda seleccionada al aire y deja que suene sola.</div>
    <meter id="uk-meter" min="-50" max="50" value="0" aria-label="Desviación en cents" hidden></meter>
    <p class="cap">El micrófono funciona solo mientras afinas. El sonido se analiza en este navegador y no se graba.</p></article>`
 }
 function endMic(){
   request++;pending=false;
   if(mic){clearInterval(mic.iv);mic.src.disconnect();mic.stream.getTracks().forEach(t=>t.stop());mic=null}
   if(el('mic')){el('mic').textContent='Activar micrófono';el('read').textContent='Micrófono apagado';el('meter').hidden=true}
 }
 async function listenMic(){
   if(mic||pending){endMic();return}
   const token=++request;let stream;
   try{
     pending=true;stopSounds();Met.ensure();el('mic').textContent='Cancelar';
     stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
     if(token!==request||document.hidden||view!=='ukelele'||tab!=='tune'){stream.getTracks().forEach(t=>t.stop());return}
     const src=Met.ctx.createMediaStreamSource(stream),an=Met.ctx.createAnalyser(),buf=new Float32Array(4096);
     an.fftSize=buf.length;src.connect(an);
     el('mic').textContent='Apagar micrófono';pending=false;
     mic={src,stream,iv:setInterval(()=>{
       an.getFloatTimeDomainData(buf);
       const f=detectPitch(buf,Met.ctx.sampleRate),diff=Math.round(1200*Math.log2(f/midiHz(tuning()[target])));
       const valid=Number.isFinite(diff);
       el('meter').hidden=!valid;
       if(valid)el('meter').value=diff;
       el('read').textContent=!valid?'Toca la '+(4-target)+'ª cuerda al aire':Math.abs(diff)>150?'Lejos de la referencia. Comprueba la cuerda y la octava.':(Math.abs(diff)<=5?'Afinada':diff<0?'Sube un poco':'Baja un poco')+' · '+diff+' cents'
     },140)}
   }catch{
     stream?.getTracks().forEach(t=>t.stop());
     if(token===request){endMic();el('read').textContent='No se pudo usar el micrófono. Revisa el permiso o escucha la referencia.'}
   }
 }
 function checkpoint(){
   if(started){
     const now=performance.now(),elapsed=extra+(now-started)/1000;
     record().seconds+=Math.floor(elapsed);extra=elapsed%1;started=now
   }
   if(!save()&&el('warning'))el('warning').textContent='No pudimos guardar los cambios. Exporta una copia desde Mi avance.'
 }
 function halt(){
   if(running){Met.stop();running=false;checkpoint();started=0}
   endMic();stopSounds();
   if(el('play'))el('play').textContent=record().pos?'Continuar':'Empezar'
 }
 function score(){
   if(!el('score'))return;
   el('status').textContent=feedback;
   el('score').innerHTML=finish?`<div class="uk-question"><b>¿Cómo salió la pasada?</b>
    ${continuous?'<button data-uk="rate:clean">Sin parar</button>':'<small>Para marcar «Sin parar», toca desde el principio sin pausar.</small>'}
    <button data-uk="rate:miss">Me costó</button><button data-uk="rate:stop">Me detuve</button></div>`:''
 }
 function play(){
   if(running){halt();feedback='En pausa';score();return}
   const r=record(),l=cur(),begin=r.pos,end=l.steps.length-begin+4,bpm=r.bpm;
   const sub=l.steps[0].hits?2:1;
   continuous=begin===0;finish=false;running=true;feedback='Prepárate · 4 pulsos';score();
   el('play').textContent='Pausa';
   const tick=slot=>{
     if(!running)return;
     const i=Math.floor(slot/sub);
     if(slot%sub){
       if(i>=4)el('action').querySelectorAll('.uk-hits span').forEach((h,k)=>h.classList.toggle('on',k===r.pos%4*2+1));
       return
     }
     if(i<4){el('status').textContent='Prepárate · '+(4-i);return}
     if(i===end){
       halt();r.pos=0;finish=true;feedback='Fin de la guía';checkpoint();score();paint();return
     }
     if(i===4){started=performance.now();el('status').textContent='Sigue el pulso'}
     r.pos=begin+i-4;paint();if(i%4===0)checkpoint()
   };
   const audio=(slot,i,t)=>{
     if(i===undefined)i=Math.floor(slot/sub);
     if(i>=end)return;
     const j=begin+i-4;
     if(slot%sub===0)Met.click(t,(i<4?i:j)%4===0,false);
     if(i>=4&&data().guide)hit(l.steps[j],slot%sub,t)
   };
   const player=document.querySelector('.uk-player');
   if(player&&el('tab').getBoundingClientRect().bottom>innerHeight-80)player.scrollIntoView({block:'start'});
   try{Met.start(bpm,sub,4,tick,audio)}
   catch{halt();el('status').textContent='No se pudo iniciar el audio. Puedes seguir la tablatura con las flechas.'}
 }
 function rate(outcome){
   if(!finish||!['clean','miss','stop'].includes(outcome)||outcome==='clean'&&!continuous)return;
   finish=false;
   const l=cur(),r=record(),b=r.bpm,clean=outcome==='clean';
   r.tries++;if(clean){r.clean++;r.best=Math.max(b,r.best)}
   if(clean&&r.result==='clean'&&r.lastTempo===b)r.bpm=Math.min(160,b+5);
   if(!clean)r.bpm=Math.max(35,b-5);
   r.result=outcome;r.lastTempo=b;checkpoint();draw();
   const next=course.indexOf(l)+1;
   el('status').textContent=(clean?'¡Pasada completa! ':'Repite con calma. ')+'Próximo intento · '+r.bpm+' BPM';
   if(clean&&next<course.length)el('score').innerHTML=`<button data-uk="lesson:${next}">Siguiente · ${course[next].title} →</button>`
 }
 function resetPosition(pos){
   halt();finish=false;feedback='';record().pos=pos;checkpoint();paint();score();el('play').textContent=pos?'Continuar':'Empezar'
 }
 document.addEventListener('click',e=>{
   if(view!=='ukelele'||!e.target.closest('.uk-root'))return;
   const button=e.target.closest('[data-uk],[data-cell]');if(!button)return;
   if(button.dataset.cell&&tab==='neck'){
     selected=button.dataset.cell.split('-').map(Number);selectCell();preview([selected]);return
   }
   if(!button.dataset.uk)return;
   const [action,arg]=button.dataset.uk.split(':'),n=+arg,r=record(),l=cur();
   switch(action){
     case 'play':play();return;
     case 'rate':rate(arg);return;
     case 'mic':listenMic();return;
     case 'target':target=n;document.querySelectorAll('.uk-tuning button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===target)));if(!mic&&!pending)preview([[n,0]]);return;
     case 'ref':endMic();preview([[target,0]]);el('read').textContent='Referencia · '+pitch(tuning()[target]);return;
     case 'strum':preview(chord(key));return;
     case 'pick':preview([chord(key)[n]]);return;
     case 'note':preview([selected]);return;
     case 'reset':resetPosition(0);return;
     case 'seek':case 'move':case 'listen':{
       const i=action==='seek'?n:action==='move'?(r.pos+n+l.steps.length)%l.steps.length:r.pos;
       resetPosition(i);
       const x=l.steps[i];
       if(x.hits){
         Met.ensure();
         const start=Met.ctx.currentTime+.025;
         hit(x,0,start);hit(x,1,start+30/r.bpm)
       }else preview(x.points,x.up);
       return
     }
   }
   halt();finish=false;feedback='';
   if(action==='mode')tab=arg;
   if(action==='lesson'){data().id=course[n].id;extra=0;tab='practice'}
   if(action==='key')key=arg;
   if(action==='bpm')r.bpm=Math.max(35,Math.min(160,r.bpm+n));
   checkpoint();draw();
   if(action==='lesson'||action==='mode')window.scrollTo(0,0)
 });
 document.addEventListener('change',e=>{if(view==='ukelele'&&e.target.id==='uk-jump')resetPosition(Number(e.target.value))});
 document.addEventListener('change',e=>{if(view==='ukelele'&&e.target.id==='uk-guide'){data().guide=e.target.checked;checkpoint()}});
 function hide(){if(view==='ukelele'){halt();if(el('status'))el('status').textContent=''}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 addEventListener('pagehide',hide);
 function leave(){
   if(!document.querySelector('.uk-root'))return;
   halt();finish=false;feedback='';extra=0;tab='practice'
 }
 return {course,shapes,normalize,draw,link,leave,icon}
})();
