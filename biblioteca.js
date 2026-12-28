/* Conecta la escuela con la práctica. El reloj del estudio abona solo reproducción. */
const Biblioteca=(()=>{
  const {list,esc,current,data,rank,outcomes,art,hint}=Ruta;
  let filter='',query='',back=false,request='',flow='detalle',offset=0,focusId='';
  const goal=()=>list().find(a=>a.id===data().goal);
  const stats=r=>r.leccion?.where?[r.leccion.where,r.leccion.ready+' de '+r.leccion.total+' partes aprendidas'].map(esc).join('  ·  '):[r.speed? r.speed+' %':'55 %',r.section||'Primera sesión',r.seconds?fdur(r.seconds)+' aprox.':''].filter(Boolean).map(esc).join('  ·  ');
  const desc=a=>esc([a.artist,a.version].filter(Boolean).join('  ·  '));
  const action=(a,act,txt,cl='')=>`<button class="gd-b ${cl}" data-open="${esc(a.id)}" data-flow="${act}">${txt}</button>`;
  function hero(home){
    const a=goal()||list()[0],r=current(a.id),has=!!goal();
    return `<section class="gd-hero">${art(a.art)}<div><span class="gd-label">${has?'Tu canción objetivo':'Para empezar'}  /  ${rank[a.level]}</span>
    <h2>${esc(a.title)}</h2><p>${desc(a)}</p>
    <div class="gd-strip">${stats(r)}</div>
    ${home||r.last?`<p class="gd-tip">${esc(hint(r))}</p>`:''}
    <div class="gd-line">${action(a,'detalle',r.leccion?'Retomar estudio':'Estudio detallado','main')}${action(a,'continuar','Ensayar')}
    ${home&&!has?'<button class="gd-b" data-a="tab:canciones">Elegir otra</button>':action(a,r.last&&r.last.result!=='clean'?'enlace':'concierto',r.last&&r.last.result!=='clean'?'Practicar enlace':a.id==='deja-volar'?'Tocar el estudio':'Tocar completa')}</div></div></section>`
  }
  function catalog(){
    return hero(false)+`<div class="gd-tools"><h3>Tu biblioteca</h3><input id="gd-search" type="search" placeholder="Buscar canción o artista" aria-label="Buscar canción o artista" value="${esc(query)}">
    <select id="gd-filter" aria-label="Filtrar la biblioteca">${[['','Todos los niveles'],['new','8 arreglos nuevos'],['1','Fáciles'],['3','Intermedias'],['4','Difíciles'],['0','Personales']].map(([id,n])=>`<option value="${id}" ${filter===id?'selected':''}>${n}</option>`).join('')}</select></div><div class="gd-grid" id="gd-list">${rows()}</div>`
  }
  // Las referencias externas no tienen compases ni progreso en Ruta.
  const references=[
    {title:'Nubecita',artist:'Wuicho Kun',video:'UPbTubQqv4g',tutorial:'c3Q8JI1H3_s',teacher:'Wuicho Kun'},
    {title:'Take On Me',artist:'a-ha',version:'MTV Unplugged · Summer Solstice',
      uke:'FLIpAChjsNg',ukeInfo:'Tutorial de Flor Ansaldo',
      video:'hyPudrPNSuQ',tutorial:'wNDTpU2k8kI',teacher:'EpicGuitarInstruction',note:'Guitarra acústica · En inglés'},
    {title:'Luna',artist:'Zoé',version:'MTV Unplugged',
      uke:'QsNeeag5YPo',ukeInfo:'Tutorial de Ukuleleria',
      video:'6W4L2O-JQ-w',tutorial:'pTKa_LxG0Ec',teacher:'Jorge Benavides',note:'Versión Unplugged · Acordes y ritmo'},
    {title:'A primera vista',artist:'Pedro Aznar',
      uke:'z2av2nIi1nw',ukeInfo:'Tutorial de Hernán Miranda',
      video:'zPZAYgzyJTw',tutorial:'YyIRm4Dh04o',teacher:'D.A.M',note:'Versión de Pedro Aznar · Acordes y arpegio'},
    {title:'Deja la vida volar',artist:'Mercedes Sosa y Pedro Aznar',
      uke:'Nbma8CDuEkM',ukeInfo:'Interpretación de Fatima & Ukepop',
      video:'16HXNIyMOmo',tutorial:'szgHcdkQDS4',teacher:'Profe Janomarin',note:'El arreglo puede diferir del dúo.'},
    {title:'Luchín',artist:'Víctor Jara',version:'Audio oficial',
      uke:'VdrbK1k5F-I',ukeInfo:'Versión simplificada de marcealicia',
      video:'EHcnR9J9-rk',tutorial:'mzMVf0F60dQ',teacher:'Entre Guitarras'},
    {title:'Todas las hojas son del viento',artist:'Luis Alberto Spinetta',
      uke:'SHCjKpf0G-A',ukeInfo:'Tutorial de Alejo Ukelele',
      video:'b-u-bchAnW4',tutorial:'O6ILuZG-F9k',teacher:'D.A.M',note:'Acordes, rasgueo y punteo'}
  ];
  function referenceRows(matches){
    const found=references.filter(a=>matches(a.title,a.artist,a.version,a.teacher,a.ukeInfo,a.uke?"ukelele":""));
    if(!found.length)return '';
    const link=(id,label,title)=>`<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer" aria-label="${label} de ${esc(title)} en YouTube">${label}<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9"/></svg></a>`;
    return `<details class="gd-refs" ${query.trim()?'open':''}>
      <summary>Tutoriales de YouTube (${found.length})</summary>
      <p>Practica a tu ritmo con o sin archivo. Los tutoriales se abren en YouTube. Abre un disco para aprender por partes.</p>
      <ol>${found.map(a=>`<li>
        <strong>${esc(a.title)}</strong><small>${desc(a)}</small>
        <small>${a.video?'Guitarra':'Tutorial'} · ${esc(a.teacher)}${a.note?' · '+esc(a.note):''}</small>
        ${a.uke?`<small>Ukelele · ${esc(a.ukeInfo)}</small>`:''}
        <div>${link(a.tutorial,a.video?'Guitarra':'Tutorial',a.title)}${a.uke?link(a.uke,'Ukelele',a.title):''}${a.video?link(a.video,'Referencia',a.title):''}</div>
        <button data-practice="${a.tutorial}" aria-label="Practicar ${esc(a.title)}">Practicar</button>
      </li>`).join('')}</ol></details>`
  }
  function rows(){
    const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const term=norm(query.trim());
    const matches=(...fields)=>norm(fields.join(' ')).includes(term);
    const refs=filter?'':referenceRows(matches);
    const recent=new Set(Canciones.catalog.map(([id])=>id));
    const uke=new Set(Uke.course.filter(x=>recent.has(x.id)).map(x=>x.id));
    const included=a=>filter==='new'?recent.has(a.id):!filter||String(a.level===2?1:a.level===5?4:a.level)===filter;
    const songs=list().filter(a=>included(a)&&matches(a.title,a.artist,a.version,uke.has(a.id)?'ukelele':'')).sort((a,b)=>a.level-b.level).map(a=>{
      const r=current(a.id);
      return `<article class="gd-album"><button class="gd-record" data-flow="detalle" data-open="${esc(a.id)}"><span class="gd-cover">${art(a.art)}<span>${rank[a.level]} ${a.level?a.level+'/5':''}</span><b aria-hidden="true">↗</b></span>
        <strong>${esc(a.title)}</strong><small>${desc(a)}</small>
        <span class="gd-meta">${r.leccion?'Retomar estudio':'Estudiar paso a paso'} <i>→</i></span></button>
        ${uke.has(a.id)?`<button class="gd-b gd-rehearse" data-a="tab:ukelele:${a.id}">Tocar en ukelele</button>`:''}
        ${action(a,'continuar',r.speed?'Ensayar · '+esc(r.speed)+' %':'Ensayar','gd-rehearse')}</article>`
    }).join('')
    return refs+songs||'<p class="sub">No encontré esa versión. Prueba otro nombre o nivel.</p>'
  }
  function open(id,mode,forward=false){
    const a=list().find(x=>x.id===id);if(!a){toast('La versión ya no está en la biblioteca. Elige otra canción.');return}
    if(P&&back){closePlayer();return}
    if(P)closePlayer();
    if(!forward){offset=view==='canciones'?window.scrollY:0;focusId=id}
    if(!['continuar','detalle','concierto','enlace','mesa'].includes(mode))mode='detalle';
    stopSounds();recStop();Met.stop();if(Tn.on)tunerStop();
    request=a.id;flow=mode||'continuar';view='canciones';cTab='est';back=false;
    if(!forward&&window===top){
      const entry={gdStudy:true,id,mode};
      if(history.state?.gdStudy)history.replaceState(entry,'');
      else history.pushState(entry,'')
    }
    render();window.scrollTo(0,0)
  }
  function params(){
    const q=new URLSearchParams({song:request||data().goal||list()[0].id,mode:request?flow:'detalle'});
    return q.toString()
  }
  function leave(fromHistory=false){
    request='';back=false;cTab='rep';view='canciones';render();
    const target=[...document.querySelectorAll('.gd-record')].find(x=>x.dataset.open===focusId);
    target?.focus({preventScroll:true});window.scrollTo(0,offset);
    if(!fromHistory&&history.state?.gdStudy)history.back()
  }
  function resume(){
    const f=document.querySelector('iframe.studio');
    if(!back||!f)return false;
    back=false;f.hidden=false;f.focus();return true
  }
  addEventListener('popstate',e=>{
    if(P||ignorarPop)return;
    if(e.state?.gdStudy&&view==='canciones'&&cTab==='rep')open(e.state.id,e.state.mode,true);
    else if(!e.state?.gdStudy&&view==='canciones'&&cTab==='est')leave(true)
  });
  function report(){
    const songs=list().filter(a=>current(a.id).speed);
    if(!songs.length)return '';
    return `<section class="gd-progress"><h3>Práctica por canción</h3>${songs.map(a=>{
      const r=current(a.id),history=r.log||[],n=history.filter(x=>x.result==='clean').length;
      return `<details><summary>${esc(a.title)} · ${esc(a.version||a.artist)} <span>${n} sin parar · ${r.best?'Mejor '+esc(r.best)+' %':'En estudio'}</span></summary>
      <p>${esc(hint(r))}</p>${history.slice().reverse().slice(0,12).map(x=>`<div class="gd-history"><time>${new Date(x.date).toLocaleDateString('es-CL')}</time><b>${esc(outcomes[x.result])}</b>${esc(x.speed)} % · ${esc(Ruta.helps[x.help])}${x.result==='stop'||x.result==='back'?' · '+esc(x.part)+' · '+esc(x.reason):''}${x.note?' · '+esc(x.note):''}</div>`).join('')}
      ${action(a,'continuar','Retomar','main')}<h4>Comparar tomas</h4>${recHTML('cancion:'+a.id,a.title)}</details>`
    }).join('')}</section>`
  }
  function mount(){
    const app=$('#app');
    if(view==='hoy'&&!Pua.guided())app.insertAdjacentHTML('afterbegin',hero(true));
    if(view==='canciones'&&cTab==='rep'){
      app.insertAdjacentHTML('afterbegin',catalog()+'<h3 class="gd-subtitle">Piezas para practicar</h3>');
      $('#gd-search').oninput=e=>{query=e.target.value;$('#gd-list').innerHTML=rows()};
      $('#gd-filter').value=filter;
      $('#gd-filter').onchange=e=>{filter=e.target.value;$('#gd-list').innerHTML=rows()};

    }
    if(view==='prog'){app.insertAdjacentHTML('afterbegin',report());refreshRec()}
    if(view==='afin'&&goal())app.insertAdjacentHTML('afterbegin',action(goal(),'continuar','← Volver a mi canción','main gd-return'));
    if(view==='hoy'||view==='canciones')document.querySelector('.top .sub')?.classList.add('gd-responsive');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open]');if(b){e.preventDefault();open(b.dataset.open,b.dataset.flow)}
  });
  function fromStudio(e){
    const frame=document.querySelector('iframe.studio');
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    const m=e.data;
    if(m?.gdMode&&['detalle','continuar','mesa'].includes(m.gdMode)&&list().some(a=>a.id===m.id)){
      request=focusId=m.id;flow=m.gdMode;
      if(history.state?.gdStudy)history.replaceState({gdStudy:true,id:request,mode:flow},'');
      return
    }
    if(m?.gdTime>0&&Number.isFinite(m.gdTime)){
      addTime(Math.min(m.gdTime,60));const h=today();h.music=(h.music||0)+Math.min(m.gdTime,60);
      if(h.music>=plan(st.mins)[3][1]*60)h.done.song=true;save();return
    }
    if(m?.gdPractice){
      const a=m.gdPractice;if(!goal()||!outcomes[a.result])return;
      st.nb.log.push({id:uid(),t:a.date,what:goal().title+' · '+a.speed+' %',a:'can',notes:[outcomes[a.result],a.part,a.reason,a.note].filter(Boolean).join(' · '),next:hint(current(goal().id)),comf:0,doubts:'',score:null});save();return
    }
    if(m==='gd-salir')return leave();
    if(m==='gd-afin'){request='';cTab='rep';view='afin';render();if(history.state?.gdStudy)history.back();return}
    if(m?.gdLeccion&&Object.hasOwn(LBY,m.gdLeccion)&&!P){
      back=true;frame.hidden=true;startLesson(m.gdLeccion);
      if(!P)resume()
    }
  }
  window.addEventListener('message',fromStudio);
  return {mount,params,resume,leave,open,goal,action,fromLesson:()=>back}
})();

