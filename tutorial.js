/* Modo Simple: enseña cada parte de la canción con los mismos cuatro pasos.
   Escucha → Aprende → Toca → Une. El reloj y los dibujos vienen de motor.js. */
function montarLeccion(api){
  const {state:s,song,measures,tramos,whole,queue,play,pause,voicing,name,svg,tab,practices,practiceName,audio,notify}=api;
  const {esc,put,current}=Ruta;
  const params=new URLSearchParams(location.search),embedded=parent!==window&&params.has('mode');
  const $=id=>document.getElementById(id);
  const send=msg=>{if(embedded)parent.postMessage(msg,location.origin==='null'?'*':location.origin)};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+n)?Math.round(+n):a));
  const DEDO={1:'Índice',2:'Medio',3:'Anular',4:'Meñique',T:'Pulgar',P:'Pulgar'};
  const META=80; // desde esta velocidad la parte cuenta como aprendida
  const PASOS={
    oir:['Escucha','Conócela de oído'],
    punteo:['Punteo','Aprende la frase del punteo'],
    notas:['Notas','Compás por compás'],
    mano:['Acordes','Arma los acordes'],
    ritmo:['Ritmo','La mano derecha sola'],
    cambios:['Cambios','De un acorde al otro'],
    parte:['Toca','Toca la parte completa'],
    unir:['Une','Une las dos partes sin parar']
  };
  // Los cuatro pasos son iguales en todas las canciones. «Aprende» reúne lo que pida cada parte.
  const FASES=[['Escucha',['oir']],['Aprende',['punteo','notas','mano','ritmo','cambios']],['Toca',['parte']],['Une',['unir']]];
  const faseDe=p=>FASES.findIndex(f=>f[1].includes(p));

  let open=false,custom=null,lec=null;
  let part=0,step='oir',item=0,ev=0,join=false,real=false;   // dónde estoy
  let startBar=0,endBar=0,notice='',showMap=false;
  let laps=0,goal=0,asking=false,painted='',timers=[];

  /* ---------- Datos de la canción ---------- */
  const secs=()=>song().sections;
  const sec=(i=part)=>secs()[i];
  const fullTitle=()=>song().partial?'Estudio completo':'Canción completa';
  const label=(i=part)=>sec(i).name.replace(/^\d+\.\s*/,'');
  const last=()=>part>=secs().length;
  // Partes con los mismos compases: se estudian una sola vez
  let gemelas=[];
  function agrupar(){
    const seen=new Map(),huella=x=>JSON.stringify([x.baseBpm,x.lead?.length,...[true,false].map(t=>measures(x,t).map(m=>({...m,num:0,coachTip:0,meter:0,events:m.events?.map(e=>({...e,chordLabel:0}))})))]);
    gemelas=secs().map((x,i)=>{const k=huella(x);if(!seen.has(k))seen.set(k,i);return seen.get(k)});
  }
  const unicas=()=>secs().map((_,i)=>i).filter(i=>gemelas[i]===i);
  const iguales=i=>gemelas.map((g,k)=>g===i&&k!==i?k:-1).filter(k=>k>=0);
  const orden=()=>unicas().indexOf(gemelas[part]??part);
  const chordsOf=i=>[...new Set(measures(sec(i),false).map(m=>m.chord).filter(k=>k&&voicing(k)))];
  const uniq=(l,key)=>{const m=new Map();l.forEach(x=>{const k=key(x);if(m.has(k))m.get(k).veces++;else m.set(k,{...x,veces:1})});return [...m.values()]};
  // Compases reales: varios acordes con el mismo número forman uno solo
  function bars(i){
    const out=[];
    for(const t of tramos(sec(i).id))measures(sec(i),t.tab).slice(t.a,t.b+1).forEach((m,k)=>{
      const j=t.a+k,p=out.at(-1);
      if(p&&!t.tab&&!p.tab&&m.num!==undefined&&p.num===m.num){p.b=j;p.ms.push(m)}
      else out.push({i:t.i,tab:t.tab,a:j,b:j,num:m.num??j+1,ms:[m]});
    });
    return out;
  }
  const toQueue=l=>l.reduce((q,x)=>{const p=q.at(-1);if(p&&p.i===x.i&&p.tab===x.tab&&p.b+1===x.a)p.b=x.b;else q.push({i:x.i,tab:x.tab,a:x.a,b:x.b});return q},[]);
  const seconds=l=>l.reduce((v,x)=>v+x.ms.reduce((n,m)=>n+(m.beats||4),0)*6000/(sec(x.i).baseBpm*s.speedPct),0);
  // Rasgueo de un compás entero, llevado a la menor cantidad de casillas por pulso
  function pattern(b){
    const sub=b.ms[0].sub||4;
    let cells=[],beats=0;
    for(const m of b.ms){
      const g=(m.strum||'↓').trim().split(/\s+/),n=(m.beats||4)*sub,row=Array(n).fill('·');
      if(n%g.length===0)g.forEach((x,k)=>row[k*n/g.length]=x);else row[0]=g[0];
      cells.push(...row);beats+=m.beats||4;
    }
    let per=sub;
    while(per%2===0&&cells.every((x,k)=>k%2===0||x==='·')){cells=cells.filter((_,k)=>k%2===0);per/=2}
    return {strum:cells.join(' '),beats,sub,per,chord:b.ms[0].chord};
  }
  const patterns=i=>uniq(bars(i).filter(b=>!b.tab&&voicing(b.ms[0].chord)).map(pattern),p=>p.beats+'|'+p.strum).sort((a,b)=>b.veces-a.veces);
  function pairs(i){
    const l=measures(sec(i),false).map(m=>m.chord).filter(k=>k&&voicing(k)),out=[];
    for(let k=1;k<l.length;k++)if(l[k]!==l[k-1])out.push({a:l[k-1],b:l[k]});
    return uniq(out,p=>p.a+'>'+p.b).sort((a,b)=>b.veces-a.veces);
  }
  const eventsOf=m=>(m.events||[]).map((e,k)=>({e,k})).filter(x=>x.e.tech==='mute'||x.e.tech!=='rest'&&notesOf(x.e).length);
  const notesOf=e=>s.voicingMode==='beg'&&e.begNotes?e.begNotes:e.notes||[];
  // La parte que suena justo antes en la canción
  function before(i){
    const seq=(song().form||secs().map(x=>x.id)).flatMap(tramos);
    const k=seq.findIndex((t,n)=>n&&t.i===i&&seq[n-1].i!==i);
    return k>0?seq[k-1].i:-1;
  }
  function stepsOf(i){
    const out=['oir'];
    if(sec(i).lead)out.push('punteo');
    if(measures(sec(i),true).length)out.push('notas');
    if(chordsOf(i).length){
      out.push('mano');
      if(bars(i).some(b=>!b.tab&&voicing(b.ms[0].chord)&&b.ms.some(m=>m.strum?.trim())))out.push('ritmo');
      if(pairs(i).length)out.push('cambios')
    }
    out.push('parte');
    if(before(i)>=0)out.push('unir');
    return out;
  }
  function itemsOf(i,p){
    if(p==='mano')return chordsOf(i).map(k=>({key:'m:'+k,chord:k}));
    if(p==='ritmo')return patterns(i).map(x=>({...x,key:'r:'+x.beats+'|'+x.strum}));
    if(p==='cambios')return pairs(i).map(x=>({...x,key:'c:'+x.a+'>'+x.b}));
    if(p==='punteo')return [{key:'solo:'+sec(i).id}];
    if(p==='notas')return measures(sec(i),true).map((m,k)=>({m,k,key:'n:'+sec(i).id+':'+k}));
    return [{key:p[0]+':'+sec(i).id}];
  }

  /* ---------- Avance: vive dentro del ensayo de cada canción ---------- */
  const known=key=>!!lec.ok[key];
  const best=i=>clamp(lec.vel[sec(i).id]||0,0,100);
  const doneStep=(i,p)=>p==='parte'?best(i)>=META:itemsOf(i,p).every(x=>known(x.key));
  const progress=i=>{const l=stepsOf(i);return l.filter(p=>doneStep(i,p)).length/l.length};
  function save(){
    lec.revision=song().revision;lec.part=part;lec.step=step;
    lec.cursor={item,ev,startBar,endBar,join,real,tempo:s.speedPct,showMap,section:sec()?.id};
    lec.ready=unicas().filter(i=>best(i)>=META).length;
    lec.total=unicas().length;lec.where=last()?fullTitle():label()+' · '+PASOS[step][0];
    try{put(s.songId,{leccion:lec},true)}catch{notify('No pude guardar tu avance. Revisa el espacio del dispositivo.')}
  }
  function read(){
    const l=current(s.songId)?.leccion||{};
    lec={ok:{},vel:{},base:55,click:true,guitar:true,...l};
    if(!lec.ok||typeof lec.ok!=='object')lec.ok={};
    if(!lec.vel||typeof lec.vel!=='object')lec.vel={};
    lec.base=clamp(lec.base,30,100);
    if(lec.revision!==song().revision){
      // Reubicar las partes conocidas sin adjudicar logros a secciones nuevas.
      const indices={nubecita:[1,2,3,4,5,10],'todas-las-hojas':[0,1,2,4,5,6,8,9,10]}[s.songId];
      if(indices&&Number.isInteger(lec.part)){
        lec.part=indices[lec.part]??0;
        const old=lec.vel;lec.vel={};
        for(let i=0;i<indices.length-1;i++){
          const pct=old[s.songId+'-'+(i+1)];
          if(pct)lec.vel[s.songId+'-'+(indices[i]+1)]=pct;
        }
      }
      lec.cursor=null;
    }
    // Lo aprendido en una parte vale para sus gemelas, y lo marcado como dominado cuenta
    secs().forEach((x,i)=>{
      const to=secs()[gemelas[i]].id;
      if(s.mastered[s.songId+':'+x.id])lec.vel[to]=Math.max(lec.vel[to]||0,META);
      if(to===x.id)return;
      if(lec.vel[x.id])lec.vel[to]=Math.max(lec.vel[to]||0,lec.vel[x.id]);
      for(const key of Object.keys(lec.ok)){const p=key.split(':');if(p[1]===x.id){p[1]=to;lec.ok[p.join(':')]=1}}
    });
    showMap=lec.cursor?.showMap===true;
  }
  const firstUndone=(i,p)=>Math.max(0,itemsOf(i,p).findIndex(x=>!known(x.key)));

  /* ---------- Entrar y salir ---------- */
  function show(o={}){
    if(open||!secs()?.length)return;
    pause();open=true;agrupar();read();
    s.metronomeEnabled=lec.click!==false;s.guitarEnabled=lec.guitar!==false;s.countInEnabled=true;s.autoSpeedEnabled=false;
    if(['orig','beg'].includes(lec.voz))s.voicingMode=lec.voz;
    part=clamp(lec.part??0,0,secs().length);
    if(Number.isInteger(o.part)&&o.part!==part){part=clamp(o.part,0,secs().length-1);lec.step='parte'}
    if(!last())part=gemelas[part];
    if(!last()&&!stepsOf(part).includes(lec.step))lec.step='oir';
    root.hidden=false;
    go(part,lec.step||'oir',true);
    send({gdMode:'simple',id:s.songId});
  }
  function close(){
    if(!open)return;
    quiet();pause();save();
    open=false;custom=null;asking=false;root.hidden=true;
    s.step16=0;s.activeEventKey=null;
  }
  // Pausa que llega de afuera (pantalla apagada o pestaña oculta)
  function halt(){if(s.isPlaying)stop()}
  function quiet(){timers.forEach(clearTimeout);timers=[];root.querySelectorAll('.tu-sounding').forEach(x=>x.classList.remove('tu-sounding'))}

  /* ---------- Moverse por la lección ---------- */
  function go(i,p,restore=false){
    quiet();pause();asking=false;laps=0;
    part=clamp(i,0,secs().length);
    notice='';if(last()){step='final';custom=null;save();paint();$('tu-main').scrollTop=0;return}
    step=stepsOf(part).includes(p)?p:'oir';
    item=firstUndone(part,step);ev=0;join=false;real=false;
    s.speedPct=step==='oir'?100:step==='parte'||step==='unir'?Math.min(100,(best(part)||Math.min(lec.base,65)-5)+5):clamp(lec.base,30,100);
    const max=Math.max(0,bars(part).length-1);
    startBar=0;endBar=max;
    const c=restore&&lec.cursor;
    if(c&&c.section===sec().id&&step===p){
      item=clamp(c.item,0,Math.max(0,itemsOf(part,step).length-1));
      if(step==='notas'){
        ev=clamp(c.ev,0,Math.max(0,eventsOf(measures(sec(),true)[item]).length-1));
        join=item>0&&c.join===true
      }
      real=step==='cambios'&&c.real===true;
      startBar=clamp(c.startBar,0,max);endBar=clamp(c.endBar??max,startBar,max);
      if(Number.isFinite(c.tempo))s.speedPct=clamp(c.tempo,30,100)
    }
    arm();save();paint();
    $('tu-main').scrollTop=0;
  }
  function next(){
    const l=stepsOf(part),k=l.indexOf(step);
    if(k<l.length-1)return go(part,l[k+1]);
    const n=unicas()[orden()+1]??secs().length;
    go(n,n<secs().length?(stepsOf(n).find(p=>!doneStep(n,p))||'oir'):'final');
  }
  // Deja listo en el reloj lo que se va a repetir
  function arm(){
    custom=null;s.cola=[];s.completa=false;s.sectionIndex=part;s.step16=0;s.measureIdx=0;s.loopCount=0;s.activeEventKey=null;
    const x=itemsOf(part,step)[item];
    if(step==='punteo'){
      custom=sec().lead;return
    }
    if(step==='mano'){custom=[{num:1,chord:x.chord,beats:4,strum:'↓'}];return}
    if(step==='ritmo'){custom=[{num:1,chord:x.chord,beats:x.beats,sub:x.sub,strum:x.strum}];return}
    if(step==='cambios'){
      const p=real?patterns(part)[0]:null,beats=p?.beats||patterns(part)[0]?.beats||4,strum=p?.strum||'↓';
      custom=[x.a,x.b].map((chord,k)=>({num:k+1,chord,beats,sub:p?.sub||4,strum}));return
    }
    if(step==='notas'){
      const a=join&&item?item-1:item;
      queue([{i:part,tab:true,a,b:item}]);mark();return
    }
    queue(range());
  }
  function range(){
    if(step==='unir')return [...toQueue(bars(before(part)).slice(-2)),...toQueue(bars(part).slice(0,2))];
    const l=bars(part);
    return toQueue(step==='parte'?l.slice(startBar,endBar+1):l);
  }
  // En «Notas» la tablatura señala la nota elegida mientras no suena
  function mark(){
    const m=measures(sec(),true)[item],x=eventsOf(m)[ev];
    s.measureIdx=item;s.activeEventKey=x?item+':'+x.k:null;
  }
  function rangeControls(){
    const l=bars(part),max=l.length-1;
    if(max<=0)return '';
    const select=(id,value)=>'<label>'+id+'<select data-bound="'+id+'">'+l.map((v,i)=>
      '<option value="'+i+'" '+(i===value?'selected':'')+'>'+esc(v.num)+(v.tab?' · TAB':'')+'</option>').join('')+'</select></label>';
    return '<div class="tu-range" role="group" aria-label="Seleccionar compases">'+select('Desde',startBar)+select('Hasta',endBar)+
      '<button data-range="one">Solo uno</button><button data-range="add" '+(endBar===max?'disabled':'')+'>+ 1 compás</button><button data-range="all">Toda la parte</button></div>'
  }
  function setRange(a,b){
    quiet();pause();asking=false;laps=0;notice='';
    startBar=clamp(a,0,bars(part).length-1);endBar=clamp(b,startBar,bars(part).length-1);
    arm();save();paint()
  }
  function lapsNeeded(){
    if(step==='oir')return 1;
    if(step==='ritmo'||step==='cambios'||step==='notas'||step==='punteo')return 4;
    const t=seconds(step==='unir'?[...bars(before(part)).slice(-2),...bars(part).slice(0,2)]:bars(part).slice(startBar,endBar+1));
    return t>50?1:t>25?2:3;
  }

  /* ---------- Tocar ---------- */
  function toggle(){
    if(s.isPlaying)return stop();
    quiet();
    if(step==='mano')return spell();
    asking=false;laps=0;goal=lapsNeeded();
    notice='';arm();
    if(step==='notas'&&join){s.measureIdx=s.cola[0].a;s.activeEventKey=null}
    play();paint();$('tu-main').scrollTop=0;
  }
  function stop(){pause();if(step==='notas')mark();paint()}
  // Vuelta terminada. Devuelve true cuando la serie se acaba
  function lap(){
    laps++;
    if(laps<goal){paintBar();return false}
    pause();
    if(step==='oir'){lec.ok[itemsOf(part,'oir')[0].key]=1;save()}else asking=true;
    if(step==='notas')mark();
    paint();return true
  }
  function answer(r){
    if(!asking)return;
    asking=false;
    if(step==='parte'||step==='unir'){
      const whole=step==='unir'||(startBar===0&&endBar===bars(part).length-1);
      if(r==='ok'){
        if(step==='unir')lec.ok[itemsOf(part,'unir')[0].key]=1;
        else if(whole){
          lec.vel[sec().id]=Math.max(best(part),s.speedPct);
          if(s.speedPct>=100){s.mastered[s.songId+':'+sec().id]=true;api.saveMastery()}
        }
        s.speedPct=Math.min(100,s.speedPct+5);
      }else if(r==='no')s.speedPct=Math.max(30,s.speedPct-5);
      notice=r==='no'?'Bajamos el tempo. Repite sin perder el pulso.':r==='again'?'Repite al mismo tempo.':!whole?'Tramo logrado. Amplía la selección para unir el siguiente compás.':'Pasada limpia. Tu próximo intento está listo.';
      save();return paint();
    }
    if(r==='no')s.speedPct=Math.max(30,s.speedPct-10);
    if(r==='ok')return learned();
    notice=r==='no'?'Repite más lento.':'Prueba otra vez al mismo tempo.';save();paint();
  }
  function learned(){
    const l=itemsOf(part,step);lec.ok[l[item].key]=1;
    const k=l.findIndex((x,n)=>n>item&&!known(x.key)),any=l.findIndex(x=>!known(x.key));
    if(k>=0||any>=0)pick(k>=0?k:any);else{save();paint()}
  }
  function pick(k){notice='';quiet();pause();asking=false;item=k;ev=0;real=false;laps=0;if(!k)join=false;arm();save();paint()}
  // Un acorde, cuerda por cuerda
  function spell(){
    quiet();audio.ensure();
    const v=voicing(itemsOf(part,'mano')[item].chord),l=v.frets.map((f,k)=>[f,k]).filter(x=>x[0]>=0);
    l.forEach(([f,k],n)=>timers.push(setTimeout(()=>{
      root.querySelectorAll('.tu-string').forEach(x=>x.classList.toggle('tu-sounding',+x.dataset.k===k));
      audio.playTabEvent({notes:[{s:6-k,f}],dur:2},.6,false);
    },n*620)));
    timers.push(setTimeout(()=>{root.querySelectorAll('.tu-string').forEach(x=>x.classList.toggle('tu-sounding',v.frets[x.dataset.k]>=0));audio.strumChordFrets(v.frets,'strum',.14,2)},l.length*620+150));
    timers.push(setTimeout(quiet,l.length*620+1900));
  }
  function sound(){
    const x=eventsOf(measures(sec(),true)[item])[ev];if(!x)return;
    audio.ensure();audio.silence();audio.playTabEvent({...x.e,dur:Math.max(1,x.e.dur||1)},.7,s.voicingMode==='beg');
  }
  function moveNote(d){ // conserva la posición incluso al salir del estudio
    const n=eventsOf(measures(sec(),true)[item]).length;if(!n)return;
    if(s.isPlaying)pause();
    asking=false;ev=(ev+d+n)%n;mark();save();paint();sound();
  }

  /* ---------- Explicaciones ---------- */
  const ord=n=>n+'ª';
  function fingersOf(v){
    const out=[];
    ['T','P','1','2','3','4'].forEach(d=>{
      const at=v.frets.map((f,k)=>({f,k})).filter(x=>x.f>0&&String(v.fingers[x.k])===d);
      if(!at.length)return;
      const bar=d==='1'&&v.barre&&v.barre.to>v.barre.from;
      if(bar)out.push({d,barre:true,text:`Cejilla en el traste ${v.barre.fret}, de la ${ord(6-v.barre.from)} a la ${ord(6-v.barre.to)} cuerda`});
      else uniq(at,x=>x.f).forEach(({f})=>{
        const c=at.filter(x=>x.f===f).map(x=>ord(6-x.k));
        out.push({d,text:`${c.join(' y ')} cuerda, traste ${f}`});
      });
    });
    return out;
  }
  function chordTip(v){
    const f=v.fingers.map(String);
    if(v.barre&&v.barre.to>v.barre.from)return 'Apoya el índice un poco de lado, pegado al traste. La fuerza la hace el peso del brazo, no el pulgar.';
    if(f.includes('4'))return 'El meñique cae de punta. Si se te dobla, adelanta un poco la muñeca y acerca el codo al cuerpo.';
    return 'Dedos de punta y pegados al traste. Si una cuerda suena apagada, revisa qué dedo la está rozando.';
  }
  function pairTip(a,b){
    const own=(song().transitions||{})[a+'->'+b];if(own)return own;
    const A=voicing(a),B=voicing(b),at=(v,d)=>v.frets.map((f,k)=>({f,k})).filter(x=>x.f>0&&String(v.fingers[x.k])===d);
    const out=[],same=[],slide=[];
    ['1','2','3','4'].forEach(d=>{
      const x=at(A,d),y=at(B,d);if(x.length!==1||y.length!==1)return;
      if(x[0].k===y[0].k&&x[0].f===y[0].f)same.push(DEDO[d].toLowerCase());
      else if(x[0].k===y[0].k)slide.push(`el ${DEDO[d].toLowerCase()} por la ${ord(6-x[0].k)} hasta el traste ${y[0].f}`);
    });
    if(same.length)out.push(`Deja apoyado el ${same.join(' y el ')}: no se mueve.`);
    if(slide.length)out.push(`Desliza ${slide.join(' y ')}.`);
    if(B.barre&&B.barre.to>B.barre.from&&!(A.barre&&A.barre.fret===B.barre.fret))out.push(`Pon primero la cejilla en el traste ${B.barre.fret} y después el resto.`);
    if(!out.length){
      const k=B.frets.findIndex(f=>f>0),d=DEDO[B.fingers[k]];
      out.push(d?`Suelta todo junto y guíate con el ${d.toLowerCase()}, que va a la ${ord(6-k)} cuerda, traste ${B.frets[k]}.`:'Suelta todos los dedos: el que viene usa cuerdas al aire.');
    }
    return out.join(' ');
  }
  const HAND={'↓':'abajo','↑':'arriba',X:'tapado','·':'pasa sin tocar'};
  const COUNT={1:[''],2:['','y'],3:['','y','a'],4:['','e','y','a']};
  function cells(p){
    const per=p.per||p.strum.split(' ').length/p.beats;
    return `<div class="tu-strum" style="--n:${p.strum.split(' ').length};--per:${per}">${p.strum.split(' ').map((x,k)=>`<div class="${x==='·'?'rest':''}${k%per===0?' beat':''}" data-cell="${k}"><b>${x==='·'?'':x==='X'?'✕':x}</b><small>${k%per===0?k/per+1:COUNT[per]?.[k%per]||''}</small></div>`).join('')}</div>`;
  }
  // Solo para lo que está sonando: el rasgueo escrito en ese compás de acordes
  function liveCells(m){
    const g=(m.strum||'↓').trim().split(/\s+/),n=(m.beats||4)*(m.sub||4);
    return cells(pattern({ms:[{...m,strum:n%g.length?g[0]:g.join(' ')}]}));
  }
  const usesPick=x=>(x.tabMeasures||[]).some(m=>(m.events||[]).some(e=>e.pick));
  const RIGHT={6:'pulgar',5:'pulgar',4:'pulgar',3:'índice',2:'medio',1:'anular'};
  function rightHand(e,n){
    if(e.mutedStrings)return 'Apaga de la primera a la '+ord(e.mutedStrings.length)+' cuerda con la palma.'+(n.length?' Toca también los bajos indicados.':'');
    if(e.tech==='bend')return 'Estira un tono sin cambiar de traste.';
    if(e.tech==='hammer-on-target')return 'Deja caer el dedo sobre el traste para que la cuerda suene sin volver a pulsarla.';
    if(e.tech==='pull-off-target')return 'No la pulses: suena al soltar el dedo anterior.';
    if(e.tech==='tie')return 'No la vuelvas a tocar: sigue sonando la anterior.';
    if(e.pick==='D')return 'Púa hacia abajo ↓';
    if(e.pick==='U')return 'Púa hacia arriba ↑';
    if(usesPick(sec())||e.tech!=='let-ring'&&e.tech!=='arpeggio'&&secs().some(usesPick))return 'Sigue alternando la púa.';
    const f=[...new Set(n.map(x=>RIGHT[x.s]))];
    return `Pulsa con ${f.join(' y ')} (sugerido).`;
  }
  const TECH={'pull-off':'Al terminar, tira el dedo hacia abajo para que suene la siguiente.',slide:'Desliza el dedo sin levantarlo de la cuerda.',arpeggio:'Suelta las cuerdas una tras otra, de grave a aguda.','let-ring':'Déjala sonar: no levantes el dedo todavía.'};
  function beatName(b,m){
    const f=Math.round((b%1)*100)/100,x={0:'',.25:' e',.5:' y',.75:' a',.33:' y',.67:' a'}[f];
    return 'Pulso '+(Math.floor(b+.001)+1)+(x??'');
  }

  const easy=()=>chordsOf(part).some(k=>JSON.stringify(voicing(k,'beg')?.frets)!==JSON.stringify(voicing(k,'orig')?.frets));
  function voiceChoice(){
    if(last()||!['mano','notas','parte','cambios'].includes(step))return '';
    const alternative=(step!=='notas'&&easy())||(['parte','notas'].includes(step)&&measures(sec(),true).some(m=>m.events?.some(e=>e.begNotes)));
    if(!alternative)return '';
    return '<div class="tu-seg" role="group" aria-label="Digitación">'+['beg','orig'].map((v,i)=>
      '<button data-voice="'+v+'" aria-pressed="'+(s.voicingMode===v)+'">'+(i?'Original':'Fácil')+'</button>').join('')+'</div>'
  }
  function position(){
    const host=$('tu-live');
    if(!host||!host.parentElement.open)return;
    const m=api.active()[s.measureIdx];if(!m)return;
    let points=[],muted=false;
    if(m.events){
      const evIndex=String(s.activeEventKey||'').split(':');
      const event=+evIndex[0]===s.measureIdx?m.events[+evIndex[1]]:null;
      const x=event||m.events[0];
      muted=x?.tech==='mute';
      if(x&&x.tech!=='rest')points=notesOf(x).map(n=>[6-n.s,+n.f])
    }else{
      points=(voicing(m.chord)?.frets||[]).map((f,j)=>[j,f]).filter(p=>p[1]>=0)
    }
    const capo=Number(song().capo)||0;
    Diapason.follow(host,points,{capo});
    $('tu-tones').textContent=(capo?'Cejillo en '+capo+' · Trastes de TAB relativos al cejillo. ':'')+(points.length?Diapason.caption(points,capo):muted?'Apagado':'Silencio')
  }
  /* ---------- Pantalla ---------- */
  const root=document.createElement('section');root.id='leccion';root.hidden=true;root.setAttribute('aria-label','Modo simple');document.body.append(root);
  root.innerHTML=`<header class="tu-head"><button data-tu="exit" aria-label="Volver a canciones">‹ <span>Canciones</span></button><div id="tu-art"></div><div class="tu-title"><h1 id="tu-title"></h1><small id="tu-artist"></small></div><button class="es-info" data-tu="about" aria-label="Sobre esta canción">i</button><div class="es-modo" role="group" aria-label="Modo de práctica"><button aria-pressed="true">Simple</button><button data-tu="avanzado" aria-pressed="false">Avanzado</button></div></header>
  <div class="tu-body"><nav class="tu-parts" id="tu-parts" aria-label="Partes de la canción"></nav><main id="tu-main" class="tu-main"></main></div>
  <footer class="tu-foot" id="tu-foot"></footer>`;

  // Algunas canciones explican paso a paso sus acordes más difíciles
  const special=k=>{const x=(song().specialChords||[]).find(c=>c.key===k);return x?.steps?.length?'<div class="tu-tip"><b>'+esc(x.tag||'Cómo armarlo')+'</b>'+list(x.steps.map(esc))+'</div>':''};
  const diagram=(k,size='large')=>`<figure class="tu-chord"><figcaption>${esc(name(k))}</figcaption>${svg(voicing(k),size)}</figure>`;
  const chips=(l,text)=>l.length<2?'':`<div class="tu-chips" role="group" aria-label="Elegir ejercicio">${l.map((x,k)=>`<button data-item="${k}" class="${k===item?'on':''}${known(x.key)?' ok':''}" ${k===item?'aria-current="true"':''}>${text(x,k)}${known(x.key)?' <i aria-label="listo">✓</i>':''}</button>`).join('')}</div>`;
  const list=l=>`<ol class="tu-do">${l.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  const tip=t=>t?`<p class="tu-tip">${esc(t)}</p>`:'';
  function tabSvg(i,k,current=true){
    return `<div class="tu-tab">${tab(measures(sec(i),true)[k],k,current)}</div>`;
  }

  const VIEW={
    punteo(){
      return '<div class="tu-card" id="tu-lead-tab"></div>'+tip('Frase del tutorial de D.A.M. en 12:42–12:54. El ritmo se adaptó al pulso de la canción. En la pasada completa suena el acompañamiento.')+
        list(['En las marcas ↑ 1 tono, estira desde el traste 10 hasta que suene como el 12.','Toca el descenso y termina en el traste 5 de la cuarta cuerda.','Para ensayar los cortes y el regreso al cierre, elige Notas.']);
    },
    oir(){
      const form=song().form||[],ids=[part,...iguales(part)].map(k=>sec(k).id),n=form.filter(x=>ids.includes(Array.isArray(x)?x[0]:x)).length,l=bars(part),c=chordsOf(part);
      return `<p class="tu-lead">${esc(sec().description||sec().subtitle||'')}</p>
      <dl class="tu-facts"><div><dt>Compás</dt><dd>${esc(sec().meterLabel||l[0]?.ms[0].meter||'4/4')}</dd></div><div><dt>Largo</dt><dd>${l.length} ${l.length===1?'compás':'compases'}</dd></div>${n?`<div><dt>En la canción</dt><dd>${n===1?'Suena una vez':'Suena '+n+' veces'}</dd></div>`:''}${iguales(part).length?`<div class="wide"><dt>También te sirve para</dt><dd>${iguales(part).map(k=>esc(label(k))).join(' · ')}</dd></div>`:''}${song().capo?`<div><dt>Cejillo</dt><dd>Traste ${song().capo}</dd></div>`:''}${c.length?`<div class="wide"><dt>Acordes</dt><dd>${c.map(k=>esc(name(k))).join(' · ')}</dd></div>`:''}</dl>
      <section class="tu-now" id="tu-now"></section>
      ${list(['Primero escucha sin tocar.','Marca el pulso con el pie y mira cuándo cambia.','Tararea la parte antes de intentar tocarla.'])}`;
    },
    mano(){
      const l=itemsOf(part,'mano'),k=l[item].chord,v=voicing(k);
      return chips(l,x=>esc(name(x.chord)))+
      `<div class="tu-two"><div class="tu-card tu-big">${diagram(k)}</div>
      <div><h3>Pon los dedos en este orden</h3><ul class="tu-fingers">${fingersOf(v).map(x=>`<li><i>${x.d==='P'?'T':x.d}</i><span><b>${DEDO[x.d]}</b>${x.text}</span></li>`).join('')||'<li><span>No hay que pisar ninguna cuerda.</span></li>'}</ul>
      <h3>Revisa cuerda por cuerda</h3><div class="tu-strings">${v.frets.map((f,n)=>`<div class="tu-string${f<0?' muted':''}" data-k="${n}"><b>${ord(6-n)}</b><small>${f<0?'No suena':f===0?'Al aire':'Traste '+f}</small></div>`).join('')}</div></div></div>
      ${special(k)||tip(chordTip(v))}${v.note?tip(v.note):''}
      <div class="tu-actions"><button class="main" data-tu="learned">${known(l[item].key)?'Ya lo sabes ✓':'Me suena limpio'}</button></div>`;
    },
    ritmo(){
      const l=itemsOf(part,'ritmo'),x=l[item],hits=x.strum.split(' ');
      return chips(l,(p,k)=>`Patrón ${k+1}<small>${p.veces===1?'1 compás':p.veces+' compases'}</small>`)+
      `<div class="tu-two rhythm"><div class="tu-card tu-big">${diagram(x.chord)}<p>Quédate en ${esc(name(x.chord))}</p></div><div class="tu-card">${cells(x)}<p class="tu-say">${hits.filter(h=>h!=='·').map(h=>HAND[h]).join(', ')}</p></div></div>
      ${list([`Sin guitarra: cuenta ${x.per===1?'los números':'la fila de abajo'} en voz alta.`,hits.includes('↑')||hits.filter(h=>h==='·').length?'Tapa las cuerdas con la izquierda y haz el patrón. La mano sigue moviéndose en las casillas vacías.':'Tapa las cuerdas con la izquierda y marca cada golpe parejo.',`Ahora con ${esc(name(x.chord))}. Aprieta <b>Practicar</b> y sigue la casilla iluminada.`])}`;
    },
    cambios(){
      const l=itemsOf(part,'cambios'),x=l[item];
      return chips(l,p=>`${esc(name(p.a))} → ${esc(name(p.b))}`)+
      `<div class="tu-pair"><div class="tu-card tu-big" data-side="0">${diagram(x.a)}</div><span aria-hidden="true">→</span><div class="tu-card tu-big" data-side="1">${diagram(x.b)}</div></div>
      ${tip(pairTip(x.a,x.b))}
      <div class="tu-seg" role="group" aria-label="Dificultad"><button data-real="0" class="${real?'':'on'}">Un golpe por acorde</button><button data-real="1" class="${real?'on':''}">Con el ritmo de la canción</button></div>
      ${real?`<div class="tu-card">${cells(patterns(part)[0])}</div>`:''}
      ${list(['Primero sin sonido: arma, suelta y vuelve a armar cinco veces.','Aprieta <b>Practicar</b> y mira el acorde que viene antes de que llegue.','Llega siempre a tiempo, aunque falte un dedo. La limpieza viene después.'])}`;
    },
    notas(){
      const l=itemsOf(part,'notas'),m=l[item].m,es=eventsOf(m),x=es[ev];
      const card=x?`<div class="tu-note tu-static"><button data-tu="prev-note" aria-label="Nota anterior">‹</button><div aria-live="polite"><small>Nota ${ev+1} de ${es.length} · ${beatName(x.e.beat,m)}</small>${notesOf(x.e).map(n=>`<strong>${ord(n.s)} cuerda, ${n.f?'traste '+n.f:'al aire'}</strong>${n.f&&DEDO[n.finger]?`<span><i>${n.finger}</i>${DEDO[n.finger]}</span>`:''}`).join('')}<p>${rightHand(x.e,notesOf(x.e))}${TECH[x.e.tech]?' '+TECH[x.e.tech]:''}</p></div><button data-tu="next-note" aria-label="Nota siguiente">›</button></div>`:'<p class="tu-tip">Este compás es silencio: solo cuenta.</p>';
      return chips(l,p=>'Compás '+(p.m.num??p.k+1))+
      `<div class="tu-card tu-tabcard"><div id="tu-tab">${tabSvg(part,item)}</div>${card}<div id="tu-current-note"></div>${x?'<button class="tu-hear" data-tu="hear">Escuchar esta nota</button>':''}</div>${tip(m.coachTip)}
      ${item?`<label class="tu-check"><input type="checkbox" data-tu="join" ${join?'checked':''}> Tocarlo unido al compás anterior</label>`:''}
      ${list(['Avanza con las flechas y toca cada nota hasta encontrarla sin buscar.','Aprieta <b>Practicar</b>: el compás se repite lento cuatro veces.','Cuando salga, únelo al compás anterior.'])}`;
    },
    parte(){
      const b=best(part),les=embedded?practices(sec(),song().chords).slice(0,2):[];
      return `<div class="tu-goal"><div><span>Tu mejor velocidad limpia</span><b>${b?b+' %':'Todavía nada'}</b></div><div class="tu-meter" role="img" aria-label="${b} por ciento de la velocidad original"><i style="width:${b}%"></i><em style="left:${META}%"></em></div><small>${b>=100?'La tocas a velocidad original.':b>=META?'Parte aprendida. Sigue hasta el 100 % cuando quieras.':`Llega limpio al ${META} % para darla por aprendida.`}</small></div>
      ${rangeControls()}
      <section class="tu-now" id="tu-now"></section>
      ${les.length?`<div class="tu-help"><span>Si algo no sale, estos ejercicios ayudan:</span>${les.map(x=>`<button data-les="${esc(x.les)}">${esc(practiceName(x.les)||'Ejercicio')}</button>`).join('')}</div>`:''}`;
    },
    unir(){
      const p=before(part);
      return `<p class="tu-lead">El final de <b>${esc(label(p))}</b> y el comienzo de <b>${esc(label())}</b>, sin parar entre medio.</p>
      <section class="tu-now" id="tu-now"></section>
      ${list(['Mira el primer acorde o nota de la parte nueva antes de llegar.','Si te equivocas, no te detengas: vuelve a entrar en el pulso 1.'])}`;
    },
    final(){
      const l=unicas().map(i=>({i,b:best(i)})),ready=l.filter(x=>x.b>=META).length;
      return `<p class="tu-lead">${song().partial?esc(song().studyNote):ready===l.length?'Tienes todas las partes. Ahora tócala de principio a fin sin detenerte.':`Llevas ${ready} de ${l.length} partes aprendidas. Puedes tocarla completa igual y ver qué parte necesita más trabajo.`}</p>
      <ul class="tu-sum">${l.map(({i,b})=>`<li><button data-part="${i}"><span>${esc(label(i))}</span><div class="tu-meter"><i style="width:${b}%"></i></div><b>${b?b+' %':'Sin tocar'}</b></button></li>`).join('')}</ul>`;
    }
  };

  // Lo que suena ahora y lo que viene
  function now(){
    const box=$('tu-now');if(!box)return;
    const q=s.cola[s.colaPos];if(!q)return;
    const flat=s.cola.flatMap((t,k)=>measures(sec(t.i),t.tab).slice(t.a,t.b+1).map((m,n)=>({t,k,j:t.a+n,m})));
    const at=Math.max(0,flat.findIndex(x=>x.k===s.colaPos&&x.j===s.measureIdx)),a=flat[at];
    if(!a)return;
    const next=flat.slice(at+1).find(x=>a.t.tab||x.t.tab||x.m.chord!==a.m.chord);
    const bar=x=>'compás '+esc(x.m.num??x.j+1)+(x.m.beatOffset?' · pulso '+(1+x.m.beatOffset):'');
    const hand=()=>{
      if(!a.m.barBeats||a.m.beats===a.m.barBeats)return liveCells(a.m);
      const ms=measures(sec(a.t.i),false).filter(m=>m.num===a.m.num);
      return '<div class="tu-full-bar">'+cells(pattern({ms}))+'</div>';
    };
    const face=(x,cur)=>x.t.tab?tabSvg(x.t.i,x.j,cur):voicing(x.m.chord)?diagram(x.m.chord,cur?'large':'small'):`<p>${esc(x.m.cue||x.m.chord||'Silencio')}</p>`;
    const names=x=>x.t.tab?'Compás '+(x.m.num??x.j+1):esc(x.m.cue||name(x.m.chord)||'–');
    const from=Math.max(0,Math.min(at-1,flat.length-8));
    box.innerHTML=`<div class="tu-line" aria-hidden="true">${flat.slice(from,from+8).map((x,k)=>`<span class="${from+k===at?'on':''}${from+k&&flat[from+k-1].t.i!==x.t.i?' edge':''}">${names(x)}</span>`).join('')}</div>
    <div class="tu-stage${a.t.tab?' tab':''}"><div class="tu-card tu-big now"><small>Ahora · ${bar(a)}${step==='unir'?' · '+esc(label(a.t.i)):''}</small>${face(a,true)}</div>
    ${next?`<div class="tu-card tu-big"><small>${a.t.tab?'Después':'Próximo cambio'} · ${bar(next)}${step==='unir'?' · '+esc(label(next.t.i)):''}</small>${face(next,false)}</div>`:
    a.t.tab?'':`<div class="tu-card tu-hand"><small>Mano derecha · ${bar(a)}</small>${liveCells(a.m)}<p>↓ Baja · ↑ Sube · X Apaga las cuerdas</p></div>`}</div>
    ${a.t.tab?(a.m.coachTip?tip(a.m.coachTip):''):next?`<div class="tu-card">${hand()}</div>`:''}`;
  }

  function paintParts(){
    $('tu-parts').innerHTML=unicas().map((i,n)=>{
      const p=progress(i),otras=iguales(i).map(label),ok=best(i)>=META;
      return `<button data-part="${i}" class="${i===part?'on':''}${ok?' ok':''}" ${i===part?'aria-current="true"':''}><i style="--p:${Math.round(ok?100:p*100)}%"><b>${ok?'✓':n+1}</b></i><span>${esc(label(i))}<small>${otras.length?'= '+esc(otras.join(', ')):ok?'Aprendida':p?'En curso':'Por empezar'}</small></span></button>`
    }).join('')+`<button data-part="${secs().length}" class="${last()?'on':''}"><i style="--p:0%"><b>★</b></i><span>${fullTitle()}<small>De principio a fin</small></span></button>`;
    const on=$('tu-parts').querySelector('.on');
    if(on){const n=$('tu-parts');n.scrollLeft=on.offsetLeft-(n.clientWidth-on.offsetWidth)/2;n.scrollTop=on.offsetTop-(n.clientHeight-on.offsetHeight)/2}
  }
  // En escritorio el ejercicio y las indicaciones comparten la misma fila.
  // En pantallas estrechas el ejercicio aparece antes de la ayuda.
  function layoutLesson(main){
    const exercise=document.createElement('div'),guide=document.createElement('div');
    exercise.className='tu-exercise';
    guide.className='tu-guide';
    for(const node of [...main.children]){
      if(node.matches('.tu-heading,.tu-steps,.tu-sub,.tu-notice'))continue;
      const isGuide=node.matches('.tu-step,.tu-lead,.tu-facts,.tu-do,.tu-livebox,.tu-tip,.tu-help,.tu-goal,.tu-actions,.tu-check');
      (isGuide?guide:exercise).append(node);
    }
    const body=document.createElement('div');
    body.className='tu-lesson';
    body.append(exercise,guide);
    main.append(body);
  }
  function paint(){
    if(!open)return;
    painted='';root.classList.toggle('playing',s.isPlaying);
    const meta=Ruta.list().find(a=>a.id===s.songId);
    if($('tu-art').dataset.id!==s.songId){
      $('tu-art').innerHTML=Ruta.art(meta?.art||0);$('tu-art').dataset.id=s.songId
    }
    $('tu-title').textContent=meta?.title||song().title;$('tu-artist').textContent=[meta?.artist||song().artist,meta?.version].filter(Boolean).join(' · ');
    paintParts();
    const main=$('tu-main'),keep=main.scrollTop;
    if(last())main.innerHTML=`<h2>${fullTitle()}</h2>${VIEW.final()}`;
    else{
      const l=stepsOf(part),f=faseDe(step),sub=l.filter(p=>faseDe(p)===1);
      main.innerHTML=`<div class="tu-heading"><div><p class="tu-where">Parte ${orden()+1} de ${unicas().length}</p><h2>${esc(label())}</h2></div>${voiceChoice()}</div>
      <div class="tu-steps" role="group" aria-label="Pasos">${FASES.map(([n,ps],k)=>{
        const mine=l.filter(p=>ps.includes(p)),ok=mine.length&&mine.every(p=>doneStep(part,p));
        return mine.length?`<button data-step="${k===f?step:mine.find(p=>!doneStep(part,p))||mine[0]}" data-fase="${k}" class="${k===f?'on':''}${ok?' ok':''}" ${k===f?'aria-current="step"':''}><i>${ok?'✓':k+1}</i>${n}</button>`:`<button disabled title="Empieza en la segunda parte"><i>${k+1}</i>${n}</button>`
      }).join('')}</div>
      ${f===1&&sub.length>1?`<div class="tu-seg tu-sub" role="group" aria-label="Qué practicar">${sub.map(p=>`<button data-step="${p}" class="${p===step?'on':''}" ${p===step?'aria-current="true"':''}>${PASOS[p][0]}${doneStep(part,p)?' ✓':''}</button>`).join('')}</div>`:''}
      <h3 class="tu-step">${PASOS[step][1]}${step!=='oir'&&song().capo?'<span class="tu-capo">Cejillo · traste '+esc(song().capo)+'</span>':''}</h3>
      ${notice?'<p class="tu-notice" role="status">'+esc(notice)+'</p>':''}
      ${VIEW[step]()}
      ${step==='oir'?'':'<details class="tu-livebox" '+(showMap?'open':'')+'><summary>Mástil y notas en vivo</summary><div id="tu-live"></div><p id="tu-tones"></p></details>'}`;
      layoutLesson(main);
      const details=main.querySelector('#tu-live')?.parentElement;
      if(details)details.ontoggle=()=>{if(!details.isConnected)return;showMap=details.open;position();save()};
    }
    main.scrollTop=keep;
    const on=main.querySelector('.tu-steps .on');if(on)on.parentNode.scrollLeft=on.offsetLeft-60;
    const chip=main.querySelector('.tu-chips .on');
    if(chip){
      const row=chip.parentNode;
      row.scrollLeft+=chip.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-chip.offsetWidth)/2
    }
    paintBar();tick(true);
  }
  function paintBar(){
    const f=$('tu-foot'),had=document.activeElement?.closest?.('#tu-foot')&&document.activeElement.dataset.tu;
    if(last()){f.innerHTML=`<button class="tu-play" data-tu="whole">▶ Tocar ${song().partial?"el estudio completo":"la canción completa"}</button>`;return}
    if(asking){
      f.innerHTML=`<p class="tu-ask" role="status"><b>¿Cómo salió?</b><small>${step==='parte'?'Limpia: subes 5 %. Me perdí: bajas 5 %.':'Sé honesto: repetir lento también es avanzar.'}</small></p><div class="tu-answers"><button data-answer="no">Me perdí</button><button data-answer="again">Casi, otra vez</button><button class="main" data-answer="ok">Salió limpia</button></div>`;
      f.querySelector('.main').focus({preventScroll:true});return
    }
    const l=stepsOf(part),k=l.indexOf(step),p=s.isPlaying,verb=step==='oir'?'Escuchar':step==='mano'?'Oír acorde':'Practicar',done=doneStep(part,step);
    const nextName=k<l.length-1?PASOS[l[k+1]][0]:unicas()[orden()+1]!==undefined?label(unicas()[orden()+1]):fullTitle();
    f.innerHTML=`<button class="tu-play" data-tu="play" aria-pressed="${p}">${p?'❚❚ Pausar':'▶ '+verb}</button>
    <div class="tu-status" id="tu-status" role="status"></div>
    ${step==='mano'?'':`<div class="tu-speed"><button data-speed="-5" aria-label="Más lento">−</button><span><b>${s.speedPct} %</b><small>${api.bpm()} bpm</small></span><button data-speed="5" aria-label="Más rápido">+</button></div>
    <div class="tu-toggles"><button data-tu="click" aria-pressed="${s.metronomeEnabled}">Clic</button><button data-tu="guitar" aria-pressed="${s.guitarEnabled}">Guía</button></div>`}
    <button class="tu-next${done?' main':''}" data-tu="next"><small>${done?'Siguiente':'Saltar a'}</small>${esc(nextName)} ›</button>`;
    if(had)f.querySelector(`[data-tu="${had}"]`)?.focus({preventScroll:true});
    status();
  }
  function status(){
    const el=$('tu-status');if(!el)return;
    const m=api.active()[s.measureIdx],n=m?.barBeats||m?.beats||4,b=s.isPlaying&&!s.isCountingIn?Math.floor(s.step16/api.step(m))+(m?.barBeats?m.beatOffset||0:0):-1;
    el.innerHTML=!s.isPlaying?(step==='mano'?'':`<span>${step==='oir'?'Suena una vez':lapsNeeded()===1?'1 vuelta lenta':lapsNeeded()+' vueltas seguidas'}</span>`):
      s.isCountingIn?`<strong>${n-s.countInRemaining+1}</strong><span>Prepárate</span>`:
      `<div class="tu-pulse">${Array.from({length:n},(_,k)=>`<i class="${k===b?'on':''}"></i>`).join('')}</div><span>${goal>1?`Vuelta ${Math.min(goal,laps+1)} de ${goal}`:'Sigue el pulso'}</span>`;
  }
  // Cada paso del reloj: solo cambia lo que hace falta
  function tick(force){
    if(!open||last())return;
    const m=api.active()[s.measureIdx];if(!m)return;
    const key=[s.colaPos,s.measureIdx,s.activeEventKey].join('|');
    if(force===true||key!==painted){
      painted=key;now();position();
      if(step==='punteo'&&$('tu-lead-tab')){
        $('tu-lead-tab').innerHTML='<small>Frase · '+(s.measureIdx+1)+' de '+custom.length+'</small><div class="tu-tab">'+tab(m,s.measureIdx,true)+'</div>'+tip(m.coachTip);
      }
      if(step==='notas'&&s.isPlaying&&$('tu-current-note')){
        const current=m.events?.[Number(s.activeEventKey?.split(':')[1])];
        $('tu-current-note').textContent=s.isCountingIn?'Prepara la mano':!current||current.tech==='rest'?'Silencio':current.tech==='mute'?'× Apagado':notesOf(current).map(n=>ord(n.s)+' cuerda · '+(n.f?'traste '+n.f:'al aire')).join(' / ')
      }
      if(step==='notas'&&s.isPlaying)$('tu-tab').innerHTML=tabSvg(part,s.measureIdx);
      if(step==='cambios')root.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('now',s.isPlaying&&+x.dataset.side===s.measureIdx));
    }
    const on=s.isPlaying&&!s.isCountingIn;
    root.querySelectorAll('.tu-strum').forEach(g=>{
      const full=g.parentElement.classList.contains('tu-full-bar');
      const pos=s.step16/api.step(m)+(full?m.beatOffset||0:0);
      const l=g.children,k=on?Math.floor(pos*l.length/(full?m.barBeats:m.beats||4)):-1;
      for(let i=0;i<l.length;i++)l[i].classList.toggle('on',i===k);
    });
    if(force===true||s.isCountingIn||s.step16%api.step(m)===0)status();
  }

  /* ---------- Controles ---------- */
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.part!==undefined){const i=+d.part;return go(i,i<secs().length?(stepsOf(i).find(p=>!doneStep(i,p))||'parte'):'final')}
    if(d.step)return go(part,d.step);
    if(d.item!==undefined)return pick(+d.item);
    if(d.range){
      if(d.range==='all')return setRange(0,bars(part).length-1);
      return setRange(startBar,d.range==='one'?startBar:endBar+1)
    }
    if(d.tu==='hear'){quiet();pause();mark();paint();return sound()}
    if(d.answer)return answer(d.answer);
    if(d.voice){pause();s.voicingMode=lec.voz=d.voice;ev=0;asking=false;arm();save();quiet();return paint()}
    if(d.real!==undefined){pause();asking=false;real=d.real==='1';arm();save();return paint()}
    if(d.speed){s.speedPct=clamp(s.speedPct+ +d.speed,30,100);if(step!=='oir'&&step!=='parte'&&step!=='unir')lec.base=s.speedPct;save();return paintBar()}
    if(d.les){quiet();pause();save();return send({gdLeccion:d.les})}
    switch(d.tu){
      case 'play':toggle();break;
      case 'next':next();break;
      case 'learned':learned();break;
      case 'prev-note':moveNote(-1);root.querySelector('[data-tu="prev-note"]').focus({preventScroll:true});break;
      case 'next-note':moveNote(1);root.querySelector('[data-tu="next-note"]').focus({preventScroll:true});break;
      case 'click':s.metronomeEnabled=lec.click=!s.metronomeEnabled;save();paintBar();break;
      case 'guitar':s.guitarEnabled=lec.guitar=!s.guitarEnabled;if(!s.guitarEnabled)audio.silence();save();paintBar();break;
      // Avanzado parte con lo mismo que estabas practicando
      case 'avanzado':{
        const queue=last()?whole():step==='parte'?range():api.tramos(sec().id),all=last(),bpm=last()||step==='oir'?0:s.speedPct;
        close();api.mode('avanzado',{queue,whole:all,speed:bpm});break
      }
      case 'whole':close();api.mode('avanzado',{queue:whole(),whole:true});break;
      case 'about':if(s.isPlaying)stop();api.about();break;
      case 'exit':close();send('gd-salir');break;
    }
  });
  root.addEventListener('change',e=>{
    const t=e.target;
    if(t.dataset.bound){
      const from=t.dataset.bound==='Desde',n=+t.value;
      setRange(from?n:Math.min(n,startBar),from?Math.max(n,endBar):n);
      root.querySelector('[data-bound="'+t.dataset.bound+'"]')?.focus({preventScroll:true})
    }
    if(t.dataset.tu==='join'){pause();asking=false;join=t.checked;arm();save();paint()}
  });
  document.addEventListener('keydown',e=>{
    if(!open||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return;
    if(e.target.closest?.('input,select,textarea'))return;
    if(e.key==='Escape'){e.preventDefault();if(s.isPlaying)stop();else root.querySelector('[data-tu=exit]').click();return}
    if(e.code==='Space'&&!e.target.closest?.('button,input,summary')){e.preventDefault();if(!asking&&!last())toggle()}
    else if(step==='notas'&&!asking&&(e.code==='ArrowRight'||e.code==='ArrowLeft')){e.preventDefault();moveNote(e.code==='ArrowRight'?1:-1)}
  });
  return {get open(){return open},get custom(){return open?custom:null},show,close,halt,lap,tick,draw(){if(open)tick(true)},
    changed(){if(open){agrupar();read();go(lec.part??0,lec.step||'oir')}}};
}
