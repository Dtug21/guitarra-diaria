/* Púa · catálogo de canciones y registro local, compartidos por la app y el estudio. */
const Ruta = (()=>{
  const key='gd-ensayo-1', aux=['guitarlab_state_v2','guitarlab_custom_songs_v2','guitarlab_letras','guitarlab_vista','guitarlab_zoom','guitarlab_telepronter','guitarlab_anclado'];
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(k,def){try{return JSON.parse(localStorage.getItem(k))??def}catch{return def}}
  // Respetar los enlaces guardados sin borrar el historial de cada edición.
  const redirects=new Map([
      ['deja-volar','volar-jara']
  ]);
  const songId=id=>redirects.get(id)||id;
  const data=()=>{const d=read(key,{});return {modo:['simple','avanzado'].includes(d.modo)?d.modo:'',goal:typeof d.goal==='string'?songId(d.goal):'',songs:d.songs&&typeof d.songs==='object'&&!Array.isArray(d.songs)?d.songs:{}}};
  const current=(id=data().goal)=>data().songs['s:'+id]||{};
  function put(id,patch,focus=false){
    const d=data(),k='s:'+id;if(focus)d.goal=id;
    d.songs[k]={...d.songs[k],...patch};
    localStorage.setItem(key,JSON.stringify(d));
  }
  // El último modo elegido vale para todas las canciones
  function setMode(modo){const d=data();if(d.modo===modo)return;d.modo=modo;try{localStorage.setItem(key,JSON.stringify(d))}catch{}}
  // Canciones propias en JSON: se revisan antes de guardar y antes de abrir
  function songError(x){
    const num=Number.isFinite,text=v=>typeof v==='string'&&v.trim();
    if(!x||typeof x!=='object'||Array.isArray(x))return 'El archivo no tiene una canción.';
    if(!text(x.id)||!/^[\w.-]+$/.test(x.id))return 'Falta "id" (letras, números y guiones).';
    if(!text(x.title))return 'Falta "title", el nombre de la canción.';
    if(/[<>]/.test(JSON.stringify(x).replaceAll('->','')))return 'La canción tiene los signos < o >, que no se permiten.';
    if(!Array.isArray(x.sections)||!x.sections.length)return 'Falta "sections" con al menos una parte.';
    for(const [k,c] of Object.entries(x.chords||{}))for(const v of [c?.orig,c?.beg])if(v!==undefined||!c?.orig)
      if(!Array.isArray(v?.frets)||v.frets.length!==6||!v.frets.every(num)||!Array.isArray(v.fingers))return 'El acorde "'+k+'" necesita "orig" con 6 trastes y 6 dedos.';
    const ids=new Set();
    for(const [n,p] of x.sections.entries()){
      const at='La parte '+(n+1),t=p?.tabMeasures,c=p?.chordMeasures;
      if(!text(p?.id)||ids.has(p.id))return at+' necesita un "id" propio.';ids.add(p.id);
      if(!text(p.name))return at+' necesita "name".';
      if(!num(p.baseBpm)||p.baseBpm<20)return at+' necesita "baseBpm".';
      if(!['tab','chords','hybrid'].includes(p.type))return at+' necesita "type": tab, chords o hybrid.';
      if(p.type!=='chords'&&!(Array.isArray(t)&&t.length))return at+' no tiene "tabMeasures".';
      if(p.type!=='tab'&&!(Array.isArray(c)&&c.length))return at+' no tiene "chordMeasures".';
      for(const m of [...(t||[]),...(c||[])])if(!num(m?.beats)||m.beats<=0||m.beats>16)return at+' tiene un compás sin "beats".';
      for(const m of t||[])if(!Array.isArray(m.events)||!m.events.every(e=>num(e?.beat)&&num(e.dur)&&(e.notes||[]).every(q=>q.s>=1&&q.s<=6&&num(q.f)&&q.f>=0&&q.f<=24)))return at+' tiene notas incompletas en la tablatura.';
      for(const m of c||[])if(!text(m.chord)||m.strum!==undefined&&typeof m.strum!=='string')return at+' tiene un compás sin "chord".';
    }
    if(x.form&&!(Array.isArray(x.form)&&x.form.every(f=>ids.has(Array.isArray(f)?f[0]:f))))return '"form" nombra una parte que no existe.';
    return ''
  }
  const customSongs=()=>{const l=read(aux[1],[]);return Array.isArray(l)?l.filter(x=>!songError(x)):[]};
  // Metadatos de las versiones incluidas. Los compases y el audio siguen en el estudio.
  const albums=[
   ['saturno-pablo-alboran','Saturno','Pablo Alborán','Christianvib',2,0],
   ['la-noche-eterna','La noche eterna','Él Mató a un Policía Motorizado','Daniel Izquierdo',2,1],
   ['oracion-del-remanso','Oración del remanso','Jorge Fandermole','Los Huayra',2,2],
   ['crimen-cerati','Crimen','Gustavo Cerati','',3,3],
   ['puente-cerati','Puente','Gustavo Cerati','D.A.M',3,4],
   ['barro-tal-vez','Barro tal vez','Luis Alberto Spinetta','Marcos Lozano',4,6],
   ['cantata-puentes-amarillos','Cantata de puentes amarillos','Luis Alberto Spinetta','',5,8],
   ['muchacha-ojos-de-papel','Muchacha (ojos de papel)','Almendra','Cancionero',4,5],
   ['durazno-sangrando-dam','Durazno sangrando','Invisible','D.A.M',4,7]
  ].concat(Canciones.catalog,Piezas.catalog).map(([id,title,artist,version,level,art])=>({id,title,artist,version,level,art}));
  function list(){
    const all=new Map(albums.map(a=>[a.id,a]));
    for(const s of customSongs())all.set(s.id,{id:s.id,title:s.title,artist:String(s.artist||'Mi canción'),version:'Propia',level:0,art:9});
    return [...all.values()]
  }
  const rank=['Propia','Muy fácil','Fácil','Intermedia','Difícil','Muy difícil'];
  // Videos externos: técnica, versión original y ukelele
  const references={
    nubecita:{video:'UPbTubQqv4g',tutorial:'c3Q8JI1H3_s',teacher:'Wuicho Kun'},
    'take-on-me':{uke:'FLIpAChjsNg',video:'hyPudrPNSuQ',tutorial:'wNDTpU2k8kI',teacher:'EpicGuitarInstruction',note:'El tutorial está en inglés.'},
    luna:{uke:'QsNeeag5YPo',video:'6W4L2O-JQ-w',tutorial:'pTKa_LxG0Ec',teacher:'Jorge Benavides'},
    'a-primera-vista':{uke:'z2av2nIi1nw',video:'zPZAYgzyJTw',tutorial:'YyIRm4Dh04o',teacher:'D.A.M'},
    'volar-jara':{uke:'Nbma8CDuEkM',video:'16HXNIyMOmo',tutorial:'szgHcdkQDS4',teacher:'Profe Janomarin'},
    luchin:{uke:'VdrbK1k5F-I',video:'EHcnR9J9-rk',tutorial:'mzMVf0F60dQ',teacher:'Entre Guitarras'},
    'todas-las-hojas':{uke:'SHCjKpf0G-A',video:'b-u-bchAnW4',tutorial:'O6ILuZG-F9k',teacher:'D.A.M'}
  };
  const outcomes={clean:'Sin perder el pulso',back:'Volví a entrar',stop:'Tuve que parar',listen:'Solo escuché'};
  const helps=['Diagrama y guía','Acordes y guía','Solo acordes','Solo partes','Solo clic','Sin pistas'];
  function hint(r){
    const a=r.last;
    if(!a)return 'Empieza lento. Sigue el pulso aunque se te escape un cambio.';
    if(a.result==='clean')return r.offer?'Dos pasadas seguidas. Prueba subir al '+r.offer+' % o quitar una ayuda.':'Repite al mismo tempo antes de subir la velocidad.';
    return (a.result==='back'?'Refuerza tu entrada en ':'Practica el enlace hacia ')+a.part+' · '+a.reason.toLowerCase()+'.';
  }
  function stars(i){
    return Array.from({length:55},(_,n)=>`<circle cx="${(n*83+i*93)%480}" cy="${(n*n*11+17*n)%210}" r="${n%7===0?1.7:.8}" fill="#fff" opacity=".65"/>`).join('')
  }
  let serial=0;
  function art(i=0){
    const [sky,glow,sun,land]=[
      ['#29264d','#e67255','#ffce91','#191d39'],['#17163c','#945eb1','#c6d8ff','#151833'],
      ['#106171','#9cdebb','#ffdda6','#093d47'],['#421e3a','#f54d44','#ffbb7b','#28172f'],
      ['#1f3551','#6ba2d9','#fdeda9','#152b45'],['#662f4a','#f59993','#fee9bb','#472641'],
      ['#224438','#9cbe7c','#f4e9ad','#173335'],['#803341','#fb9847','#ffe59d','#5c2333'],
      ['#61512d','#efb940','#fff1ac','#38332f'],['#264168','#73c9c9','#fcdf9b','#183147']
    ][i]||['#264168','#73c9c9','#fcdf9b','#183147'];
    const id='gdArt'+(++serial),x=282+(i*39)%112,y=102+(i%3)*16;
    let shape=`<circle cx="${x}" cy="${y}" r="${i===0?71:56}" fill="${sun}"/>`;
    if(i===0) shape+=`<g transform="translate(282 102) rotate(-23)"><path d="M-63 -32C-224 -27 -198 35 0 35S224 -27 63 -32" fill="none" stroke="${sun}" stroke-width="12"/><path d="M-56 -44C-244 -35 -218 47 0 47S244 -35 56 -44" fill="none" stroke="${sun}" stroke-width="2"/><path d="M-67 -8Q0 6 67 -8M-63 -24Q0 -8 63 -24" fill="none" stroke="${glow}" stroke-width="5" opacity=".5"/></g>`;
    if(i===1)shape+=`<circle cx="${x-24}" cy="${y-14}" r="54" fill="${sky}"/>`;
    if(i===3)shape+=Array.from({length:8},(_,k)=>`<path d="M0 ${y+k*7}H480" stroke="${glow}" stroke-width="${k*.65}"/>`).join('');
    const ridges=[0,1,2,3].map(j=>{
      const pts=Array.from({length:34},(_,k)=>[k*15,Math.round(202+j*26+Math.sin(k*.28+j+i)*23+Math.cos(k*1.9+j*4)*6+Math.cos(k*.56+i)*11)].join(','));
      return `<path d="M${pts.join(' L')} V330H0Z" fill="${land}" opacity="${.38+j*.2}"/>`
    }).join('');
    const bridge=[4,8].includes(i)?`<path d="M0 225L480 198M95 274V100M367 263V83" stroke="${land}" stroke-width="8"/><path d="M0 205Q72 174 95 100Q222 303 367 83Q401 163 480 178" fill="none" stroke="${land}" stroke-width="5"/>`:'';
    return `<svg class="gd-art" aria-hidden="true" viewBox="0 0 480 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".73" stop-color="${glow}"/></linearGradient></defs><rect width="480" height="320" fill="url(#${id})"/>${stars(i)}${shape}${ridges}${bridge}</svg>`
  }
  return {songId,key,aux,read,esc,data,current,put,setMode,songError,customSongs,list,rank,references,outcomes,helps,hint,art};
})();