const Archivos=(()=>{
  const keys=[Ruta.key,...Ruta.aux,'gd-practica-local'];
  const pack=()=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]!=null));
  function restore(v){
    if(!v)return;
    const pairs=Object.entries(v).filter(([k,s])=>keys.includes(k)&&typeof s==='string');
    for(const [k,s] of pairs){
      if([Ruta.key,'gd-practica-local',...Ruta.aux.slice(0,3)].includes(k)){
        const obj=JSON.parse(s);
        if(!obj||typeof obj!=='object'||k===Ruta.aux[1]&&/[<>]/.test(JSON.stringify(obj).replaceAll('->','')))throw Error('Formato de estudio');
        if(k===Ruta.key)for(const song of Object.values(obj.songs||{})){
          if(!song||!Array.isArray(song.log||[])||!Array.isArray(song.queue||[]))throw Error('Historial')
        }
      }
    }
    const old=pack();
    try{for(const [k,s] of pairs){rescatar(k);localStorage.setItem(k,s)}}
    catch(e){for(const [k] of pairs)old[k]==null?localStorage.removeItem(k):localStorage.setItem(k,old[k]);throw e}
  }
  // Los audios se exportan por separado para no inflar el respaldo de rutina.
  async function audio(){
    try{
      const records=await ADB.all();if(!records.length)return toast('No tienes grabaciones todavía.');
      const rows=[];
      for(const {id,ctx,title,t,dur,blob} of records){
        const url=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(blob)});
        rows.push({id,ctx,title,t,dur,type:blob.type,b64:url.slice(url.indexOf(',')+1)})
      }
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({gdAudio:1,rows})],{type:'application/json'}));
      a.download='guitarra-tomas-'+dk()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    }catch{toast('No pude preparar las grabaciones. Revisa el espacio libre.')}
  }
  async function restoreAudio(o){
    try{
      const all=await ADB.all(),ids=new Set(all.map(a=>a.id)),rows=[];
      for(const a of o.rows){
        if(!/^[\w-]+$/.test(a.id)||typeof a.id!=='string'||!/^audio\/(ogg|mp4|webm|wav|mpeg|aac)/i.test(a.type)||typeof a.ctx!=='string'||!Number.isFinite(a.t)||!Number.isFinite(a.dur))throw Error();
        if(ids.has(a.id))continue;
        ids.add(a.id);rows.push({id:a.id,t:a.t,dur:a.dur,ctx:a.ctx,title:String(a.title),blob:new Blob([Uint8Array.from(atob(a.b64),c=>c.charCodeAt(0))],{type:a.type})})
      }
      if(!rows.length)return toast('Estas tomas ya están en el dispositivo.');
      if(!confirm('¿Añadir '+rows.length+' tomas sin borrar las actuales?'))return;
      await ADB.tx('readwrite',s=>{for(const x of rows)s.add(x)});refreshRec();toast('Tomas importadas.')
    }catch{toast('No se pudieron importar las tomas. Revisa el archivo y el espacio.')}
  }
  return {pack,restore,audio,restoreAudio}
})();
