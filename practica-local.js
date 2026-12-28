/* Práctica libre. El archivo solo vive mientras está abierto el diálogo. */
(()=>{
  const key='gd-practica-local';
  const read=()=>{
    const data=JSON.parse(localStorage.getItem(key)||'{}');
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Datos de práctica');
    return data
  };
  function openPractice(button){
    const box=document.createElement('dialog');
    box.className='gd-local';
    box.setAttribute('aria-labelledby','local-title');
    box.innerHTML=`
      <header>
        <strong id="local-title"></strong>
        <select aria-label="Instrumento"><option value="g">Guitarra</option><option value="u">Ukelele</option></select>
        <button class="leave" aria-label="Cerrar práctica">×</button>
      </header>
      <section class="plan">
        <h3>De principio a fin</h3>
        <p>Marca lo que ya lograste, con o sin grabación.</p>
        <label><input type="checkbox">Mantuve el pulso durante una estrofa.</label>
        <label><input type="checkbox">Repetí el cambio difícil tres veces seguidas.</label>
        <label><input type="checkbox">Toqué toda la canción sin detenerme.</label>
        <label class="memo">Para mi próxima práctica
          <textarea maxlength="1000" rows="2" placeholder="Ej. Volver al cambio del 1:20"></textarea>
        </label>
        <p class="saved" role="status"></p>
      </section>
      <section class="track" hidden>
        <div class="media"></div>
        <div class="tools">
          <label>Velocidad
            <select class="speed">${[50,60,70,75,80,90,100].map(n=>`<option value="${n/100}" ${n===100?'selected':''}>${n} %</option>`).join('')}</select>
          </label>
          <div class="markers"><button class="start">Inicio A</button><button class="end">Fin B</button></div>
          <button class="repeat" aria-pressed="false" disabled>Repetir tramo</button>
          <button class="full">Tocar completa</button>
          <p class="hint" role="status"></p>
        </div>
      </section>
      <footer>
        <input type="file" hidden accept="audio/*,video/*">
        <button class="pick">Abrir audio o vídeo</button>
        <button class="back" hidden>Mi práctica</button>
        <small>El archivo se reproduce en este dispositivo y se libera al cerrar.</small>
      </footer>`;
    const el=s=>box.querySelector(s);
    const instrument=el('header select'),memo=el('textarea'),checks=[...box.querySelectorAll('[type=checkbox]')];
    const id=()=>button.dataset.practice+':'+instrument.value;
    const saved=el('.saved');
    el('strong').textContent=button.closest('li').querySelector('strong').textContent;
    function load(){
      let record;
      try{record=read()[id()];saved.textContent='Progreso guardado en este navegador.'}
      catch{saved.textContent='El almacenamiento local no está disponible.'}
      checks.forEach((c,i)=>c.checked=record?.steps?.[i]===true);
      memo.value=typeof record?.note==='string'?record.note:''
    }
    function save(){
      try{
        const data=read();
        data[id()]={steps:checks.map(c=>c.checked),note:memo.value};
        localStorage.setItem(key,JSON.stringify(data));
        saved.textContent='Progreso guardado en este navegador.'
      }catch{saved.textContent='No se pudo guardar el progreso en este navegador.'}
    }
    instrument.onchange=load;
    el('.plan').oninput=save;
    load();

    let media,url,a=0,b=null,loop=false,frame;
    const speed=el('.speed'),start=el('.start'),end=el('.end'),repeat=el('.repeat');
    const hint=el('.hint'),file=el('[type=file]'),back=el('.back');
    const time=t=>Math.floor(t/60)+':'+(Math.floor(t)%60).toString().padStart(2,'0')+'.'+Math.floor(t*10)%10;
    function markers(active){
      loop=active;
      start.textContent='A · '+time(a);
      end.textContent=b===null?'Marcar B':'B · '+time(b);
      repeat.disabled=b===null;
      repeat.setAttribute('aria-pressed',String(loop));
      repeat.textContent=loop?'Salir del bucle':'Repetir tramo';
      hint.textContent=loop?'Repitiendo de A a B.':b===null?'Pulsa A al inicio del tramo y B al final.':'Pulsa «Repetir tramo» para volver a A.'
    }
    function showTrack(show){
      el('.track').hidden=!show;
      el('.plan').hidden=show;
      el('small').hidden=show;
      back.textContent=show?'Mi práctica':'Volver a la pista';
      box.scrollTop=0
    }
    function release(){
      if(!media)return;
      cancelAnimationFrame(frame);
      media.pause();
      media.remove();
      media.removeAttribute('src');
      media.load();
      URL.revokeObjectURL(url);
      media=null
    }
    function play(){
      const current=media;
      current.play().catch(err=>{
        if(media===current&&err.name!=='AbortError')hint.textContent='Pulsa reproducir en el archivo para continuar.'
      })
    }
    function checkLoop(){
      if(loop&&!media.seeking&&media.currentTime>=b)media.currentTime=a
    }
    function tick(){
      if(!media||media.paused)return;
      checkLoop();
      frame=requestAnimationFrame(tick)
    }
    function setSpeed(){
      media.preservesPitch=true;
      media.playbackRate=Number(speed.value)
    }
    speed.onchange=setSpeed;
    start.onclick=()=>{
      a=media.currentTime;
      b=null;
      markers(false)
    };
    end.onclick=()=>{
      if(media.currentTime-a<0.5){
        hint.textContent='Marca B al menos medio segundo después de A.';
        return
      }
      b=media.currentTime;
      markers(false)
    };
    repeat.onclick=()=>{
      markers(!loop);
      if(loop){media.currentTime=a;play()}
    };
    el('.full').onclick=()=>{
      markers(false);
      media.currentTime=0;
      hint.textContent='Desde el inicio. Si pierdes un acorde, sigue con el siguiente.';
      play()
    };
    back.onclick=()=>{
      media.pause();
      showTrack(el('.track').hidden)
    };
    el('.pick').onclick=()=>file.click();
    file.onchange=()=>{
      const selected=file.files[0];
      if(!selected)return;
      file.value='';
      release();
      const player=document.createElement(selected.type.startsWith('audio/')?'audio':'video');
      media=player;
      player.controls=true;
      player.playsInline=true;
      player.setAttribute('aria-label','Archivo de práctica');
      player.preload='metadata';
      a=0;b=null;
      markers(false);
      el('.tools').hidden=true;
      back.hidden=false;
      el('.pick').textContent='Cambiar archivo';
      el('.media').replaceChildren(player);
      showTrack(true);
      player.onloadedmetadata=()=>{
        if(player!==media)return;
        el('.tools').hidden=false;
        setSpeed()
      };
      player.onplay=()=>{
        if(player!==media)return;
        cancelAnimationFrame(frame);
        tick()
      };
      player.ontimeupdate=()=>{if(player===media&&!player.paused)checkLoop()};
      player.onended=()=>{
        if(player===media&&loop){media.currentTime=a;play()}
      };
      player.onratechange=()=>{
        if(player!==media)return;
        const value=String(player.playbackRate);
        if(![...speed.options].some(o=>o.value===value))speed.add(new Option(Math.round(player.playbackRate*100)+' %',value));
        speed.value=value
      };
      player.onerror=()=>{
        if(player!==media)return;
        el('.tools').hidden=true;
        release();
        back.hidden=true;
        showTrack(false);
        saved.textContent='No se pudo abrir el archivo. Prueba otro formato, como MP3 o MP4.'
      };
      url=URL.createObjectURL(selected);
      player.src=url
    };
    el('.leave').onclick=()=>box.close();
    box.onclose=()=>{release();box.remove()};
    document.body.append(box);
    box.showModal()
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('.gd-refs [data-practice]');
    if(button)openPractice(button)
  })
})();
