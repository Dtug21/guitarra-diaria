/* Taller de acompañamiento. Cada casilla dura una subdivisión del clic.
   Son estudios de coordinación, no transcripciones de un repertorio. */
const Folclore=(()=>{
 const lessons=[
  ['vals','Vals criollo','Perú','3/4','p-d-d-',[0],65,
   'Un apoyo y dos respuestas','Cuenta «uno, dos, tres». Pulsa con el pulgar en uno y roza las tres primeras cuerdas en dos y tres. Deja respirar el espacio entre golpes.'],
  ['huayno','Huayno','Andes centrales','2/4','p-dup-du',[0,4],55,
   'Largo, corto, corto','Divide cada pulso en cuatro. El pulgar ocupa las dos primeras casillas. Completa el pulso con una bajada y una subida cortas.'],
  ['cueca','Cueca chilena','Chile','6/8','d-ud-u',[0,3],55,
   'Dos apoyos de tres','Lleva el pie en 1 y 4. Después de cada bajada, espera una corchea y vuelve hacia arriba justo antes del siguiente apoyo.'],
  ['chacarera','Chacarera','Argentina','6/8','duxudu',[2,4],50,
   'Tres contra dos','Marca 1 y 4 con el pie. La mano baja en 1, 3 y 5. Apaga en 3 y dale peso a la bajada del 5. Primero hazlo sobre las cuerdas tapadas.'],
  ['zamba','Zamba argentina','Argentina','6/8','p-du-d',[0,2,5],45,
   'Lleva el bajo con calma','Pulsa en 1, baja en 3 y vuelve en 4. Deja aire en 5. En 6 roza hacia abajo y prepara el pulgar para el nuevo compás.'],
  ['cumbia','Cumbia','Colombia','2/4','-u-u',[1,3],70,
   'El espacio del contratiempo','Baja sin tocar en cada clic. Roza las cuerdas hacia arriba justo entre los clics y corta el sonido enseguida.'],
  ['joropo','Joropo llanero','Venezuela y Colombia','3/4','duxudX',[2,5],55,
   'Dos cortes en seis movimientos','Adaptación del gesto del cuatro. Alterna abajo y arriba. Frena la bajada en 3 y la subida en 6. Ensaya lento con toda la mano relajada.'],
  ['carnaval','Carnavalito','Andes del sur','2/4','d-dudu-u',[0,4],55,
   'Sostén la rueda','Mantén ocho movimientos alternados. Pasa de largo en la segunda y la séptima casilla. La última subida enlaza con el siguiente compás.'],
  ['avals','Vals en arpegio','3/4 · Pulgar y retorno','3/4','pimami',[0,2,4],60,
   'Sube y vuelve','Pulsa una cuerda por casilla. Al llegar a la primera, vuelve por la segunda y la tercera. Deja que las notas se superpongan.'],
  ['aseis','Arpegio en 6/8','Dos grupos de tres','6/8','pimapm',[0,3],50,
   'La melodía en la primera cuerda','Canta «uno dos tres, cuatro cinco seis». Haz que el anular destaque en 4 sin tensar los otros dedos.'],
  ['ados','Arpegio andino','2/4 · Pulgar al pulso','2/4','pimapiam',[0,4],45,
   'El pulgar vuelve al pulso','Vuelve a la cuerda de apoyo en cada clic. En la segunda mitad cambia el orden de medio y anular. Empieza con la mano quieta.']
 ].map(([id,name,place,meter,pattern,acc,bpm,title,tip])=>({
   id,name,place,meter,pattern,acc,bpm,title,tip,arp:pattern.includes('i'),
   beats:meter==='3/4'?3:2,sub:pattern.length/(meter==='3/4'?3:2)
 }));
 const moves={
  d:['↓','Baja','Roza las cuerdas desde arriba hacia el suelo.'],
  u:['↑','Sube','Vuelve hacia tu cara rozando las primeras cuerdas.'],
  x:['↓×','Corta','Baja y frena el sonido con el borde de la mano, sin golpear la tapa.'],
  X:['↑×','Corta','Sube y apoya los dedos suavemente para apagar las cuerdas.'],
  '-':['·','Pasa','Deja pasar esta subdivisión sin atacar las cuerdas.'],
  p:['p','Pulgar','Pulsa la cuerda de apoyo con el pulgar.'],
  i:['i','Índice','Toca la tercera cuerda con el índice.'],
  m:['m','Medio','Toca la segunda cuerda con el medio.'],
  a:['a','Anular','Toca la primera cuerda con el anular.']
 };
 let root,lesson,settings,running=false,elapsed=0,complete=false,slowest,guitar,bus;
 const el=s=>root.querySelector(s);
 const uke=()=>settings.uke;
 const key=()=>[lesson.id,uke()?'u':'g',settings.change?'dos':'uno'].join('_');
 function normalize(state){
   const v=state.folk||{},best={};
   for(const [k,n] of Object.entries(v.best||{})){
     if(/^[a-z]+_[ug]_(uno|dos)$/.test(k)&&Number.isInteger(n)&&n>=35&&n<=140)best[k]=n
   }
   const l=lessons.find(l=>l.id===v.id)||lessons[0];
   state.folk={id:l.id,uke:v.uke===true,change:v.change===true,click:v.click!==false,
     bpm:Number.isInteger(v.bpm)&&v.bpm>=35&&v.bpm<=140?v.bpm:l.bpm,best}
 }
 const chord=bar=>settings.change&&bar%2===1?'C':'Am';
 const shape=k=>uke()?[...Uke.shapes[k][1]].map(Number):CH[k].f;
 const digits=k=>shape(k).map(f=>f===-1?'×':f).join(' ');
 const stringNo=c=>({p:uke()?4:5,i:3,m:2,a:1})[c];
 // La precarga y el intérprete comparten cuerda, traste e intensidad.
 function stroke(c,k,strong){
   if(c==='-')return [];
   const uk=uke(),open=uk?[st.uke.low?55:67,60,64,69]:OPENM;
   const single=stringNo(c),mute=c==='x'||c==='X',up=c==='u'||c==='X';
   const treble=lesson.id==='vals'||(!uk&&c==='u');
   const strings=shape(k).map((f,i)=>[open[i]+f,open.length-i,f])
     .filter(([,s,f])=>f>=0&&(single?s===single:!treble||s<=3));
   if(up)strings.reverse();
   const dur=mute?.06:lesson.id==='cumbia'?.13:uk?.65:single?2.1:1.4;
   // La vuelta roza las agudas. El apagado frena también las cuerdas graves.
   const speed=uk?.012:mute?.006:up?.011:strong?.014:.018;
   const level=single?(strong?.56:.39):mute?.22:strong?.36:up?.18:.28;
   return strings.map(([m,s],i)=>({
     freq:midiHz(m),cuerda:s,dur,apagada:mute,corta:dur<.2,modelada:uk,
     vel:uk?(strong?.58:.32)/Math.sqrt(strings.length):level,
     offset:i*speed
   }))
 }
 function samples(){
   return (settings.change?['Am','C']:['Am']).flatMap(k=>
     [...lesson.pattern].flatMap((c,j)=>stroke(c,k,lesson.acc.includes(j))))
 }
 function instrument(){
   if(bus!==Met.out()){bus=Met.out();guitar=Guitarra.crear(Met.ctx,bus)}
   return guitar
 }
 function sound(c,k,t,strong){
   const notes=stroke(c,k,strong);
   for(const note of notes){
     const jitter=note.offset&&!uke()?Math.random()*.002:0;
     instrument().tocar({...note,t:t+note.offset+jitter,sinEspera:running})
   }
 }
 function highlight(index){
   el('.fl-grid').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('active',j===index))
 }
 function showBar(bar){
   const name=chord(bar);
   el('.fl-now').textContent=name+' · '+(name==='Am'?'La menor':'Do');
   el('.fl-next').textContent=settings.change?'Después · '+chord(bar+1):'Un acorde';
   el('.fl-frets').textContent=digits(name)
 }
 function stop(){
   if(!root)return;
   if(running){
     Met.stop();
     addTime(Math.floor(elapsed));
     save()
   }
   stopSounds();
   running=false;elapsed=0;guitar=bus=null;
   root.classList.remove('playing');
   el('.fl-go').textContent='Empezar';
   el('.fl-state').textContent='Listo para la entrada';
   highlight(-1);showBar(0)
 }
 function leave(){
   if(!root)return;
   stop();root=null
 }
 function play(){
   if(running){stop();return}
   const {pattern,acc,sub,beats}=lesson;
   const len=pattern.length,mode=el('.fl-mode').value;
   const limit=mode==='reto'?8:Infinity;
   complete=false;slowest=settings.bpm;el('.fl-rating').hidden=true;
   function audio(i,beat,t){
     const pos=i%len,bar=Math.floor(i/len)-1;
     if(bar>=limit)return;
     if(pos%sub===0&&(bar<0||settings.click||mode==='pulso'||mode==='reto'&&bar>=4))Met.click(t,pos===0,false);
     if(bar>=0&&mode!=='pulso'&&(mode!=='reto'||bar<4))sound(pattern[pos],chord(bar),t,acc.includes(pos))
   }
   function paint(i){
     const j=i%len,bar=Math.floor(i/len)-1;
     if(i>len)elapsed+=60/Met.bpm/sub;
     if(bar===limit){
       stop();complete=true;el('.fl-rating').hidden=false;
       el('.fl-state').textContent='8 compases · ¿Seguiste sin parar?';return
     }
     if(!j){
       showBar(Math.max(0,bar));
       el('.fl-state').textContent=bar<0?'Entrada · escucha el clic':
         'Compás '+(bar+1)+(mode==='reto'?' de 8':'')+' · '+(mode==='pulso'||mode==='reto'&&bar>=4?'Solo clic':'Con guía')
     }
     highlight(j)
   }
   running=true;
   root.classList.add('playing');el('.fl-go').textContent='Detener';
   const stage=el('.fl-stage');
   const area=stage.getBoundingClientRect();
   if(area.top<0||area.bottom>innerHeight-65)stage.scrollIntoView({block:'center'});
   try{
     Met.start(settings.bpm,sub,beats,paint,audio);
     // El compás de entrada da tiempo para decodificar antes del primer ataque.
     if(!uke()&&mode!=='pulso')instrument().listo(samples()).catch(()=>{})
   }
   catch{stop();el('.fl-state').textContent='No se pudo iniciar el audio.'}
 }
 function choose(l){
   stop();lesson=l;settings.id=l.id;settings.bpm=l.bpm;save();draw()
 }
 function tempo(n){
   settings.bpm=Math.min(140,Math.max(35,n));
   if(running){Met.bpm=settings.bpm;slowest=Math.min(slowest,settings.bpm)}
   el('.fl-bpm').textContent=settings.bpm+' BPM';
   save()
 }
 function draw(){
   const l=lesson;
   const counts=l.sub===3?'1 2 3 4 5 6':l.sub===4?'1 e y a 2 e y a':'1 y 2 y 3 y';
   const best=settings.best[key()];
   complete=false;
   root.innerHTML=`
    <div class="fl-choice">
     <div class="fl-tabs">${['Rasgueos','Arpegios'].map((n,i)=>`<button data-kind="${i}" aria-pressed="${+l.arp===i}">${n}</button>`).join('')}</div>
     <select class="fl-instrument" aria-label="Instrumento"><option>Guitarra</option><option ${uke()?'selected':''}>Ukelele</option></select>
    </div>
    <div class="fl-stage">
     <div class="fl-title"><div><small>${l.arp?'Arpegios':'Folclore latinoamericano'}</small>
     <select class="fl-lesson" aria-label="Elegir patrón">${lessons.filter(o=>o.arp===l.arp).map(o=>`<option value="${o.id}" ${o===l?'selected':''}>${o.name}</option>`).join('')}</select></div>
     <strong>${l.meter}</strong></div>
     <div class="fl-meta">${l.place} · ${l.beats} pulsos · ${l.sub} casillas por clic</div>
     <div class="fl-chord"><b class="fl-now"></b><code class="fl-frets"></code><span class="fl-next"></span></div>
     <div class="fl-grid" style="--steps:${l.pattern.length}">${[...l.pattern].map((c,j)=>{
       const [sign,name]=moves[c],s=stringNo(c);
       return `<button class="${l.acc.includes(j)?'accent':''} ${j%l.sub===0?'pulse':''}" aria-label="Paso ${j+1}, ${name}${s?', cuerda '+s:''}${l.acc.includes(j)?', acento':''}">
         <small>${counts.split(' ')[j]}</small><b>${sign}</b><span>${s?s+'ª':name}</span></button>`
     }).join('')}</div>
     <div class="fl-key"><span>● Pulso</span><span>Raya naranja · acento</span></div>
     <div class="fl-state" role="status">Listo para la entrada</div>
     <div class="fl-transport">
      <button class="fl-go">Empezar</button>
      <button class="fl-less" aria-label="Bajar 5 BPM">−</button><strong class="fl-bpm">${settings.bpm} BPM</strong><button class="fl-more" aria-label="Subir 5 BPM">+</button>
     </div>
     <div class="fl-rating" hidden><button>Seguí sin parar</button><button>Repetir más lento</button></div>
     <div class="fl-settings">
      <select class="fl-mode" aria-label="Modo de práctica"><option value="guia">Guía en bucle</option><option value="pulso">Solo metrónomo</option><option value="reto">Reto · 8 compases</option></select>
      <select class="fl-change" aria-label="Acordes"><option>Solo Am</option><option ${settings.change?'selected':''}>Am y C</option></select>
      <label><input type="checkbox" ${settings.click?'checked':''}> Clic</label>
     </div>
    </div>
    <aside class="fl-guide">
     <small>Cómo tocarlo</small><h3>${l.title}</h3><p>${l.tip}</p>
     <p class="fl-detail">${l.arp?'p · pulgar, i · índice, m · medio, a · anular. El número indica la cuerda.':'Toca una casilla para escuchar el movimiento y ver cómo se hace.'}</p>
     <details><summary>Postura y acordes</summary>
      <p>Relaja el hombro y mueve la muñeca sin forzarla. ${uke()?'Apoya el pulgar en la 4ª cuerda. Con sol alto, el pulgar marca el ritmo aunque no sea la nota más grave.':'Para Am y C, usa la 5ª cuerda con el pulgar. Evita la 6ª.'}</p>
      <p>Trastes de la ${uke()?4:6}ª a la 1ª cuerda. 0 al aire, × sin tocar.</p>
      <p>Am · <code>${digits('Am')}</code> &nbsp; C · <code>${digits('C')}</code></p>
     </details>
     <details open><summary>Reto sin parar</summary><p>Tras un compás de entrada, toca cuatro con guía y cuatro solo con clic. Si fallas, retoma el pulso en el siguiente golpe.</p>
     <p>${best?'Mejor vuelta sin parar · '+best+' BPM':'Aún sin vuelta marcada a este nivel.'}</p></details>
     <p class="fl-note">Ejercicios introductorios inspirados en estilos regionales. Cada tradición tiene variantes.</p>
    </aside>`;
   showBar(0);
   if(!uke())Guitarra.preparar(samples());
   root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
     if(+l.arp!==+b.dataset.kind)choose(lessons.find(o=>+o.arp===+b.dataset.kind))
   });
   el('.fl-lesson').onchange=e=>choose(lessons.find(o=>o.id===e.target.value));
   el('.fl-instrument').onchange=e=>{stop();settings.uke=!!e.target.selectedIndex;save();draw()};
   el('.fl-change').onchange=e=>{const mode=el('.fl-mode').value;stop();settings.change=!!e.target.selectedIndex;save();draw();el('.fl-mode').value=mode};
   el('.fl-mode').onchange=()=>{stop();complete=false;el('.fl-rating').hidden=true;el('.fl-settings input').disabled=el('.fl-mode').value==='pulso'};
   el('.fl-settings input').onchange=e=>{settings.click=e.target.checked;save()};
   el('.fl-go').onclick=play;
   el('.fl-less').onclick=()=>tempo(settings.bpm-5);
   el('.fl-more').onclick=()=>tempo(settings.bpm+5);
   el('.fl-rating button').onclick=()=>{
     if(!complete)return;
     settings.best[key()]=Math.max(best||0,slowest);save();draw();
     el('.fl-mode').value='reto';el('.fl-state').textContent='Vuelta guardada · '+slowest+' BPM'
   };
   el('.fl-rating button:last-child').onclick=()=>{tempo(settings.bpm-5);play()};
   el('.fl-grid').querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{
     const c=l.pattern[j],s=stringNo(c);
     el('.fl-detail').textContent=moves[c][2]+(s?' Cuerda '+s+'ª.':'')+(l.acc.includes(j)?' Dale un poco más de peso.':'');
     if(running)return;
     highlight(j);stopSounds();
     if(c!=='-'){Met.ensure();sound(c,'Am',Met.ctx.currentTime+.04,l.acc.includes(j))}
   })
 }
 function mount(){
   settings=st.folk;
   lesson=lessons.find(l=>l.id===settings.id);
   $('#app').innerHTML='<section class="folk"></section>';
   root=$('.folk');draw();
   const panel=root;
   requestAnimationFrame(()=>{
     if(root===panel&&innerHeight<=740&&el('.fl-transport').getBoundingClientRect().bottom>innerHeight-64){
       el('.fl-stage').scrollIntoView({block:'center'})
     }
   })
 }
 function hide(){if(root&&running)stop()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
 addEventListener('pagehide',hide);
 return {mount,leave,normalize,lessons}
})();
