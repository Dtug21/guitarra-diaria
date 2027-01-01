/* Púa · Piezas de estudio: tradicionales, de dominio público y propias.
   Usan el mismo formato que las canciones para que se practiquen igual.
   `antes` es la lección que las enseñaba hasta la versión 43: sirve para reconocer lo ya aprobado. */
const Piezas=(()=>{
  const catalog=[
    ['estrellita','Estrellita','Tradicional','Melodía',1,1],
    ['fray-santiago','Fray Santiago','Tradicional francesa','Melodía',1,2],
    ['oda-alegria','Oda a la alegría','Ludwig van Beethoven','Melodía',1,8],
    ['la-cucaracha','La cucaracha','Tradicional mexicana','Dos acordes',1,7],
    ['oh-susana','Oh, Susana','Stephen Foster','Rasgueo',1,0],
    ['los-santos','Cuando los santos van marchando','Espiritual tradicional','Melodía',2,7],
    ['riff-del-metro','Riff del metro','Pieza de Púa','Riff con púa',2,3],
    ['cueca-practica','Cueca de práctica','Pieza de Púa','Rasgueo en 6/8',2,6],
    ['blues-en-la','Blues en La','12 compases','Rasgueo con swing',2,4],
    ['cumbia-paradero','Cumbia del paradero','Pieza de Púa','Bajo y chasquido',3,9],
    ['tarde-puerto','Tarde en el puerto','Pieza de Púa','Cejilla y rasgueo',3,2],
    ['amazing-grace','Amazing Grace','John Newton','Arpegio en 3/4',3,5],
    ['greensleeves','Greensleeves','Tradicional inglesa','Arpegio en 3/4',3,6],
    ['romanza','Romanza en Mi menor','Anónimo','Melodía con arpegio',4,5]
  ];
  const antes={estrellita:'rp2','oda-alegria':'rp3','fray-santiago':'rp4','la-cucaracha':'rp5','oh-susana':'rp6','los-santos':'rp7',
    'cueca-practica':'rp8','cumbia-paradero':'rp9','riff-del-metro':'rp10','blues-en-la':'rp11','amazing-grace':'rp12',greensleeves:'rp13',romanza:'rp14','tarde-puerto':'rp15'};
  const shapes={...Canciones.shapes,E:['022100','-231--'],E7:['020100','-2-1--'],Dm:['xx0231','---231']};
  const start=(id,bpm,intro,bullets)=>Canciones.arrange(catalog.find(c=>c[0]===id),bpm,0,intro,bullets);
  const DEDO={1:1,2:2,3:3,5:4};
  // En primera posición cada dedo cuida un traste; el meñique cubre el quinto.
  function fingers(song){
    for(const s of song.sections)for(const m of s.tabMeasures||[])for(const e of m.events)for(const n of e.notes)if(DEDO[n.f])n.finger=DEDO[n.f];
    return song;
  }
  // Arpegio escrito desde la postura: p = bajo, i = 3ª cuerda, m = 2ª, a = 1ª.
  function arpeggio(chord,pattern){
    const frets=[...shapes[chord][0]].map(x=>x==='x'?-1:+x),bass=frets.findIndex(f=>f>=0);
    const at={p:(6-bass)+''+frets[bass],i:'3'+frets[3],m:'2'+frets[4],a:'1'+frets[5]};
    return pattern.split(' ').map(x=>at[x]||'-').join(' ');
  }
  function arpeggios(a,name,tip,chords,pattern){
    const first=arpeggios.next;
    a.tab(name,tip,chords.map(c=>arpeggio(c,pattern)),'3/4',2);
    chords.forEach((c,k)=>a.labels(first+k,[[0,c]]));
    arpeggios.next+=chords.length;
  }
  const bars=(...l)=>l;
  const twice=l=>[...l,...l];

  function estrellita(){
    const a=start('estrellita',90,'Melodía en Do mayor, en las dos primeras cuerdas.',['Una nota por pulso. La última de cada frase dura dos.','Cántala mientras la tocas.']);
    const uno=a.tab('Primera frase','Sube hasta el traste 5 con el meñique y baja por pasos hasta Do.',bars('21 21 13 13','15 15 13 -','11 11 10 10','23 23 21 -'),'4/4',1);
    const dos=a.tab('Segunda frase','La misma bajada dos veces. Cuenta dos pulsos en la última nota.',twice(bars('13 13 11 11','10 10 23 -')),'4/4',1);
    return fingers(a.finish([uno,dos,uno]));
  }
  function fray(){
    const a=start('fray-santiago',100,'Cuatro frases cortas. Cada una se toca dos veces.',['Apréndelas de a una y luego únelas.','Con otra persona puedes tocarla en canon: la segunda entra dos compases después.']);
    a.tab('Primera frase','Do, Re, Mi y vuelta a Do. Índice, anular y cuerda al aire.',twice(['21 23 10 21']),'4/4',1);
    a.tab('Segunda frase','Mi, Fa y un Sol largo.',twice(['10 11 13 -']),'4/4',1);
    a.tab('Tercera frase','Las cuatro primeras notas van al doble de velocidad: cuenta «1 y 2 y».',twice(['13 15 13 11 10 - 21 -']),'4/4',2);
    a.tab('Cuarta frase','Baja a la tercera cuerda al aire y vuelve a Do.',twice(['21 30 21 -']),'4/4',1);
    return fingers(a.finish());
  }
  function oda(){
    const a=start('oda-alegria',100,'La melodía de la Novena Sinfonía en Do mayor.',['Las frases empiezan igual y cambian solo al final.','La penúltima nota de cada frase es corta: cuenta «1, 2 y».']);
    const base=['10 - 10 - 11 - 13 -','13 - 11 - 10 - 23 -','21 - 21 - 23 - 10 -'];
    a.tab('Pregunta','Termina en Re: queda abierta, como una pregunta.',[...base,'10 - - 23 23 - - -'],'4/4',2);
    const fin=a.tab('Respuesta','Igual que antes, pero cierra en Do.',[...base,'23 - - 21 21 - - -'],'4/4',2);
    const medio=a.tab('Parte central','Las notas Mi y Fa del segundo pulso van rápidas.',['23 - 23 - 10 - 21 -','23 - 10 11 10 - 21 -','23 - 10 11 10 - 23 -','21 - 23 - 30 - - -'],'4/4',2);
    const song=a.finish();song.form=[song.sections[0].id,fin,medio,fin];
    return fingers(song);
  }
  function cucaracha(){
    const a=start('la-cucaracha',100,'Acompañamiento con dos acordes: Do y Sol séptima.',['Golpea solo hacia abajo. La mano sube sin tocar.','Sol séptima pide volver a Do: escucha ese regreso.']);
    const p='↓ · ↓ · ↓ · ↓ ·';
    a.rhythm('Primera mitad','Tres compases de Do y uno de Sol séptima.',['C','C','C','G7'],p);
    a.rhythm('Segunda mitad','Tres compases de Sol séptima y vuelta a Do.',['G7','G7','G7','C'],p);
    const song=a.finish();song.form=twice(song.form);return song;
  }
  function susana(){
    const a=start('oh-susana',90,'Acompañamiento de ocho compases con rasgueo pop.',['Abajo, abajo arriba, arriba abajo arriba: la mano no se detiene.','Cuando el ritmo salga solo, canta la melodía encima.']);
    a.rhythm('Primera frase','Sol séptima aparece solo en el cuarto compás.',['C','C','C','G7']);
    a.rhythm('Segunda frase','Sol séptima llega un compás antes y vuelve a Do.',['C','C','G7','C']);
    const song=a.finish();song.form=twice(song.form);return song;
  }
  function santos(){
    const a=start('los-santos',120,'Melodía en Do mayor. Cada frase empieza después del pulso 1.',['El primer pulso es silencio: cuenta «1» y entra en el 2.','La nota larga se sostiene todo el compás.']);
    a.tab('Primera mitad','Do, Mi, Fa y el Sol largo. Se repite y después baja hasta Re.',['r 21 10 11','13 - - -','r 21 10 11','13 - - -','r 21 10 11','13 - 10 -','21 - 10 -','23 - - -'],'4/4',1);
    a.tab('Segunda mitad','Empieza con dos Mi y sube a Sol. Cierra con Do, Re, Do.',['r 10 10 23','21 - - 21','10 - 13 13','13 11 - -','r r 10 11','13 - 10 -','21 - 23 -','21 - - -'],'4/4',1);
    return fingers(a.finish());
  }
  function metro(){
    const a=start('riff-del-metro',100,'Riff en las cuerdas graves con la palma apoyada junto al puente.',['Todo hacia abajo y con notas cortas.','Repite cuatro veces sin acelerar antes de subir el tempo.']);
    a.tab('Motivo','La sexta al aire es el motor. Los trastes 3 y 5 van con anular y meñique.',['60 60 63 60 60 65 63 60'],'4/4',2);
    a.tab('Respuesta','Mismo comienzo. Termina en la quinta cuerda y vuelve a la sexta.',['60 60 63 60 52 50 63 62'],'4/4',2);
    const song=a.finish();song.form=twice(song.form);
    for(const s of song.sections)for(const m of s.tabMeasures)for(const e of m.events){e.tech='staccato';e.pick='D'}
    return fingers(song);
  }
  function cueca(){
    const a=start('cueca-practica',75,'Dos pulsos por compás y tres golpes en cada pulso.',['Cuenta «1-2-3, 4-5-6» y acentúa el 1 y el 4.','El rebote de la muñeca hace la mitad del trabajo.']);
    const opt={meter:'6/8',beats:2,sub:3,shapes};
    a.rhythm('Primera vuelta','Dos compases de La menor y dos de Mi.',['Am','Am','E','E'],'↓ ↓ ↑ ↓ ↓ ↑',opt);
    a.rhythm('Remate','Igual que la vuelta, con un golpe seco y silencio al final.',['Am','Am','E',[['E',2,'↓ ↓ ↑ ↓ · ·']]],'↓ ↓ ↑ ↓ ↓ ↑',opt);
    const song=a.finish();song.form=twice(song.form);return song;
  }
  function blues(){
    const a=start('blues-en-la',80,'La forma de blues más usada: doce compases en tres grupos de cuatro.',['Cada pulso se divide en tres: toca la primera y la tercera parte.','Cuando la sepas, improvisa encima con la escala de blues en La.']);
    const p='↓ · ↓ ↓ · ↓ ↓ · ↓ ↓ · ↓',opt={sub:3,shapes};
    a.rhythm('Compases 1 a 4','Cuatro compases de La séptima.',['A7','A7','A7','A7'],p,opt);
    a.rhythm('Compases 5 a 8','Dos de Re séptima y vuelta a La séptima.',['D7','D7','A7','A7'],p,opt);
    a.rhythm('Compases 9 a 12','Un compás por acorde. El último Mi séptima llama a empezar otra vez.',['E7','D7','A7','E7'],p,opt);
    return a.finish();
  }
  function cumbia(){
    const a=start('cumbia-paradero',90,'Patrón de bajo y chasquido en cuatro acordes.',['El pulgar toca el bajo en 1 y 3.','Después del bajo, apaga las agudas y súbelas en el contratiempo.']);
    const bar=(b1,b2,up)=>`${b1} - X3 ↑${up} ${b2} - X3 ↑${up}`;
    a.tab('La menor y Re menor','El bajo alterna entre dos cuerdas sin mover la postura.',[bar('50','60','322110'),bar('40','50','322311')],'4/4',2);
    a.tab('Mi y La menor','En Mi, el segundo bajo está en el traste 2 de la quinta.',[bar('60','52','312010'),bar('50','60','322110')],'4/4',2);
    ['Am','Dm','E','Am'].forEach((c,k)=>a.labels(k+1,[[0,c]]));
    const song=a.finish();song.form=twice(song.form);return song;
  }
  function puerto(){
    const a=start('tarde-puerto',90,'Fa con cejilla y tres acordes abiertos.',['Suelta la presión de la mano al salir de Fa.','La cejilla descansa en los otros tres acordes.']);
    a.rhythm('Fa y Do','Arma Fa antes del compás: la cejilla llega primero.',['F','C']);
    a.rhythm('Sol y La menor','Aprovecha Sol para relajar el pulgar.',['G','Am']);
    const song=a.finish();song.form=twice(twice(song.form));return song;
  }
  function grace(){
    arpeggios.next=1;
    const a=start('amazing-grace',80,'Acompañamiento en 3/4, una nota por pulso.',['Pulgar en el 1, índice en el 2 y medio en el 3.','Deja sonar las tres notas hasta el cambio.']);
    const p='p - i - m -';
    arpeggios(a,'Primera mitad','Sol séptima prepara la llegada de Do.',['G','G7','C','G','G','Em','D','D'],p);
    arpeggios(a,'Segunda mitad','Empieza igual. Toca un poco más suave y cierra en Sol.',['G','G7','C','G','Em','D','G','G'],p);
    return a.finish();
  }
  function greensleeves(){
    arpeggios.next=1;
    const a=start('greensleeves',80,'Arpegio de seis notas por compás. Versión simple de la canción inglesa.',['Pulgar, índice, medio, anular, medio, índice.','De La menor a Mi mueve los tres dedos juntos.']);
    const p='p i m a m i';
    arpeggios(a,'Primera mitad','Termina en Mi, que deja la frase abierta.',['Am','C','G','Em','Am','Am','E','E'],p);
    arpeggios(a,'Segunda mitad','Mi dura un solo compás y resuelve en La menor.',['Am','C','G','Em','Am','E','Am','Am'],p);
    return a.finish();
  }
  function romanza(){
    const a=start('romanza',70,'Primeros ocho compases de la parte en Mi menor.',['La primera cuerda canta: debe sonar más fuerte que el acompañamiento.','Aprende primero la melodía sola y después suma el arpegio.']);
    const bar=([la,...notes])=>notes.map((f,i)=>`1[${f}]${i?'':la?'50':'60'} 2${la?1:0} 3${la?2:0}`).join(' ');
    a.tab('Primera frase','Empieza en el traste 7 y baja hasta la cuerda al aire.',[[0,7,7,7],[0,7,5,3],[0,3,2,0],[0,0,3,7]].map(bar),'3/4',3);
    a.tab('Segunda frase','Sube al traste 12 y pasa a La menor en los dos últimos compases.',[[0,12,12,12],[0,12,10,8],[1,8,7,5],[1,5,7,8]].map(bar),'3/4',3);
    [1,5].forEach(n=>a.labels(n,[[0,'Em']]));a.labels(7,[[0,'Am']]);
    return a.finish();
  }
  const build=()=>[estrellita(),fray(),oda(),cucaracha(),susana(),santos(),metro(),cueca(),blues(),cumbia(),puerto(),grace(),greensleeves(),romanza()];
  return {catalog,build,antes};
})();
