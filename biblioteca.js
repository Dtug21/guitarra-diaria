/* Conecta la escuela con la práctica. El reloj del estudio abona solo reproducción. */
const Biblioteca=(()=>{
  const {list,esc,current,data,rank,outcomes,art,hint}=Ruta;
  let filter='',query='',back=false,request='',flow='',offset=0,focusId='';
  const goal=()=>list().find(a=>a.id===data().goal);
  const stats=(a,r)=>r.leccion?.where?[r.leccion.where,r.leccion.ready+' de '+r.leccion.total+' partes aprendidas']:r.speed?[r.section,r.speed+' %',r.best?'Mejor pasada '+r.best+' %':'']:[a.version,'Parte 1 · Escucha'];
  const desc=a=>esc([a.artist,a.version].filter(Boolean).join('  ·  '));
  const action=(a,act,txt,cl='')=>`<button class="gd-b ${cl}" data-open="${esc(a.id)}" data-flow="${act}">${txt}</button>`;
  // Sin modo elegido: Simple para quien empieza, Avanzado para quien ya toca
  const modo=()=>data().modo||(nivel()>1?'avanzado':'simple');
  // Una canción para partir, según tu nivel
  const sugerida=()=>list().find(a=>a.level===[0,1,3,4][nivel()]&&!current(a.id).best)||list()[0];
  const costo=r=>r.last&&['back','stop'].includes(r.last.result);
  function hero(){
    const g=goal(),a=g||sugerida(),r=current(a.id);
    return `<section class="gd-hero">${art(a.art)}<div><span class="gd-label">${g?'Tu canción':'Para empezar'}${a.level?'  /  '+rank[a.level]:''}</span>
    <h2>${esc(a.title)}</h2><p>${esc(a.artist)}</p>
    <div class="gd-strip">${stats(a,r).filter(Boolean).map(esc).join('  ·  ')}</div>
    ${r.last?`<p class="gd-tip">${esc(hint(r))}</p>`:''}
    <div class="gd-line">${action(a,'',g?'Seguir practicando':'Practicar','main')}${costo(r)?action(a,'enlace','Repetir el punto difícil'):view==='hoy'?'<button class="gd-b" data-a="tab:canciones">Elegir otra</button>':''}</div></div></section>`
  }
  function catalog(){
    return `<div class="gd-tools"><h3>${list().length} canciones y piezas</h3><input id="gd-search" type="search" placeholder="Buscar canción o artista" aria-label="Buscar canción o artista" value="${esc(query)}">
    <select id="gd-filter" aria-label="Filtrar la biblioteca">${[['','Todas'],['1','Principiante'],['3','Intermedio'],['4','Avanzado'],['0','Propias']].map(([id,n])=>`<option value="${id}" ${filter===id?'selected':''}>${n}</option>`).join('')}</select></div><div class="gd-grid" id="gd-list">${rows()}</div>`
  }
  function rows(){
    const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const term=norm(query.trim());
    const matches=(...fields)=>norm(fields.join(' ')).includes(term);
    const included=a=>!filter||String(a.level===2?1:a.level===5?4:a.level)===filter;
    const estado=a=>{
      const r=current(a.id),l=r.leccion,t=l?.total&&l.ready===l.total;
      return r.best>=80||t?'✓ Aprendida':l?.total&&l.ready?l.ready+' de '+l.total+' partes':r.speed||l?'En curso':st.les[Piezas.antes[a.id]]?.best>=70?'✓ Aprobada antes':'Practicar'
    };
    return list().filter(a=>included(a)&&matches(a.title,a.artist,a.version)).sort((a,b)=>a.level-b.level).map(a=>`<article class="gd-album"><button class="gd-record" data-open="${esc(a.id)}"><span class="gd-cover">${art(a.art)}<span>${rank[a.level]}${a.level?' '+a.level+'/5':''}</span></span>
        <strong>${esc(a.title)}</strong><small>${desc(a)}</small><span class="gd-meta">${esc(estado(a))} <i>→</i></span></button></article>`).join('')||'<p class="sub">No encontré esa canción. Prueba otro nombre o nivel.</p>'
  }
  function open(id,mode,forward=false){
    id=Ruta.songId(id);
    const a=list().find(x=>x.id===id);if(!a){toast('La versión ya no está en la biblioteca. Elige otra canción.');return}
    if(P&&back){closePlayer();return}
    if(P)closePlayer();
    if(!forward){offset=view==='canciones'?window.scrollY:0;focusId=id}
    mode={detalle:'simple',continuar:'avanzado',mesa:'avanzado'}[mode]||mode;
    if(!['simple','avanzado','concierto','enlace'].includes(mode))mode=modo();
    stopSounds();recStop();Met.stop();if(Tn.on)tunerStop();
    request=a.id;flow=mode;view='canciones';cTab='est';back=false;
    if(!forward&&window===top){
      const entry={gdStudy:true,id,mode};
      if(history.state?.gdStudy)history.replaceState(entry,'');
      else history.pushState(entry,'')
    }
    render();window.scrollTo(0,0)
  }
  function params(){
    const q=new URLSearchParams({song:request||data().goal||list()[0].id,mode:request?flow:modo()});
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
    const songs=list().filter(a=>current(a.id).speed||current(a.id).leccion);
    if(!songs.length)return '';
    return `<section class="gd-progress"><h3>Canciones</h3>${songs.map(a=>{
      const r=current(a.id),history=r.log||[],n=history.filter(x=>x.result==='clean').length;
      return `<details><summary>${esc(a.title)} · ${esc(a.version||a.artist)} <span>${[r.leccion?.total?esc(r.leccion.ready)+' de '+esc(r.leccion.total)+' partes':'',n?n+' sin parar':'',r.best?'Mejor '+esc(r.best)+' %':''].filter(Boolean).join(' · ')||'En curso'}</span></summary>
      <p>${esc(hint(r))}</p>${history.slice().reverse().slice(0,12).map(x=>`<div class="gd-history"><time>${new Date(x.date).toLocaleDateString('es-CL')}</time><b>${esc(outcomes[x.result])}</b>${esc(x.speed)} % · ${esc(Ruta.helps[x.help])}${x.result==='stop'||x.result==='back'?' · '+esc(x.part)+' · '+esc(x.reason):''}${x.note?' · '+esc(x.note):''}</div>`).join('')}
      ${action(a,'','Practicar','main')}<h4>Comparar tomas</h4>${recHTML('cancion:'+a.id,a.title)}</details>`
    }).join('')}</section>`
  }
  function mount(){
    const app=$('#app');
    if(view==='canciones'&&cTab==='rep'){
      app.insertAdjacentHTML('afterbegin',catalog());
      $('#gd-search').oninput=e=>{query=e.target.value;$('#gd-list').innerHTML=rows()};
      $('#gd-filter').value=filter;
      $('#gd-filter').onchange=e=>{filter=e.target.value;$('#gd-list').innerHTML=rows()};
    }
    if(view==='prog'){app.insertAdjacentHTML('beforeend',report());refreshRec()}
    if(view==='afin'&&goal())app.insertAdjacentHTML('afterbegin',action(goal(),'','← Volver a mi canción','main gd-return'));
    if(view==='hoy'||view==='canciones')document.querySelector('.top .sub')?.classList.add('gd-responsive');
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-open]');if(b){e.preventDefault();open(b.dataset.open,b.dataset.flow)}
  });
  function fromStudio(e){
    const frame=document.querySelector('iframe.studio');
    if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin)return;
    const m=e.data;
    if(m?.gdMode&&['simple','avanzado'].includes(m.gdMode)&&list().some(a=>a.id===m.id)){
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
  return {mount,params,resume,leave,open,goal,hero,sugerida,action,fromLesson:()=>back}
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
