/* Púa · las cuerdas visibles van de la primera (arriba) a la sexta.
   Los pares enviados por ejercicios y ensayos usan [índice grave→agudo, traste relativo]. */
const Diapason=(()=>{
 const standard=[40,45,50,55,59,64];
 const names=[['Do','Do♯','Re','Re♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si'],['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],['Do','Re♭','Re','Mi♭','Mi','Fa','Sol♭','Sol','La♭','La','Si♭','Si']];
 const note=(m,lang=0)=>names[lang][m%12],pitch=(m,lang=0)=>note(m,lang)+(Math.floor(m/12)-1);
 const midi=(s,f,b=standard)=>b[s]+Number(f);
 const local=new WeakMap();
 const pair=([s,f])=>s+'-'+f;
 const dot=(x,cls='')=>`<span class="pu-note ${cls}">${x}</span>`;
 function grid({max=24,b=standard,lang=0,capo=0,compact=false,quiz=false}={}){
   let h=`<div class="pu-scroll ${compact?'compact':''}" tabindex="0" aria-label="Mástil desplazable"><div class="pu-neck" style="--nf:${max+1}"><div class="pu-row pu-numbers"><span aria-label="Cuerda">Cda.</span>`;
   for(let i=0;i<=max;i++)h+=`<span class="${[3,5,7,9,12,15,17,19,21,24].includes(i)?'pu-inlay':''}">${i}${i===12||i===24?' ••':''}</span>`;
   h+='</div>';
   for(let s=b.length-1;s>=0;s--){
     h+=`<div class="pu-row" style="--wire:${1.9-s*.2}px"><strong>${b.length-s}ª</strong>`;
     for(let f=0;f<=max;f++){
       const m=midi(s,f,b),label=quiz?'?':note(m,lang),tag=compact?'span':'button';
       h+=`<${tag} class="pu-cell${f===0?' pu-open':''}${f<capo?' pu-off':''}${capo&&f===capo?' pu-capo':''}" data-cell="${s}-${f}" data-pc="${m%12}" aria-label="Cuerda ${b.length-s}, traste ${f}${quiz?'':', '+pitch(m,lang)}">${dot(label)}</${tag}>`
     }
     h+='</div>'
   }
   return h+'</div></div>'
 }
 function follow(host,points=[],options={}){
   if(!host)return;
   const {lang=0,capo=0,shape=[],max=24,b=standard}=options;
   const stamp=[lang,capo,max,...b].join('/');let cache=local.get(host);
   if(!cache||cache.stamp!==stamp){
     host.innerHTML=grid({lang,capo,max,b,compact:true});
     cache={stamp,sc:host.querySelector('.pu-scroll'),cells:new Map([...host.querySelectorAll('[data-cell]')].map(c=>[c.dataset.cell,c])),active:[]};local.set(host,cache)
   }
   const coord=([s,f])=>pair([s,f+capo]);
   const sig=points.map(coord).join()+'|'+shape.map(coord).join();
   if(sig===cache.sig)return;
   cache.sig=sig;
   cache.active.forEach(x=>x.classList.remove('pu-sound','pu-shape'));cache.active=[];
   for(const [group,cls] of [[shape,'pu-shape'],[points,'pu-sound']])for(const pos of group){
     const c=cache.cells.get(coord(pos));if(!c)continue;
     c.classList.add(cls);cache.active.push(c)
   }
   const lead=points.filter(x=>x[1]>0).at(-1)||points[0]||shape.at(-1);
   if(!lead)return;
   const box=cache.sc,c=cache.cells.get(coord(lead));
   if(!c||!box.clientWidth)return;
   const dx=c.getBoundingClientRect().left-box.getBoundingClientRect().left;
   if(dx<44||dx+c.offsetWidth>box.clientWidth-4)box.scrollLeft+=dx-box.clientWidth*.47
 }
 function caption(points,capo=0,lang=0){
   return points.map(([s,f])=>`${6-s}ª · ${f?'T'+f:'aire'} · ${pitch(midi(s,f+capo),lang)}`).join('   /   ')
 }
 function strip(frets,lang=0,capo=0,fingers=[]){
   return `<div class="pu-strings" aria-label="Posición por cuerda, de la sexta a la primera">${frets.map((f,s)=>`<div class="${f<0?'muted':''}"><small>${6-s}ª</small><strong>${f<0?'×':note(midi(s,f+capo),lang)}</strong><small>${f<0?'Evita':f===0?'Aire':'T'+f+(+fingers[s]>0?' · D'+Number(fingers[s]):'')}</small></div>`).join('')}</div>`
 }
 return {standard,names,grid,note,pitch,midi,follow,caption,strip}
})();
