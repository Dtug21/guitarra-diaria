/* Lección guiada: enseña cada parte de la canción paso a paso.
   Usa el mismo reloj, sonido, digitaciones y tablaturas del estudio. */
function montarLeccion(api){
  const {state:s,song,measures,tramos,queue,play,pause,speed,voicing,name,svg,tab,practices,practiceName,audio,notify}=api;
  const {esc,put,current}=Ruta;
  const params=new URLSearchParams(location.search),embedded=parent!==window&&params.has('mode');
  const $=id=>document.getElementById(id);
  const send=msg=>{if(embedded)parent.postMessage(msg,location.origin==='null'?'*':location.origin)};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+n)?Math.round(+n):a));
  const DEDO={1:'Índice',2:'Medio',3:'Anular',4:'Meñique',T:'Pulgar',P:'Pulgar'};
  const META=80; // desde esta velocidad la parte cuenta como aprendida
  const PASOS={
    oir:['Escucha','Conócela de oído'],
    mano:['Acordes','Arma los acordes'],
    ritmo:['Ritmo','La mano derecha sola'],
    cambios:['Cambios','De un acorde al otro'],
    notas:['Notas','Compás por compás'],
    parte:['Completa','Toda la parte'],
    unir:['Unir','Júntala con la anterior']
  };

  let open=false,custom=null,snap=null,lec=null;
  let part=0,step='oir',item=0,ev=0,block=-1,join=false,real=false;   // dónde estoy
  let laps=0,goal=0,asking=false,painted='',timers=[];

  /* ---------- Datos de la canción ---------- */
  const secs=()=>song().sections;
  const sec=(i=part)=>secs()[i];
  const label=(i=part)=>sec(i).name.replace(/^\d+\.\s*/,'');
  const last=()=>part>=secs().length;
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
    let cells=[],beats=0;
    for(const m of b.ms){
      const g=(m.strum||'↓').trim().split(/\s+/),n=(m.beats||4)*4,row=Array(n).fill('·');
      if(n%g.length===0)g.forEach((x,k)=>row[k*n/g.length]=x);else row[0]=g[0];
      cells.push(...row);beats+=m.beats||4;
    }
    let per=4;
    while(per>1&&cells.every((x,k)=>k%2===0||x==='·')){cells=cells.filter((_,k)=>k%2===0);per/=2}
    return {strum:cells.join(' '),beats,per,chord:b.ms[0].chord};
  }
  const patterns=i=>uniq(bars(i).filter(b=>!b.tab&&voicing(b.ms[0].chord)).map(pattern),p=>p.beats+'|'+p.strum).sort((a,b)=>b.veces-a.veces);
  function pairs(i){
    const l=measures(sec(i),false).map(m=>m.chord).filter(k=>k&&voicing(k)),out=[];
    for(let k=1;k<l.length;k++)if(l[k]!==l[k-1])out.push({a:l[k-1],b:l[k]});
    return uniq(out,p=>p.a+'>'+p.b).sort((a,b)=>b.veces-a.veces);
  }
  const eventsOf=m=>(m.events||[]).map((e,k)=>({e,k})).filter(x=>x.e.tech!=='rest'&&notesOf(x.e).length);
  const notesOf=e=>s.voicingMode==='beg'&&e.begNotes?e.begNotes:e.notes||[];
  // La parte que suena justo antes en la canción
  function before(i){
    const seq=(song().form||secs().map(x=>x.id)).flatMap(tramos);
    const k=seq.findIndex((t,n)=>n&&t.i===i&&seq[n-1].i!==i);
    return k>0?seq[k-1].i:-1;
  }
  function stepsOf(i){
    const out=['oir'];
    if(measures(sec(i),true).length)out.push('notas');
    if(chordsOf(i).length){out.push('mano','ritmo');if(pairs(i).length)out.push('cambios')}
    out.push('parte');
    if(before(i)>=0)out.push('unir');
    return out;
  }
  function itemsOf(i,p){
    if(p==='mano')return chordsOf(i).map(k=>({key:'m:'+k,chord:k}));
    if(p==='ritmo')return patterns(i).map(x=>({...x,key:'r:'+x.beats+'|'+x.strum}));
    if(p==='cambios')return pairs(i).map(x=>({...x,key:'c:'+x.a+'>'+x.b}));
    if(p==='notas')return measures(sec(i),true).map((m,k)=>({m,k,key:'n:'+sec(i).id+':'+k}));
    return [{key:p[0]+':'+sec(i).id}];
  }

  /* ---------- Avance: vive dentro del ensayo de cada canción ---------- */
  const known=key=>!!lec.ok[key];
  const best=i=>lec.vel[sec(i).id]||0;
  const doneStep=(i,p)=>p==='parte'?best(i)>=META:itemsOf(i,p).every(x=>known(x.key));
  const progress=i=>{const l=stepsOf(i);return l.filter(p=>doneStep(i,p)).length/l.length};
  function save(){
    lec.part=part;lec.step=step;
    try{put(s.songId,{leccion:lec},true)}catch{notify('No pude guardar tu avance. Revisa el espacio del dispositivo.')}
  }
  function read(){
    const l=current(s.songId)?.leccion||{};
    lec={ok:{},vel:{},base:55,click:true,guitar:true,...l};
    if(!lec.ok||typeof lec.ok!=='object')lec.ok={};
    if(!lec.vel||typeof lec.vel!=='object')lec.vel={};
  }
  const firstUndone=(i,p)=>Math.max(0,itemsOf(i,p).findIndex(x=>!known(x.key)));

  /* ---------- Entrar y salir ---------- */
  const keys=['colaPos','completa','sectionIndex','hybridPlayTarget','measureIdx','loopStart','loopEnd','speedPct','metronomeEnabled','guitarEnabled','countInEnabled','autoSpeedEnabled','voicingMode'];
  function show(){
    if(open||!secs()?.length)return;
    pause(false);
    snap={song:s.songId,cola:s.cola.slice()};keys.forEach(k=>snap[k]=s[k]);
    open=true;s.leccion=true;read();
    s.metronomeEnabled=lec.click!==false;s.guitarEnabled=lec.guitar!==false;s.countInEnabled=true;s.autoSpeedEnabled=false;
    s.voicingMode=lec.voz||s.voicingMode;
    part=clamp(lec.part??0,0,secs().length);
    if(!last()&&!stepsOf(part).includes(lec.step))lec.step='oir';
    root.hidden=false;document.documentElement.classList.add('tu-open');
    go(part,lec.step||'oir');
  }
  function close(){
    if(!open)return;
    quiet();pause(false);save();
    open=false;s.leccion=false;custom=null;asking=false;
    root.hidden=true;document.documentElement.classList.remove('tu-open');
    if(snap&&snap.song===s.songId){s.cola=snap.cola;keys.forEach(k=>s[k]=snap[k])}
    s.step16=0;s.activeEventKey=null;s.activeFretNotes=[];
    api.sync({metronome:s.metronomeEnabled,guitar:s.guitarEnabled,countin:s.countInEnabled,autospeed:s.autoSpeedEnabled});
    api.setVoice(s.voicingMode);speed();api.refresh();
  }
  function quiet(){timers.forEach(clearTimeout);timers=[];root.querySelectorAll('.tu-sounding').forEach(x=>x.classList.remove('tu-sounding'))}

  /* ---------- Moverse por la lección ---------- */
  function go(i,p){
    quiet();pause(false);asking=false;laps=0;
    part=clamp(i,0,secs().length);
    if(last()){step='final';custom=null;save();return paint()}
    step=stepsOf(part).includes(p)?p:'oir';
    item=firstUndone(part,step);ev=0;block=-1;join=false;real=false;
    s.speedPct=step==='oir'?100:step==='parte'||step==='unir'?Math.min(100,(best(part)||Math.min(lec.base,65)-5)+5):clamp(lec.base,30,100);
    arm();save();paint();
    $('tu-main').scrollTop=0;
  }
  function next(){
    const l=stepsOf(part),k=l.indexOf(step);
    if(k<l.length-1)return go(part,l[k+1]);
    const n=part+1;
    go(n,n<secs().length?(stepsOf(n).find(p=>!doneStep(n,p))||'oir'):'final');
  }
  // Deja listo en el reloj lo que se va a repetir
  function arm(){
    custom=null;s.cola=[];s.completa=false;s.sectionIndex=part;s.step16=0;s.measureIdx=0;s.loopCount=0;s.activeEventKey=null;s.activeFretNotes=[];
    const x=itemsOf(part,step)[item];
    if(step==='mano'){custom=[{num:1,chord:x.chord,beats:4,strum:'↓'}];return}
    if(step==='ritmo'){custom=[{num:1,chord:x.chord,beats:x.beats,strum:x.strum}];return}
    if(step==='cambios'){
      const p=real?patterns(part)[0]:null,beats=p?.beats||patterns(part)[0]?.beats||4,strum=p?.strum||'↓';
      custom=[x.a,x.b].map((chord,k)=>({num:k+1,chord,beats,strum}));return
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
    return toQueue(block>=0?l.slice(block*4,block*4+4):l);
  }
  // En «Notas» la tablatura señala la nota elegida mientras no suena
  function mark(){
    const m=measures(sec(),true)[item],x=eventsOf(m)[ev];
    s.measureIdx=item;s.activeEventKey=x?item+':'+x.k:null;
  }
  function lapsNeeded(){
    if(step==='oir')return 1;
    if(step==='ritmo'||step==='cambios'||step==='notas')return 4;
    const t=seconds(step==='unir'?[...bars(before(part)).slice(-2),...bars(part).slice(0,2)]:block>=0?bars(part).slice(block*4,block*4+4):bars(part));
    return t>50?1:t>25?2:3;
  }

  /* ---------- Tocar ---------- */
  function toggle(){
    if(s.isPlaying)return stop();
    quiet();
    if(step==='mano')return spell();
    asking=false;laps=0;goal=lapsNeeded();
    arm();play();paint();
  }
  function stop(){pause(false);if(step==='notas')mark();paint()}
  // Vuelta terminada. Devuelve true cuando la serie se acaba
  function lap(){
    laps++;
    if(laps<goal){paintBar();return false}
    pause(false);
    if(step==='oir'){lec.ok[itemsOf(part,'oir')[0].key]=1;save()}else asking=true;
    if(step==='notas')mark();
    paint();return true
  }
  function answer(r){
    asking=false;
    if(step==='parte'||step==='unir'){
      const whole=step==='unir'||block<0;
      if(r==='ok'){
        if(step==='unir')lec.ok[itemsOf(part,'unir')[0].key]=1;
        else if(whole){
          lec.vel[sec().id]=Math.max(best(part),s.speedPct);
          if(s.speedPct>=100){s.mastered[s.songId+':'+sec().id]=true;api.saveMastery()}
        }
        s.speedPct=Math.min(100,s.speedPct+5);
      }else if(r==='no')s.speedPct=Math.max(30,s.speedPct-5);
      save();return paint();
    }
    if(r==='no')s.speedPct=Math.max(30,s.speedPct-10);
    if(r==='ok')return learned();
    toggle();
  }
  function learned(){
    const l=itemsOf(part,step);lec.ok[l[item].key]=1;
    const k=l.findIndex((x,n)=>n>item&&!known(x.key)),any=l.findIndex(x=>!known(x.key));
    if(k>=0||any>=0)pick(k>=0?k:any);else{save();paint()}
  }
  function pick(k){quiet();pause(false);asking=false;item=k;ev=0;real=false;laps=0;if(!k)join=false;arm();save();paint()}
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
  function moveNote(d){
    const n=eventsOf(measures(sec(),true)[item]).length;if(!n)return;
    if(s.isPlaying)pause(false);
    asking=false;ev=(ev+d+n)%n;mark();paint();sound();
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
  const COUNT={1:[''],2:['','y'],4:['','e','y','a']};
  function cells(p){
    const per=p.per||p.strum.split(' ').length/p.beats;
    return `<div class="tu-strum" style="--n:${p.strum.split(' ').length};--per:${per}">${p.strum.split(' ').map((x,k)=>`<div class="${x==='·'?'rest':''}${k%per===0?' beat':''}" data-cell="${k}"><b>${x==='·'?'':x==='X'?'✕':x}</b><small>${k%per===0?k/per+1:COUNT[per]?.[k%per]||''}</small></div>`).join('')}</div>`;
  }
  // Solo para lo que está sonando: el rasgueo escrito en ese compás de acordes
  function liveCells(m){
    const g=(m.strum||'↓').trim().split(/\s+/),n=(m.beats||4)*4;
    return cells(pattern({ms:[{...m,strum:n%g.length?g[0]:g.join(' ')}]}));
  }
  const usesPick=x=>(x.tabMeasures||[]).some(m=>(m.events||[]).some(e=>e.pick));
  const RIGHT={6:'pulgar',5:'pulgar',4:'pulgar',3:'índice',2:'medio',1:'anular'};
  function rightHand(e,n){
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

  /* ---------- Pantalla ---------- */
  const root=document.createElement('section');root.id='leccion';root.hidden=true;root.setAttribute('aria-label','Lección guiada');document.body.append(root);
  root.innerHTML=`<header class="tu-head"><button data-tu="exit" aria-label="Volver a canciones">‹ <span>Biblioteca</span></button><div class="tu-title"><h1 id="tu-title"></h1><small id="tu-artist"></small></div><button data-tu="ensayo">Vista de ensayo</button><button data-tu="board">Tablero</button></header>
  <div class="tu-body"><nav class="tu-parts" id="tu-parts" aria-label="Partes de la canción"></nav><main id="tu-main" class="tu-main"></main></div>
  <footer class="tu-foot" id="tu-foot"></footer>`;

  const diagram=(k,size='large')=>`<figure class="tu-chord"><figcaption>${esc(name(k))}</figcaption>${svg(voicing(k),size)}</figure>`;
  const chips=(l,text)=>l.length<2?'':`<div class="tu-chips" role="group" aria-label="Elegir ejercicio">${l.map((x,k)=>`<button data-item="${k}" class="${k===item?'on':''}${known(x.key)?' ok':''}" ${k===item?'aria-current="true"':''}>${text(x,k)}${known(x.key)?' <i aria-label="listo">✓</i>':''}</button>`).join('')}</div>`;
  const list=l=>`<ol class="tu-do">${l.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  const tip=t=>t?`<p class="tu-tip">${esc(t)}</p>`:'';
  function tabSvg(i,k,current=true){
    const m=measures(sec(i),true)[k],box=tab(sec(i),m,k,{actual:true,k:0,i},current).querySelector('svg');
    return box?`<div class="tu-tab">${box.outerHTML}</div>`:'';
  }
  const easy=()=>chordsOf(part).some(k=>JSON.stringify(voicing(k,'beg')?.frets)!==JSON.stringify(voicing(k,'orig')?.frets));

  const VIEW={
    oir(){
      const form=song().form||[],n=form.filter(x=>(Array.isArray(x)?x[0]:x)===sec().id).length,l=bars(part),c=chordsOf(part);
      return `<p class="tu-lead">${esc(sec().description||sec().subtitle||'')}</p>
      <dl class="tu-facts"><div><dt>Compás</dt><dd>${esc(sec().meterLabel||l[0]?.ms[0].meter||'4/4')}</dd></div><div><dt>Largo</dt><dd>${l.length} ${l.length===1?'compás':'compases'}</dd></div>${n?`<div><dt>En la canción</dt><dd>${n===1?'Suena una vez':'Suena '+n+' veces'}</dd></div>`:''}${song().capo?`<div><dt>Cejillo</dt><dd>Traste ${song().capo}</dd></div>`:''}${c.length?`<div class="wide"><dt>Acordes</dt><dd>${c.map(k=>esc(name(k))).join(' · ')}</dd></div>`:''}</dl>
      ${list(['Aprieta <b>Escuchar</b> y deja las manos quietas.','Marca el pulso con el pie y mira cuándo cambia.','Tararéala una vez. Si la tienes en el oído, tus manos sabrán a dónde ir.'])}
      <section class="tu-now" id="tu-now"></section>`;
    },
    mano(){
      const l=itemsOf(part,'mano'),k=l[item].chord,v=voicing(k);
      return chips(l,x=>esc(name(x.chord)))+
      `<div class="tu-two"><div class="tu-card tu-big">${diagram(k)}${easy()?`<div class="tu-seg" role="group" aria-label="Versión"><button data-voice="beg" class="${s.voicingMode==='beg'?'on':''}">Fácil</button><button data-voice="orig" class="${s.voicingMode==='orig'?'on':''}">Original</button></div>`:''}</div>
      <div><h3>Pon los dedos en este orden</h3><ul class="tu-fingers">${fingersOf(v).map(x=>`<li><i>${x.d==='P'?'T':x.d}</i><span><b>${DEDO[x.d]}</b>${x.text}</span></li>`).join('')||'<li><span>No hay que pisar ninguna cuerda.</span></li>'}</ul>
      <h3>Revisa cuerda por cuerda</h3><div class="tu-strings">${v.frets.map((f,n)=>`<div class="tu-string${f<0?' muted':''}" data-k="${n}"><b>${ord(6-n)}</b><small>${f<0?'No suena':f===0?'Al aire':'Traste '+f}</small></div>`).join('')}</div></div></div>
      ${tip(chordTip(v))}${v.note?tip(v.note):''}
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
      const card=x?`<div class="tu-note"><button data-tu="prev-note" aria-label="Nota anterior">‹</button><div aria-live="polite"><small>Nota ${ev+1} de ${es.length} · ${beatName(x.e.beat,m)}</small>${notesOf(x.e).map(n=>`<strong>${ord(n.s)} cuerda, ${n.f?'traste '+n.f:'al aire'}</strong>${n.f&&DEDO[n.finger]?`<span><i>${n.finger}</i>${DEDO[n.finger]}</span>`:''}`).join('')}<p>${rightHand(x.e,notesOf(x.e))}${TECH[x.e.tech]?' '+TECH[x.e.tech]:''}</p></div><button data-tu="next-note" aria-label="Nota siguiente">›</button></div>`:'<p class="tu-tip">Este compás es silencio: solo cuenta.</p>';
      return chips(l,p=>'Compás '+(p.m.num??p.k+1))+
      `<div class="tu-card tu-tabcard"><div id="tu-tab">${tabSvg(part,item)}</div>${card}</div>${tip(m.coachTip)}
      ${item?`<label class="tu-check"><input type="checkbox" data-tu="join" ${join?'checked':''}> Tocarlo unido al compás anterior</label>`:''}
      ${list(['Avanza con las flechas y toca cada nota hasta encontrarla sin buscar.','Aprieta <b>Practicar</b>: el compás se repite lento cuatro veces.','Cuando salga, únelo al compás anterior.'])}`;
    },
    parte(){
      const n=Math.ceil(bars(part).length/4),b=best(part),les=practices(sec(),song().chords).slice(0,2);
      return `<div class="tu-goal"><div><span>Tu mejor velocidad limpia</span><b>${b?b+' %':'Todavía nada'}</b></div><div class="tu-meter" role="img" aria-label="${b} por ciento de la velocidad original"><i style="width:${b}%"></i><em style="left:${META}%"></em></div><small>${b>=100?'La tocas a velocidad original.':b>=META?'Parte aprendida. Sigue hasta el 100 % cuando quieras.':`Llega limpio al ${META} % para darla por aprendida.`}</small></div>
      ${n>1&&bars(part).length>5?`<div class="tu-chips" role="group" aria-label="Elegir tramo"><button data-block="-1" class="${block<0?'on':''}">Toda</button>${Array.from({length:n},(_,k)=>`<button data-block="${k}" class="${k===block?'on':''}">${k*4+1} a ${Math.min(bars(part).length,k*4+4)}</button>`).join('')}</div>`:''}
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
      const l=secs().map((x,i)=>({x,i,b:best(i)})),ready=l.filter(x=>x.b>=META).length;
      return `<p class="tu-lead">${ready===l.length?'Tienes todas las partes. Ahora tócala de principio a fin sin detenerte.':`Llevas ${ready} de ${l.length} partes aprendidas. Puedes tocarla completa igual y descubrir qué parte necesita más trabajo.`}</p>
      <ul class="tu-sum">${l.map(({x,i,b})=>`<li><button data-part="${i}"><span>${esc(label(i))}</span><div class="tu-meter"><i style="width:${b}%"></i></div><b>${b?b+' %':'Sin tocar'}</b></button></li>`).join('')}</ul>`;
    }
  };

  // Lo que suena ahora y lo que viene
  function now(){
    const box=$('tu-now');if(!box)return;
    const q=s.cola[s.colaPos];if(!q)return;
    const flat=s.cola.flatMap((t,k)=>measures(sec(t.i),t.tab).slice(t.a,t.b+1).map((m,n)=>({t,k,j:t.a+n,m})));
    const at=Math.max(0,flat.findIndex(x=>x.k===s.colaPos&&x.j===s.measureIdx)),a=flat[at],b=flat[(at+1)%flat.length];
    const face=(x,cur)=>x.t.tab?tabSvg(x.t.i,x.j,cur):voicing(x.m.chord)?diagram(x.m.chord,cur?'large':'small'):`<p>${esc(x.m.chord||'Silencio')}</p>`;
    const names=x=>x.t.tab?'Compás '+(x.m.num??x.j+1):esc(name(x.m.chord)||'–');
    const from=Math.max(0,Math.min(at-1,flat.length-8));
    box.innerHTML=`<div class="tu-line" aria-hidden="true">${flat.slice(from,from+8).map((x,k)=>`<span class="${from+k===at?'on':''}${from+k&&flat[from+k-1].t.i!==x.t.i?' edge':''}">${names(x)}</span>`).join('')}</div>
    <div class="tu-stage${a.t.tab?' tab':''}"><div class="tu-card tu-big now"><small>Ahora${step==='unir'?' · '+esc(label(a.t.i)):''}</small>${face(a,true)}</div><div class="tu-card tu-big"><small>Después${step==='unir'?' · '+esc(label(b.t.i)):''}</small>${face(b,false)}</div></div>
    ${a.t.tab?(a.m.coachTip?tip(a.m.coachTip):''):`<div class="tu-card">${liveCells(a.m)}</div>`}`;
  }

  function paintParts(){
    $('tu-parts').innerHTML=secs().map((x,i)=>{
      const p=progress(i);
      return `<button data-part="${i}" class="${i===part?'on':''}${p===1?' ok':''}" ${i===part?'aria-current="true"':''}><i style="--p:${Math.round(p*100)}%"><b>${p===1?'✓':i+1}</b></i><span>${esc(label(i))}<small>${p===1?'Aprendida':p?Math.round(p*100)+' %':'Por empezar'}</small></span></button>`
    }).join('')+`<button data-part="${secs().length}" class="${last()?'on':''}"><i style="--p:0%"><b>★</b></i><span>Canción completa<small>De principio a fin</small></span></button>`;
    const on=$('tu-parts').querySelector('.on');
    if(on){const n=$('tu-parts');n.scrollLeft=on.offsetLeft-(n.clientWidth-on.offsetWidth)/2;n.scrollTop=on.offsetTop-(n.clientHeight-on.offsetHeight)/2}
  }
  function paint(){
    if(!open)return;
    painted='';root.classList.toggle('playing',s.isPlaying);
    const meta=Ruta.list().find(a=>a.id===s.songId);
    $('tu-title').textContent=meta?.title||song().title;$('tu-artist').textContent=[meta?.artist||song().artist,meta?.version].filter(Boolean).join(' · ');
    paintParts();
    const main=$('tu-main'),keep=main.scrollTop;
    if(last())main.innerHTML=`<h2>Canción completa</h2>${VIEW.final()}`;
    else{
      const l=stepsOf(part);
      main.innerHTML=`<p class="tu-where">Parte ${part+1} de ${secs().length}</p><h2>${esc(label())}</h2>
      <div class="tu-steps" role="group" aria-label="Pasos">${l.map((p,k)=>`<button data-step="${p}" class="${p===step?'on':''}${doneStep(part,p)?' ok':''}" ${p===step?'aria-current="step"':''}><i>${doneStep(part,p)?'✓':k+1}</i>${PASOS[p][0]}</button>`).join('')}</div>
      <h3 class="tu-step">${PASOS[step][1]}</h3>${VIEW[step]()}`;
    }
    main.scrollTop=keep;
    const on=main.querySelector('.tu-steps .on');if(on)on.parentNode.scrollLeft=on.offsetLeft-60;
    paintBar();tick(true);
  }
  function paintBar(){
    const f=$('tu-foot'),had=document.activeElement?.closest?.('#tu-foot')&&document.activeElement.dataset.tu;
    if(last()){f.innerHTML='<button class="tu-play" data-tu="whole">▶ Tocar la canción completa</button>';return}
    if(asking){
      f.innerHTML=`<p class="tu-ask" role="status"><b>¿Cómo salió?</b><small>${step==='parte'?'Limpia: subes 5 %. Me perdí: bajas 5 %.':'Sé honesto: repetir lento también es avanzar.'}</small></p><div class="tu-answers"><button data-answer="no">Me perdí</button><button data-answer="again">Casi, otra vez</button><button class="main" data-answer="ok">Salió limpia</button></div>`;
      f.querySelector('.main').focus({preventScroll:true});return
    }
    const l=stepsOf(part),k=l.indexOf(step),p=s.isPlaying,verb=step==='oir'?'Escuchar':step==='mano'?'Oír el acorde':'Practicar',done=doneStep(part,step);
    const nextName=k<l.length-1?PASOS[l[k+1]][0]:part+1<secs().length?label(part+1):'Canción completa';
    f.innerHTML=`<button class="tu-play" data-tu="play" aria-pressed="${p}">${p?'❚❚ Pausar':'▶ '+verb}</button>
    <div class="tu-status" id="tu-status" role="status"></div>
    ${step==='mano'?'':`<div class="tu-speed"><button data-speed="-5" aria-label="Más lento">−</button><span><b>${s.speedPct} %</b><small>${api.bpm()} bpm</small></span><button data-speed="5" aria-label="Más rápido">+</button></div>
    <div class="tu-toggles"><button data-tu="click" aria-pressed="${s.metronomeEnabled}">Clic</button><button data-tu="guitar" aria-pressed="${s.guitarEnabled}">Guitarra guía</button></div>`}
    <button class="tu-next${done?' main':''}" data-tu="next"><small>${done?'Siguiente':'Saltar a'}</small>${esc(nextName)} ›</button>`;
    if(had)f.querySelector(`[data-tu="${had}"]`)?.focus({preventScroll:true});
    status();
  }
  function status(){
    const el=$('tu-status');if(!el)return;
    const m=api.active()[s.measureIdx],n=m?.beats||4,b=s.isPlaying&&!s.isCountingIn?Math.floor(s.step16/api.step(m)):-1;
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
      painted=key;now();
      if(step==='notas'&&s.isPlaying)$('tu-tab').innerHTML=tabSvg(part,s.measureIdx);
      if(step==='cambios')root.querySelectorAll('[data-side]').forEach(x=>x.classList.toggle('now',s.isPlaying&&+x.dataset.side===s.measureIdx));
    }
    const on=s.isPlaying&&!s.isCountingIn;
    root.querySelectorAll('.tu-strum').forEach(g=>{
      const l=g.children,k=on?Math.floor(s.step16*l.length/(api.step(m)*(m.beats||4))):-1;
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
    if(d.block!==undefined){pause(false);asking=false;block=+d.block;arm();return paint()}
    if(d.answer)return answer(d.answer);
    if(d.voice){s.voicingMode=lec.voz=d.voice;save();quiet();return paint()}
    if(d.real!==undefined){pause(false);asking=false;real=d.real==='1';arm();return paint()}
    if(d.speed){s.speedPct=clamp(s.speedPct+ +d.speed,30,100);if(step!=='oir'&&step!=='parte'&&step!=='unir')lec.base=s.speedPct;save();return paintBar()}
    if(d.les){close();return send({gdLeccion:d.les})}
    switch(d.tu){
      case 'play':toggle();break;
      case 'next':next();break;
      case 'learned':learned();break;
      case 'prev-note':moveNote(-1);root.querySelector('[data-tu="prev-note"]').focus({preventScroll:true});break;
      case 'next-note':moveNote(1);root.querySelector('[data-tu="next-note"]').focus({preventScroll:true});break;
      case 'click':s.metronomeEnabled=lec.click=!s.metronomeEnabled;save();paintBar();break;
      case 'guitar':s.guitarEnabled=lec.guitar=!s.guitarEnabled;if(!s.guitarEnabled)audio.silence();save();paintBar();break;
      case 'board':close();break;
      case 'ensayo':close();api.rehearse();break;
      case 'whole':close();queue((song().form||secs().map(x=>x.id)).flatMap(tramos),true);api.rehearse();break;
      case 'exit':close();if(embedded)$('btn-salir').click();break;
    }
  });
  root.addEventListener('change',e=>{if(e.target.dataset.tu==='join'){pause(false);asking=false;join=e.target.checked;arm();paint()}});
  document.addEventListener('keydown',e=>{
    if(!open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Space'&&!e.target.closest?.('button,input')){e.preventDefault();if(!asking&&!last())toggle()}
    else if(step==='notas'&&!asking&&(e.code==='ArrowRight'||e.code==='ArrowLeft')){e.preventDefault();moveNote(e.code==='ArrowRight'?1:-1)}
  });
  // Entradas: el tablero y la vista de ensayo
  const enter=document.createElement('button');enter.className='en-enter tu-enter';enter.type='button';enter.textContent='Lección guiada';enter.onclick=show;
  const entradas=document.createElement('div');entradas.className='tu-entradas';$('btn-completa').before(entradas);
  entradas.append(document.querySelector('.en-enter'),enter,$('btn-completa'));
  document.addEventListener('click',e=>{if(embedded&&e.target.closest?.('#ensayo [data-do="details"]'))show()});
  if(!embedded)root.querySelector('[data-tu="exit"]').hidden=true;
  if(embedded&&params.get('mode')==='detalle'&&s.songId!=='plantilla-base-vacia')show();

  return {get open(){return open},get custom(){return open?custom:null},show,close,lap,tick,draw(){if(open)tick(true)},
    changed(){if(open){snap=null;read();go(lec.part??0,lec.step||'oir')}}};
}
