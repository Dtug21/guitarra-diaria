/* Conecta la escuela con la práctica. El reloj del estudio abona solo reproducción. */
const Biblioteca=(()=>{
  const {list,esc,current,data,rank,outcomes,art,hint}=Ruta;
  let filter='',query='',back=false,request='',flow='continuar';
  const goal=()=>list().find(a=>a.id===data().goal);
  const stats=r=>[r.speed? r.speed+' %':'55 %',r.section||'Primera sesión',r.seconds?fdur(r.seconds)+' aprox.':''].filter(Boolean).map(esc).join('  ·  ');
  const desc=a=>esc([a.artist,a.version].filter(Boolean).join('  ·  '));
  const action=(a,act,txt,cl='')=>`<button class="gd-b ${cl}" data-open="${esc(a.id)}" data-flow="${act}">${txt}</button>`;
  function hero(home){
    const a=goal()||list()[0],r=current(a.id),has=!!goal();
    return `<section class="gd-hero">${art(a.art)}<div><span class="gd-label">${has?'Tu canción objetivo':'Para empezar'}  /  ${rank[a.level]}</span>
    <h2>${esc(a.title)}</h2><p>${desc(a)}</p>
    <div class="gd-strip">${stats(r)}</div>
    ${home||r.last?`<p class="gd-tip">${esc(hint(r))}</p>`:''}
    <div class="gd-line">${action(a,'continuar',has?'▶  Continuar':'▶  Aprender esta canción','main')}
    ${home&&!has?'<button class="gd-b" data-a="tab:canciones">Elegir otra</button>':action(a,r.last&&r.last.result!=='clean'?'enlace':'concierto',r.last&&r.last.result!=='clean'?'Practicar enlace':'Tocar completa')}</div></div></section>`
  }
  function catalog(){
    return hero(false)+`<div class="gd-tools"><h3>Tu biblioteca</h3><input id="gd-search" type="search" placeholder="Buscar canción o artista" aria-label="Buscar canción o artista" value="${esc(query)}">
    <select id="gd-filter" aria-label="Filtrar por nivel">${[['','Todos los niveles'],['1','Fáciles'],['3','Intermedias'],['4','Difíciles'],['0','Personales']].map(([id,n])=>`<option value="${id}" ${filter===id?'selected':''}>${n}</option>`).join('')}</select></div><div class="gd-grid" id="gd-list">${rows()}</div>`
  }
  function rows(){
    const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    return list().filter(a=>(!filter||String(a.level===2?1:a.level===5?4:a.level)===filter)&&norm(a.title+' '+a.artist+' '+a.version).includes(norm(query.trim()))).sort((a,b)=>a.level-b.level).map(a=>{
      const r=current(a.id);
      return `<button class="gd-record" data-open="${esc(a.id)}"><span class="gd-cover">${art(a.art)}<span>${rank[a.level]} ${a.level?a.level+'/5':''}</span><b aria-hidden="true">▶</b></span>
        <strong>${esc(a.title)}</strong><small>${desc(a)}</small>
        <span class="gd-meta">${r.speed?esc(r.speed)+' % · '+esc(r.section):a.id===data().goal?'Objetivo':'Empezar ensayo'} <i>↗</i></span></button>`
    }).join('')||'<p class="sub">No encontré esa versión. Prueba otro nombre o nivel.</p>'
  }
  function open(id,mode){
    const a=list().find(x=>x.id===id);if(!a)return;
    if(P)closePlayer();
    stopSounds();recStop();Met.stop();if(Tn.on)tunerStop();
    request=a.id;flow=mode||'continuar';view='canciones';cTab='est';back=false;
    pantallaCompleta(true);render();window.scrollTo(0,0)
  }
  function params(){
    const q=new URLSearchParams({song:request||data().goal||list()[0].id,mode:request?flow:'detalle'});
    request='';return q.toString()
  }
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
      $('#gd-filter').onchange=e=>{filter=e.target.value;$('#gd-list').innerHTML=rows()};
      if(back&&goal())app.insertAdjacentHTML('afterbegin',action(goal(),'continuar','← Volver al ensayo','main gd-return'));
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
    if(m?.gdTime>0&&Number.isFinite(m.gdTime)){
      addTime(Math.min(m.gdTime,60));const h=today();h.music=(h.music||0)+Math.min(m.gdTime,60);
      if(h.music>=plan(st.mins)[3][1]*60)h.done.song=true;save();return
    }
    if(m?.gdPractice){
      const a=m.gdPractice;if(!goal()||!outcomes[a.result])return;
      st.nb.log.push({id:uid(),t:a.date,what:goal().title+' · '+a.speed+' %',a:'can',notes:[outcomes[a.result],a.part,a.reason,a.note].filter(Boolean).join(' · '),next:hint(current(goal().id)),comf:0,doubts:'',score:null});save();return
    }
    if(m==='gd-afin'){pantallaCompleta(false);cTab='rep';view='afin';render();return}
    if(m?.gdLeccion)back=true;
  }
  window.addEventListener('message',fromStudio);
  return {mount,params,goal,action,fromLesson:()=>back}
})();

const Archivos=(()=>{
  const keys=[Ruta.key,...Ruta.aux];
  const pack=()=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]).filter(x=>x[1]!=null));
  function restore(v){
    if(!v)return;
    const pairs=Object.entries(v).filter(([k,s])=>keys.includes(k)&&typeof s==='string');
    for(const [k,s] of pairs){
      if([Ruta.key,...Ruta.aux.slice(0,3)].includes(k)){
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
