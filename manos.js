/* Cuidado de la mano: ejercicios suaves, con y sin guitarra, para la base del pulgar y la muñeca.
   Movimientos y dosis tomados de las hojas para pacientes que se citan en FUENTES.
   No guarda cómo está la mano: se pregunta cada vez. */
const Manos=(()=>{
 const FUENTES=[
  ['Royal Devon · base del pulgar','https://www.royaldevon.nhs.uk/media/kpnfu2mc/exercises-for-base-of-thumb-arthritis-rd-25-847-001.pdf'],
  ['Torbay and South Devon · pulgar','https://www.torbayandsouthdevon.nhs.uk/uploads/25908.pdf'],
  ['Cambridge · muñeca','https://www.cuh.nhs.uk/patient-information/hand-therapy-active-wrist-exercises/']
 ];
 const cejilla=t=>({f:Array(6).fill(t),n:Array(6).fill(1),b:[t,0,5]});
 // pal: palabra de cada fase · seg: segundos de cada fase · suave: también sirve con molestia leve
 const G={
  sin:[
   {id:'calienta',n:'Calienta la mano',para:'Prepara los dedos y el pulgar. Hazlo también antes de tocar.',reps:6,seg:[10,10],pal:['Abre y cierra','Círculos con el pulgar'],suave:1,
    st:['Si puedes, mete las manos en agua tibia un par de minutos antes.','Abre los dedos sin estirar al máximo, espera un segundo y cierra la mano suelta.','Después haz círculos lentos con el pulgar. En la mitad, cambia de sentido.']},
   {id:'muneca',n:'Muñeca adelante y atrás',para:'Recupera movimiento sin cargar la muñeca.',reps:5,seg:[5,5],pal:['Hacia adelante','Hacia atrás'],suave:1,
    st:['Apoya el antebrazo en la mesa, con la mano fuera del borde y los dedos sueltos.','Dobla la muñeca lento hacia abajo y luego hacia arriba.','Llega solo hasta donde sea cómodo. No empujes con la otra mano.']},
   {id:'lados',n:'Muñeca de lado a lado',para:'Suelta el costado del pulgar.',reps:5,seg:[5,5],pal:['Hacia el pulgar','Hacia el meñique'],suave:1,
    st:['Apoya el antebrazo y la palma en la mesa.','Desliza la mano hacia el lado del pulgar y luego hacia el del meñique.','El antebrazo no se mueve y la palma no aprieta la mesa.']},
   {id:'c',n:'La mano en C',para:'Fortalece los músculos que sostienen la base del pulgar.',reps:10,seg:[5,3],pal:['Mantén la C','Suelta'],suave:1,
    st:['Apoya la mano de lado, sobre el meñique, con la muñeca recta.','Forma una C con el pulgar y los dedos, como si tomaras un vaso.','Mantén la forma activando los músculos del pulgar, sin que se doble hacia atrás.']},
   {id:'o',n:'La mano en O',para:'Le enseña al pulgar a apoyarse doblado, sin apretar.',reps:10,seg:[5,3],pal:['Mantén la O','Suelta'],suave:1,
    st:['Con la muñeca recta, junta la yema del pulgar con la del índice.','Busca una O redonda: las dos articulaciones del pulgar quedan un poco dobladas.','Apenas se tocan. No es un ejercicio de fuerza.']},
   {id:'masaje',n:'Suelta entre pulgar e índice',para:'Relaja el músculo que se carga al apretar el mástil.',reps:2,seg:[60,5],pal:['Masajea','Cambia de mano'],suave:1,
    st:['Con la otra mano, toma suave la parte blanda entre el pulgar y el índice.','Busca el punto más tenso. Mantén ahí una presión cómoda o haz círculos pequeños.','No presiones sobre el hueso ni sobre la muñeca.']},
   {id:'elastico',n:'Pulgar con elástico',para:'Un paso más de fuerza. Solo cuando la C y la O te salgan cómodas varios días.',reps:10,seg:[5,3],pal:['Abre y mantén','Vuelve lento'],extra:1,
    st:['Pon un elástico blando alrededor de la mano y el pulgar.','Separa el pulgar de la palma, con sus articulaciones un poco dobladas.','Vuelve lento. Si la muñeca se dobla, usa un elástico más blando.']}
  ],
  con:[
   {id:'postura',n:'Muñeca recta y pulgar suelto',para:'Corrige la posición antes de poner fuerza.',reps:4,seg:[10,5],pal:['Apoya sin apretar','Baja el brazo'],suave:1,
    st:['Siéntate y sube el mástil, con el clavijero cerca de la altura del hombro.','Apoya los dedos en las cuerdas sin pisarlas. La muñeca queda casi recta.','El pulgar toca el mástil con la yema, más o menos detrás del dedo medio, sin empujar.']},
   {id:'minima',n:'Encuentra la presión justa',para:'Muestra cuánta fuerza te sobra.',reps:6,seg:[8,6],pal:['Aprieta de a poco','Suelta todo'],suave:1,dg:'Fmini',
    st:['Arma Fa mini, de 4 cuerdas, sin apretar. Toca: sonará apagado.','Sube la presión de a poco, tocando, hasta que suene limpio. Ahí para.','Suelta la mano por completo antes de repetir.']},
   {id:'sinpulgar',n:'Cejilla sin pulgar',para:'La fuerza pasa del pulgar al brazo.',reps:6,seg:[5,10],pal:['Tira con el brazo','Descansa'],dg:cejilla(7),
    st:['Pon el índice estirado en el traste 7, un poco de costado y pegado al fierro.','Separa el pulgar del mástil. Lleva el codo suave hacia atrás y sujeta la caja con el otro antebrazo.','Toca las cuerdas. No importa si alguna queda apagada: busca sentir el brazo, no la pinza.']},
   {id:'suelta',n:'Aprieta y suelta',para:'Entrena a relajar la mano entre acordes.',reps:8,seg:[2,2],pal:['Toca','Afloja'],dg:cejilla(7),
    st:['Misma cejilla en el traste 7, ahora con el pulgar apenas apoyado.','Toca una vez y afloja al tiro, sin sacar los dedos de las cuerdas.','Lleva eso a tus canciones: afloja en cada cambio de acorde.']},
   {id:'baja',n:'Baja de a un traste',para:'Acerca la cejilla al traste 1 sin cargar la mano de golpe.',reps:4,seg:[20,20],pal:['Traste 7|Traste 6|Traste 5|Traste 4','Descansa'],dg:cejilla(7),
    st:['Haz la cejilla en el traste 7 y toca suave durante la tanda.','Baja un traste en cada vuelta. Más abajo cuesta más, así que no te apures.','Para apenas sientas el pulgar. Otro día sigues hacia el traste 1.']}
  ]
 };
 const ESTADOS=[['nada','Sin dolor','Haz las dos series, una vez al día. Sin guitarra puedes usar las dos manos a la vez.'],
  ['leve','Molestia leve','Hasta 3 de 10. Haz la mitad de las repeticiones y deja la cejilla completa para otro día.'],
  ['duele','Me duele','Hoy descansa: nada de cejilla ni de estos ejercicios. Retoma cuando baje, partiendo sin guitarra.']];
 let root,grupo='sin',sel='calienta',estado='nada',T=null,iv=null,hechos={};
 const $r=s=>root.querySelector(s);
 const lista=()=>G[grupo],ej=()=>lista().find(x=>x.id===sel);
 const reps=x=>estado==='leve'?Math.ceil(x.reps/2):x.reps;
 const dura=x=>reps(x)*(x.seg[0]+x.seg[1]);
 const min=x=>{const s=dura(x);return s<60?s+' s':(Math.round(s/30)/2).toString().replace('.',',')+' min'};
 const permitido=x=>estado==='nada'||estado==='leve'&&!!x.suave;
 const palabra=(x,f,v)=>{const p=x.pal[f].split('|');return p[v%p.length]};
 const sig=()=>{const l=lista(),i=l.findIndex(x=>x.id===sel);return l.slice(i+1).find(x=>permitido(x)&&!x.extra)||null};
 // Dónde va el ejercicio a los `t` segundos: vuelta, fase y lo que falta
 function en(x,t){
  const ciclo=x.seg[0]+x.seg[1],v=Math.floor(t/ciclo),r=t-v*ciclo,f=r<x.seg[0]?0:1;
  return{v,f,falta:f?ciclo-r:x.seg[0]-r,largo:x.seg[f],fin:v>=reps(x)}
 }
 function aviso(fuerte){try{Met.ensure();Met.click(Met.ctx.currentTime+.02,fuerte,false)}catch(e){}}
 const C=2*Math.PI*84;
 function reloj(){
  const x=ej(),e=T?en(x,Math.max(0,T.t)):null,pre=T&&T.t<0;
  $r('.mn-pal').textContent=!T?(!permitido(x)?'Hoy descansa':hechos[sel]?'Listo':'Duración'):pre?'Prepárate':palabra(x,e.f,e.v);
  $r('.mn-num').classList.toggle('quieto',!T);$r('.mn-num').textContent=!T?min(x):pre?Math.ceil(-T.t):Math.ceil(e.falta);
  $r('.mn-vez').textContent=!T?reps(x)+' repeticiones':pre?'':(T.pausa?'En pausa · ':'')+(e.v+1)+' de '+reps(x);
  $r('.mn-aro').style.strokeDashoffset=!T||pre?(hechos[sel]&&!T?0:C):C*(e.f?1-e.falta/e.largo:e.falta/e.largo);
  $r('.mn-reloj').classList.toggle('suelta',!!T&&!pre&&e.f===1);
  const b=$r('.mn-go'),s=sig();
  b.textContent=T?(T.pausa?'Seguir':'Pausar'):hechos[sel]&&s?'Seguir con: '+s.n:hechos[sel]?'Repetir':'Empezar';
  b.disabled=!permitido(x)
 }
 function abonarMano(){if(T&&T.t>0){addTime(Math.round(T.t));save()}}
 function parar(){clearInterval(iv);iv=null;abonarMano();T=null;try{wl&&wl.release()}catch(e){}}
 function tic(){
  if(!T||T.pausa)return;
  const now=Date.now(),antes=T.t;T.t+=Math.min(1,(now-T.marca)/1000);T.marca=now;
  const x=ej(),e=en(x,Math.max(0,T.t));
  if(T.t>=0&&e.fin){T.t=dura(x);parar();hechos[sel]=true;aviso(true);pintar();$r('.mn-go').focus({preventScroll:true});return}
  if(T.t>=0){const a=antes<0?null:en(x,antes);if(!a||a.f!==e.f||a.v!==e.v)aviso(e.f===0)}
  reloj()
 }
 function go(){
  const x=ej();if(!permitido(x))return;
  if(T){T.pausa=!T.pausa;T.marca=Date.now();if(!T.pausa)try{Met.ensure()}catch(e){}return reloj()}
  if(hechos[sel]&&sig()){elegir(sig().id);return}
  delete hechos[sel];try{Met.ensure()}catch(e){}lockScreen();
  T={t:-3,marca:Date.now(),pausa:false};iv=setInterval(tic,100);pintar();$r('.mn-go').focus({preventScroll:true})
 }
 function elegir(id){parar();sel=id;pintar();$r('.mn-go').focus({preventScroll:true})}
 function pintar(){
  const x=ej(),l=lista(),s=ESTADOS.find(e=>e[0]===estado),serie=l.filter(y=>permitido(y)&&!y.extra),ok=permitido(x);
  const todo=serie.length&&serie.every(y=>hechos[y.id]),total=Math.round(serie.reduce((a,y)=>a+dura(y),0)/60);
  root.innerHTML=`<div class="mn-hoy card"><b id="mn-q">¿Cómo está tu mano hoy?</b><div class="seg" role="group" aria-labelledby="mn-q">${ESTADOS.map(e=>`<button data-mn="estado:${e[0]}" class="${e[0]===estado?'on':''}" aria-pressed="${e[0]===estado}">${e[1]}</button>`).join('')}</div><p class="sub" aria-live="polite">${s[2]}</p></div>
  <div class="mn-cols"><section class="card mn-uno"><div class="mn-reloj"><svg viewBox="0 0 184 184" aria-hidden="true"><circle cx="92" cy="92" r="84"/><circle class="mn-aro" cx="92" cy="92" r="84" stroke-dasharray="${C}"/></svg><div><span class="mn-pal" aria-live="polite"></span><b class="mn-num"></b><span class="mn-vez"></span></div></div>
   <div class="mn-info"><h3>${esc(x.n)}</h3><p class="sub">${esc(x.para)}</p><div class="mn-como"><ol class="steps">${x.st.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>${x.dg?`<figure>${dgSVG(typeof x.dg==='string'?CH[x.dg]:x.dg)}<figcaption>${typeof x.dg==='string'?'Fa mini':x.id==='baja'?'Parte en el traste 7':'Cejilla, traste 7'}</figcaption></figure>`:''}</div></div>
   <div class="mn-botones"><button class="btn mn-go" data-mn="go"></button>${T?'<button class="btn plain" data-mn="fin">Terminar</button>':''}</div>
   ${!ok?'<p class="tip">Este déjalo para un día sin molestia.</p>':todo&&!T?'<p class="tip">Terminaste la serie. Si la molestia pasa de 3 de 10 o sigue después de 30 minutos, mañana haz la mitad.</p>':''}</section>
  <aside class="card mn-lista"><div class="seg" role="group" aria-label="Tipo de ejercicio">${[['sin','Sin guitarra'],['con','Con guitarra']].map(g=>`<button data-mn="grupo:${g[0]}" class="${g[0]===grupo?'on':''}" aria-pressed="${g[0]===grupo}">${g[1]}</button>`).join('')}</div>
   <p class="cap">${serie.length?serie.length+' ejercicios · '+total+' min, con descansos':'Hoy toca descanso'}</p>
   ${l.map(y=>`<button class="mn-ej ${y.id===sel?'on':''}" data-mn="ej:${y.id}" ${y.id===sel?'aria-current="true"':''} ${permitido(y)?'':'disabled'}><i>${hechos[y.id]?'✓':''}</i><span>${esc(y.n)}${y.extra?'<small>Más adelante</small>':''}</span><small>${permitido(y)?min(y):'Hoy no'}</small></button>`).join('')}</aside></div>
  <div class="mn-cols mn-pie"><section class="card"><h3>Cuándo parar y consultar</h3><ul><li>Sentir que tira un poco es normal. Si el dolor es punzante o pasa de 3 de 10, para.</li><li>Consulta pronto si hay hormigueo, adormecimiento, hinchazón o pérdida de fuerza.</li><li>También si no mejora en dos semanas, o si te duele al abrir frascos o girar una llave.</li></ul></section>
  <section class="card"><h3>De dónde salen</h3><p class="sub">Los ejercicios sin guitarra vienen de hojas para pacientes de hospitales públicos ingleses. Son generales y no reemplazan a un kinesiólogo.</p><p class="mn-fuentes">${FUENTES.map(f=>`<a href="${f[1]}" target="_blank" rel="noopener noreferrer">${f[0]}</a>`).join('')}</p></section></div>`;
  reloj()
 }
 function act(v){
  const[k,x]=v.split(':');
  if(k==='go')return go();
  if(k==='fin'){parar();return pintar()}
  if(k==='ej')return elegir(x);
  if(k==='estado'){parar();estado=x}
  if(k==='grupo'){parar();grupo=x}
  if(k==='estado'||k==='grupo'){const a=ej();if(!a||!permitido(a))sel=(lista().find(permitido)||lista()[0]).id;pintar();root.querySelector(`[data-mn="${v}"]`).focus({preventScroll:true})}
 }
 function mount(g){
  if(g)grupo=g==='con'?'con':'sin';
  if(!ej()||!permitido(ej()))sel=(lista().find(permitido)||lista()[0]).id;
  $('#app').innerHTML='<section class="manos"></section>';root=$('.manos');
  root.onclick=e=>{const b=e.target.closest('[data-mn]');if(b&&!b.disabled)act(b.dataset.mn)};
  pintar()
 }
 function leave(){if(!root)return;parar();root=null;hechos={}}
 function pausa(){if(root&&T&&!T.pausa){T.pausa=true;reloj()}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pausa()});
 addEventListener('pagehide',()=>{if(root)parar()});
 addEventListener('keydown',e=>{
  if(!root||e.key!==' '||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('button,a,input,select,textarea'))return;
  e.preventDefault();go()
 });
 return{mount,leave,grupos:G,en,estado:()=>({sel,grupo,estado,T}),adelantar(s){if(T)T.t+=s}}
})();
