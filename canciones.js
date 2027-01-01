/* Púa · Arreglos de estudio a partir de los materiales aportados.
   El catálogo también se usa en la portada. Solo el estudio expande los compases. */
const Canciones=(()=>{
  const catalog=[
    ['nubecita','Nubecita','Wuicho Kun','Rasgueo · 113 compases',3,1],
    ['luchin','Luchín','Víctor Jara','Arpegio · Cejillo 1',4,2],
    ['todas-las-hojas','Todas las hojas son del viento','Pescado Rabioso','TAB acústica · 44 compases',4,5],
    ['a-primera-vista','A primera vista','Pedro Aznar','Arpegio guiado',4,4],
    ['luna','Luna','Zoé','MTV Unplugged · Acústica',2,0],
    ['take-on-me','Take On Me','a-ha','Unplugged · Cejillo 2',4,3],
    ['volar-jara','Deja la vida volar','Víctor Jara','Cachimbo · Cejillo 7',4,2],
  ];
  // Desde la sexta cuerda a la primera. El guion indica un dedo libre.
  const shapes={
    C:['x32010','-32-1-'],F:['133211','134211'],Am:['x02210','--231-'],
    'Em7/D*':['xx0430','---32-'],Dm7:['xx0211','---211'],G:['320003','21---3'],
    'G/F#':['2x0003','2----4'],'G/F':['1x0003','1----4'],Em:['022000','-23---'],
    D:['xx0232','---132'],G7:['320001','32---1'],G6:['320000','32----'],
    Fmaj7:['xx3210','--321-'],'C#m7♭5':['x42000','-31---'],
    'G6 alto':['xx5430','--321-'],Bm:['x24432','-13421'],A:['x02220','--123-'],A7:['x02020','--2-3-'],
    'G#7♭5':['4x453x','2-341-'],'C#7':['x46464','-13141'],D7:['xx0212','---213'],
    'F#7':['242322','131211'],B7:['x21202','-213-4'],'F#m':['244222','134111'],
    Bm7:['x24232','-13121']
  };
  function voicing(label,positions=shapes){
    const [formula,fingers]=positions[label];
    const frets=Array.isArray(formula)?formula:[...formula].map(x=>x==='x'?-1:+x);
    const from=fingers.indexOf('1'),to=fingers.lastIndexOf('1');
    const barre=from>=0&&to>from?{from,to,fret:frets[from]}:undefined;
    return {display:label,orig:{label,barre,formula:frets.map(x=>x<0?'x':x).join('-'),frets,
      baseFret:Math.max(1,Math.max(...frets)-4),fingers:[...fingers].map(x=>x==='-'?'':x),note:''}};
  }
  const repeat=(n,list)=>Array.from({length:n},()=>list).flat();
  // Cada casilla dura una subdivisión del pulso. Los pares cuerda/traste juntos suenan a la vez.
  function decode(grid,sub){
    const events=[],slots=grid.split(' ');
    slots.forEach((token,i)=>{
      if(token==='-'&&i)return;
      const notes=Array.from(token.matchAll(/([1-6])(?:\[(\d+)\]|(\d))/g),m=>({s:+m[1],f:+(m[2]??m[3])}));
      const tech=token==='-'||token==='r'?'rest':token.includes('h')?'hammer-on-target':token.includes('/')?'slide':'let-ring';
      let end=i+1;
      while(slots[end]==='-')end++;
      const event={beat:i/sub,dur:(end-i)/sub,notes,tech};
      if(token[0]==='↓'||token[0]==='↑')event.pick=token[0]==='↓'?'D':'U';
      // X4 apaga de la primera a la cuarta. Puede coincidir con bajos que sí suenan.
      const mute=token.match(/X([1-6])$/);
      if(mute&&!notes.length)event.tech="mute";
      if(mute)event.mutedStrings=Array.from({length:+mute[1]},(_,j)=>j+1);
      events.push(event);
    });
    return events;
  }
  // `index` señala una canción del catálogo; también acepta una fila propia (ver piezas.js).
  function arrange(index,bpm,capo,intro,bullets){
    const [id,title,artist,version,level]=Array.isArray(index)?index:catalog[index], sections=[],chords={};
    let num=1;
    function add(name,description,type,measures,meterLabel){
      const start=measures[0].num,end=measures.at(-1).num;
      const measureRangeLabel=start===end?'Compás '+start:'Compases '+start+'–'+end;
      const section={id:id+'-'+(sections.length+1),name,subtitle:version,description,level,type,baseBpm:bpm,
        meterLabel,measureRangeLabel,[type==='tab'?'tabMeasures':'chordMeasures']:measures,
        loopPresets:[{label:'Todo',start:0,end:measures.length-1}]};
      sections.push(section);
      return section.id;
    }
    function tab(name,tip,grids,meter,sub=4){
      const ms=grids.map(grid=>{
        const beats=grid.split(' ').length/sub;
        const events=decode(grid,sub);
        return {num:num++,beats,sub,meter:meter==='6/8'?meter:beats+'/4',events,coachTip:tip};
      });
      return add(name,tip,'tab',ms,meter||ms[0].meter);
    }
    // Un mismo número agrupa los cambios de acorde dentro del compás.
    function rhythm(name,tip,bars,pattern='↓ · ↓ ↑ · ↑ ↓ ↑',options={}){
      const ms=bars.flatMap(bar=>{
        const n=num++;
        const parts=typeof bar==='string'?[[bar,options.beats||4,pattern]]:bar;
        const barBeats=parts.reduce((sum,p)=>sum+p[1],0);
        const meter=options.meter||barBeats+'/4';
        let offset=0;
        return parts.map(([chord,beats,strum='↓'])=>{
          if(strum!=='·'&&!chords[chord])chords[chord]=voicing(chord,options.shapes);
          const beatOffset=offset;
          offset+=beats;
          const rest=strum==='·'&&!chords[chord];
          return {num:n,meter,beats,barBeats,sub:options.sub||4,beatOffset,chord:rest?'Silencio':chord,strum,
            cue:rest&&chord!=='Silencio'?chord:undefined,coachTip:tip};
        });
      });
      return add(name,tip,'chords',ms,[...new Set(ms.map(m=>m.meter))].join(' · '));
    }
    // Referencias sobre la tablatura, en el primer ataque o en el cambio de posición.
    function labels(n,labels){
      const m=sections.flatMap(s=>s.tabMeasures||[]).find(m=>m.num===n);
      for(const [at,label] of labels){
        const event=m.events.find(e=>e.beat>=at&&e.notes.length);
        if(event)event.chordLabel=label;
      }
    }
    function finish(form){
      const stages=sections.map((s,i)=>({badge:'Paso '+(i+1),scope:s.measureRangeLabel,title:s.name,text:s.description}));
      return {id,title,artist,studyNote:intro,revision:[0,2,4].includes(index)?42:undefined,tuning:'EADGBE',capo,chords,sections,transitions:{},specialChords:[],
        form:form||sections.map(s=>s.id),guide:{title:'Cómo tocar '+title,intro,stages,
          techniques:[{title:'Manos y pulso',bullets}]}};
    }
    return {tab,rhythm,labels,finish};
  }

  function luchin(){
    const a=arrange(1,76,1,'Lectura de la partitura y la tablatura de Luchín. Cejillo en el primer traste. Los números son relativos al cejillo. La pasada alterna introducción, dos estrofas, interludio, dos estrofas y cierre.',
      ['Pulsa bajo y primera juntos. Deja vibrar la tercera al cambiar de posición.','En el compás 10 cuenta solo dos pulsos. Vuelve a tres en el siguiente.']);
    const em='1760 - 27 30 17 - 2730 - 1565 - 2530 -',gb='2352 - 30 40 2352 - 30 - 2250 - 3060 -';
    const fs='4462 - - -',head=[em,em,em,gb];
    const intro=a.tab('Introducción','Desplaza la mano del traste siete al cinco. Termina con cuatro ataques de bajo y cuarta cuerda.',[...head,repeat(4,[fs]).join(' ')],'3/4 · 4/4');
    const da='1240 - 20 32 1240 - 2032 - 2250 - 3042 -',d='1240 - 20 32 1240 - 2032 - 1240 - 2032 -';
    const ga='1263 - 20 30 1263 - 2030 - 2250 - 3042 -',b='2352 - 30 40 2352 - 30 - 2250 - 30 -';
    const g='2063 - 20 4050 2063 - 4050 - 2063 - 4050 -',sus='1244 - 22 34 1244 - 2234 - 1244 - 2234 -';
    const verse=a.tab('Estrofa · primera mitad','Mantén la primera cuerda en el segundo traste. Acorta el compás 10 a dos pulsos.',
      [da,d,ga,da,'1240 - 20 32 1240 - 2032 -',da,d,ga,d],'3/4 · 2/4');
    const end=a.tab('Estrofa · respuesta','Alterna los bajos de quinta y sexta. Repite los dos compases finales con la misma digitación.',[b,g,b,g,b,sus,sus]);
    const inter=a.tab('Interludio','Empieza con cuatro pulsos. Repite el motivo de Mi menor durante tres pulsos antes de pasar a La séptima. Vuelve a tres pulsos por compás en el 23.',
      ['1760 - 27 30 1760 - 2730 - 1760 - 2730 - 1565 - 2530 -',em,em,gb],'4/4 · 3/4');
    const again=a.tab('Vuelta a la estrofa','Cuatro ataques con el pulgar y el índice antes de repetir desde el compás 6.',[repeat(4,[fs]).join(' ')]);
    const close=a.tab('Cierre','La segunda vez salta el 26 y sostén el último intervalo durante tres pulsos.',[fs+' - - - - - - - -']);
    a.labels(22,[[0,'Em9'],[3,'A7']]);
    [1,2,3,23,24].forEach(n=>a.labels(n,[[0,'Em9'],[2,'A7']]));
    [4,15,17,19,25].forEach(n=>a.labels(n,[[0,'G/B'],[2,'A7']]));
    [6,9,11].forEach(n=>a.labels(n,[[0,'D6'],[2,'A7']]));
    [7,10,12,14].forEach(n=>a.labels(n,[[0,'D6']]));
    [20,21].forEach(n=>a.labels(n,[[0,'F#sus4']]));
    const pair=[verse,end,verse,end];
    return a.finish([intro,...pair,inter,again,...pair,inter,close]);
  }

  function vista(){
    const a=arrange(3,87,0,'Arpegio guiado a partir de la captura de 62 compases y del vídeo de guitarra. Se repiten los modelos de cada frase con ritmo regularizado. Se conserva el compás vacío del final.',
      ['En 2:46 observa cómo se separa el pulgar del índice. Practica solo los bajos antes de sumar los agudos.','En 9:43 revisa la postura de La menor. Evita levantar todos los dedos a la vez.']);
    const arp=seq=>seq.split(' ').map((x,i)=>x+([0,1,4,5,6,9].includes(i)?' -':'')).join(' ');
    const c='53 - 30 - 10 21 - 63 64 - 43 23 - 34 43 -',am='50 - 42 - 21 32 - 63 62 - 41 32 21 32 41 32';
    const f=x=>arp('61 53 32 '+x+' 53 21 53 32 '+x+' 61');
    const dim=arp('62 41 32 41 62 21 41 32 41 62'),g=arp('63 40 20 30 40 21 34 40 21 62');
    const shortAm='50 - 42 - 21 32 - 63 62 - 41 21 - 32 41 -';
    const openG=arp('63 40 20 30 40 63 40 21 20 62');
    const phrase=(x,variation=false)=>[c,variation?shortAm:am,f(x),dim,variation?openG:g];
    const bridge=[arp('62 42 21 32 42 64 43 23 34 43'),arp('50 42 21 32 42 64 42 21 34 42'),
      arp('63 42 21 34 42 62 41 21 32 41'),f('30'),dim,g];
    for(const i of [1,2]){
      a.tab('Motivo '+i,'Ensaya la primera pareja de compases. Escucha el movimiento cromático de la sexta cuerda.',phrase('45'));
      a.tab('Variaciones '+i,'En Fa cambia la cuarta cuerda del traste tres a la cuerda al aire en la segunda vuelta.',[...phrase('43',true),...phrase('30',true)]);
      a.tab('Enlace '+i,'En el cuarto compás empieza en la sexta cuerda. El pulgar conduce el cambio de posición.',[c,shortAm,f('43'),...bridge]);
    }
    a.tab('Vuelta final','Toca dos frases de cinco compases. En la segunda vuelve a la tercera cuerda al aire en Fa.',[...phrase('43',true),...phrase('30',true)]);
    a.tab('Cierre','Después de los dos motivos iniciales, termina en Fa y cuenta el último compás en silencio.',
      [c,shortAm,'11213253 - - 2030 - - r - 11213253 - - 2030 - - - -','- - - - - - - - - - - - - - - -']);
    for(const n of [1,6,11,16,25,30,35,40,49,54,59]){
      a.labels(n,[[0,'C'],[2,'G#dim7']]);
      a.labels(n+1,[[0,'Am7'],[2,'F#dim7']]);
      a.labels(n+2,[[0,'F']]);
      if([16,40,59].includes(n))continue;
      a.labels(n+3,[[0,'D#dim'],[2,'F#dim7']]);
      a.labels(n+4,[[0,'G']]);
    }
    for(const n of [19,43]){
      a.labels(n,[[0,'F#m7♭5'],[2,'G#dim7']]);
      a.labels(n+1,[[0,'Am'],[2,'E/G#']]);
      a.labels(n+2,[[0,n===19?'Cmaj7':'C/G'],[2,'F#dim7']]);
      a.labels(n+3,[[0,'F']]);
      a.labels(n+4,[[0,'D#dim'],[2,'F#dim7']]);
      a.labels(n+5,[[0,'G']]);
    }
    return a.finish();
  }

  function luna(){
    const a=arrange(4,120,0,'Guitarra acústica de la captura MTV Unplugged. Se conservan los 126 compases, las pausas y el Sol ligado del final. Los grupos de rasgueos se regularizaron donde la imagen no permite leer todos los ataques.',
      ['Desliza la postura de Fa dos trastes para llegar a Sol sexta. Mantén la primera al aire.','Cuenta las pausas en grupos de cuatro compases. Deja el clic encendido para volver a tiempo.']);
    const g='G6 alto',strum='↓ · ↓ ↑ ↓ ↑ · ↑ ↓ · ↓ ↑ ↓ ↑ · ↑';
    // La primera negra de la vuelta se toca antes del cambio a Fa.
    const pickup=[['Am',1,'↓ · · ·'],['Fmaj7',3,strum.split(' ').slice(4).join(' ')]];
    const loop=[pickup,g,'Am',g],chorus=[pickup,'Fmaj7',g,g];
    const pause=(name,n,tip,remaining=0)=>a.rhythm(name,tip,Array.from({length:n},(_,i)=>{
      const left=remaining+n-i;
      return [[left===1?'Entra en La menor →':'Faltan '+left,4,'·']];
    }));
    a.rhythm('Introducción','Toca La menor en el primer pulso y cambia a Fa en el segundo. En Fa y Sol usa las cuatro cuerdas agudas.',repeat(4,loop),strum);
    a.rhythm('Estrofa','Mantén la muñeca en movimiento entre los grupos de golpes.',repeat(4,loop),strum);
    a.rhythm('Precoro','Cuenta cuatro vueltas y prepárate para la pausa.',repeat(4,loop),strum);
    pause('Pausa corta',4,'Cuenta cuatro compases antes de volver a La menor.');
    a.rhythm('Coro','Abre con un pulso de La menor, pasa a Fa y toca dos compases de Sol. Repite cuatro veces.',repeat(4,chorus),strum);
    pause('Pausa instrumental',8,'Cuenta ocho compases. La guitarra sigue en silencio durante el precoro siguiente.',16);
    pause('Segundo precoro · espera',16,'Cuenta cuatro grupos de cuatro compases y vuelve a entrar en La menor.');
    a.rhythm('Regreso del coro','Retoma el gesto del primer coro y repítelo seis veces.',repeat(6,chorus),strum);
    a.rhythm('Final','Vuelve a La menor. Mantén el último Sol durante dos compases sin volver a pulsarlo.',[...repeat(2,loop),[[g,4]],[[g,4,'·']]],strum);
    return a.finish();
  }

  function takeOnMe(){
    const a=arrange(5,72,2,'Guitarra de la tablatura PDF, con cejillo en el segundo traste. Las figuras se ajustan a semicorcheas en compases de dos pulsos. La captura usa otra escritura. El curso de ukelele tiene su propio acompañamiento.',
      ['Pulsa la segunda cuerda al aire y deja caer el índice para el ligado. Mantén la presión del bajo.','Cuenta dos pulsos por compás. Ensaya los cambios de posición antes de unir los coros.']);
    const take=[
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 63 - 40 20 - 30 - - | 53 - - - 2452 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 63 - 40 20 - 30 - - | 1053 - - - 1252 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 63 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 63 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 30 - - | 203053 h21h42 42 2030 - - - -',
    '63 - 40 20 - 30 - - | 62 - 40 12 - - 23 - | 60 - 42 20 - 30 42 - | 60 - 42 20 2462 - - -',
    '63 - 55 23 - 34 - - | 52 - 44 - 1223 - 23 - | 60 - 42 20 - 30 42 - | 53 42 30 - 10 - 23 -',
    '63 - 40 20 - 30 - - | 243456 - 44 34 27 - - - | 283957 - 27 39 - - 49 - | 10213053 - - - - - - -',
    '63 - 55 23 - 34 - - | 62 - 40 12 - - 23 - | 53 - 42 10 - - 21 30 | 45 /47 27 - - - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 63 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 63 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 30 - - | 53 42 30 10 - - 23 -',
    '63 - 40 20 - 30 - - | 62 - 40 12 - - 23 - | 60 - 42 - 10 - 20 - | 2060 - - - 2462 - - -',
    '63 - 55 23 - 34 - - | 52 - 44 - 23 - 34 - | 60 - 42 20 - 30 42 - | 53 42 30 - 10 - 21 -',
    '63 - 40 20 - 30 - - | 56 - 34 - 2734 - - - | 283957 - 27 39 - - 49 - | 53 - 42 30 10 - - -',
    '63 - 55 23 - 34 - - | 62 - 40 12 - - 23 - | 1053 - 42 21 - - 10 - | 45 /47 27 - - - - -',
    '50 42 32 21 - 32 42 - | 62 - 40 32 - 12 23 - | 63 40 30 20 - 30 40 - | 203053 h21h42 - 42 233052 - - -',
    '50 42 32 21 - 32 42 - | 62 - 40 - 12 - 23 - | 63 - 40 20 - 30 40 - | 53 - 10 - 52 - 12 -',
    '50 42 32 21 - 32 42 - | 62 - 40 - 12 - 23 - | 50 42 32 21 - 32 42 - | 62 - 40 - 12 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 2063 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 60 - 42 20 - 10 - - | 60 - 42 30 63 - - -',
    '50 - 42 21 - 20 - h21 | 62 - 40 - 12 - 23 - | 2060 - - - - - - - | 10213053 - - - - - - -',
    '63 - 40 20 - 30 - - | 62 - 40 12 - - 23 - | 60 - 42 - 10 - 20 - | 60 - 20 - 2462 - - -',
    '63 55 45 23 - 34 23 - | 52 44 34 23 - 34 44 - | 60 - 42 20 - 30 42 - | 53 42 30 10 - 21 30 -',
    '63 55 45 23 - 34 23 - | 243456 44 34 27 - 34 44 - | 283957 - 27 39 - - 49 - | 53 - 42 30 10 - - -',
    '63 - 55 23 - 34 45 - | 52 44 34 23 - 12 23 - | 60 - 42 20 - 30 42 - | 53 42 30 10 - 21 30 -',
    '63 - 45 - 23 - 34 - | 243456 - 44 34 27 34 44 - | 283957 - 27 39 - - 49 - | 10213053 - - - - - - -',
    '63 - 55 23 - 34 45 - | 52 44 34 23 - 12 23 - | 60 - 42 20 - 30 42 - | 53 42 30 10 - 21 30 -',
    '63 - 55 23 - 34 45 - | 62 - 32 10 h12 - - - | 10213053 - - - - - - -',
    ];
    function part(name,start,end,tip){
      a.tab(name,tip,take.slice(start-1,end).flatMap(line=>line.split(' | ')));
    }
    part('Introducción',1,2,'Sostén el bajo de quinta cuerda mientras ligas la segunda.');
    const verse='Alterna el pulgar entre quinta y sexta. No cortes la nota aguda al cambiar.';
    const chorus='Prepara la posición de la mano izquierda antes de pulsar dos cuerdas juntas.';
    part('Estrofa 1',3,5,verse);
    part('Coro 1',6,9,chorus);
    part('Estrofa 2',10,12,verse);
    part('Coro 2',13,16,chorus);
    part('Puente',17,19,'Localiza los trastes altos antes de subir. Mantén el pulso del bajo.');
    part('Estrofa 3',20,22,verse);
    part('Coro 3',23,26,chorus);
    part('Cierre',27,29,'Deja que suenen juntas las cuatro notas del último acorde.');
    // Los cifrados del PDF corresponden a las posiciones antes de transponer.
    const mark=(n,keys)=>keys.split(' ').forEach((key,i)=>a.labels(n+i,[[0,key]]));
    [1,5,65,69].forEach(n=>mark(n,'Am D/F# G C'));
    [9,37,77].forEach(n=>{
      [n,n+4,n+8].forEach(start=>mark(start,'Am D/F# Em'));
      a.labels(n+3,[[1,'G5']]);a.labels(n+7,[[1,'G5']]);a.labels(n+11,[[0,'C']]);
    });
    mark(73,'Am D/F# Am D/F#');
    [21,49,89].forEach(n=>{
      mark(n,'G D/F# Em');
      mark(n+4,'G Bm7 Em C');
      mark(n+8,'G B7/D# Em C');
    });
    a.labels(115,[[0,'C']]);
    return a.finish();
  }

  function volarJara(){
    const a=arrange(6,67,7,'Acompañamiento de guitarra de la partitura de Víctor Jara, páginas 75 y 76. Cejillo en 7. Los nombres indican el acorde que se oye y los diagramas muestran la postura desde el cejillo. La quena, la voz y el bombo quedan fuera de la guía.',
      ['El original indica negra a 100. Marca dos pulsos grandes por compás a unos 67 BPM y divide cada uno en tres.','Em suena con postura de La menor. Para Bm usa Mi menor. El rasgueo del compás 9 se mantiene donde la partitura da solo el cifrado.','Sigue las dos casillas de cada repetición. Tras el primer cierre vuelve al inicio y en la segunda vuelta deja sonar el Mi menor final.']);
    const f='F#m/B',e='Em',b='Bm';
    const full='↓ ↑ ↓ X ↓ ↑';
    // Cifrado en tono de concierto. La guitarra transpone las posiciones siete trastes.
    const mapped={'F#m/B':['0xx432','---321'],Em:shapes.Am,Bm:shapes.Em,G:shapes.C,
      B:['022100','-231--'],Am:['xx0231','---231']};
    const section=(name,tip,bars,pattern=full)=>a.rhythm(name,tip,bars,pattern,{meter:'6/8',beats:2,sub:3,shapes:mapped});
    const opening=section('Apertura','Un ataque largo por compás. Deja vibrar el bajo de sexta y cambia a la quinta en Mi menor.',[f,e,f,e],'↓');
    // Compases 5–8 con la primera casilla. En la segunda vuelta se salta al 9.
    const arp=a.tab('Entrada de la quena','Pulsa el bajo junto con la primera. Repite primera, segunda y tercera sin cortar el bajo.',
      ['1260 23 34 12 23 34','1050 21 32 10 21 32','1260 23 34 12 23 34'],'6/8',3);
    const arpEnd=a.tab('Primera salida del arpegio','Toca este compás solo en la primera vuelta. Vuelve al compás 5.',['1050 21 32 10 21 32'],'6/8',3);
    const cue=section('Entrada al canto','Repite tres compases de arpegio y entra aquí. Cuenta uno y a, dos y a. Apaga en el segundo pulso.',[e,b,e,b,e,e]);
    const swap=[[e,1,'↓ ↑ ↓'],[b,1,'X ↓ ↑']];
    const verse=section('Estrofas','Mantén Mi menor hasta el cambio del compás 18. En 27 y 28 cambia de posición cada tres corcheas.',[e,e,e,b,e,e,f,e,f,e,'G','B',swap,swap]);
    const ending=section('Primera casilla','En la primera vuelta del verso, toma aire y vuelve al compás 15. En la segunda, pasa al 30.',[e]);
    const link=section('Segunda casilla y enlace','Prepara la postura de Fa sostenido menor sobre Si mientras cuentas el último grupo de tres.',[e,e,f,e,f,e,e,f,e,f,e]);
    const refrain=section('Estribillo','Para La menor usa la postura de Re menor. Toca dos veces esta frase. En la segunda pasa directamente al compás 49.',['Am','Am','G','G','B','B','B']);
    const chorusEnd=section('Vuelta del estribillo','Un compás de Mi menor antes de repetir desde el 41.',[e]);
    const reply=section('Respuesta','Alterna Mi menor y Fa sostenido menor sobre Si. Pasa a Si menor al final de la frase.',[e,f,e,f,e,b,e]);
    const back=section('Primera salida','En el compás 57, un solo ataque y un respiro antes de retomar la apertura.',[b,[[e,2,'↓ · · · · ·']]]);
    const last=section('Segunda salida','Al terminar la segunda vuelta sustituye los compases 56 y 57 por este acorde. Deja que se apague.',[e],'↓');
    [5,6,7,8].forEach(n=>a.labels(n,[[0,n%2?f:e]]));
    const cycle=[opening,arp,arpEnd,arp,cue,verse,ending,verse,link,refrain,chorusEnd,refrain,reply];
    return a.finish([...cycle,back,...cycle,last]);
  }
  function hojasAcustica(){
    const a=arrange(2,80,0,'Acompañamiento de guitarra acústica en los 44 compases de la captura. Las flechas, los tresillos y la duración de algunos ataques son orientativos. Para practicar el punteo del tutorial, abre Solo y elige Punteo.',
      ['Toca solo las cuerdas con número. Las cruces indican un roce apagado.','En los compases 7 y 24 cuenta un solo pulso.','Al llegar al 35 deja pasar cuatro pulsos antes de entrar en Do.']);
    // Cada grupo separado por una barra vertical corresponde a una negra.
    const bar=line=>line.split('|').map(group=>{
      const hits=group.trim().split(' ');
      return hits.map(hit=>[hit,...Array(4/hits.length-1).fill('-')].join(' ')).join(' ');
    }).join(' ');
    const verse=shape=>bar('↓'+shape+'|↓'+shape+' ↑'+shape+'|↓'+shape+'|↑'+shape+' ↑'+shape+' - -');
    const cd=bar('↓1021304253|↑1021304253|↓12233240|↑12233240');
    const g7=bar('↓30405263 ↑132330|↑132330 ↓30405263|↑30 - ↓30405263 -|↓112030405263 - ↑112030405263 ↑112330405263');
    const low=bar('↓30405263 ↑132330|↓30405263 ↑30405263|↓30405263 - ↑30405263 ↑30405263|↑132330 ↓30405263');
    const maj=bar('↓1021324361 - - ↑10213243|↓1021324361 -|↓1021324361 ↑10213243|↓1021324361 ↑2132');
    const g=bar('↓132330405263 - - ↑132330|↓132330405263 -|↓132330405263 ↑132330|↓132330405263 ↑132330');
    const end=bar('↓132330405263 - - ↑132330|↓132330405263|-|-');
    for(const i of [1,2]){
      const n=i===1?1:18;
      a.tab('Estrofa '+i,'Deja la cuarta al aire en las dos posturas. En el último pulso junta las dos subidas.',
        repeat(2,[verse('10233440'),verse('11213240')]));
      a.tab('Bajo descendente '+i,'Mantén las agudas mientras bajas por la sexta. El último compás dura un solo pulso.',[
        '↓132330405263 - - - 5363 - ↓132330405263 - - 62 - -',
        '61 - - ↓102030425260 - - - - - - - 425260','425260 - -'
      ],'4/4 · 1/4',3);
      a.tab('Estribillo '+i,'Separa las cuatro cuerdas graves de Sol de la respuesta en las agudas. Cambia de Do a Re en el tercer pulso.',[cd,g7,cd,g7,cd,low]);
      a.tab('Salida del estribillo '+i,'En Fa mayor séptima suelta la primera cuerda. Deja sonar el último Sol.',[maj,g,maj,end]);
      for(let k=0;k<4;k++)a.labels(n+k,[[0,k%2?'Dm7':'Em7/D*']]);
      a.labels(n+4,[[0,'G'],[3,'G/F#']]);
      a.labels(n+5,[[0,'G/F'],[1,'Em']]);
      for(const j of [7,9,11])a.labels(n+j,[[0,'C'],[2,'D']]);
      for(const j of [8,10])a.labels(n+j,[[0,'G'],[3,'G7']]);
      for(const j of [12,13,14,15,16])a.labels(n+j,[[0,j%2?'Fmaj7':'G']]);
    }
    const stop=bar('↓1021304253|↑1021304253 - - X5|↓12233240 ↑12233240|X4 - ↓12233240 ↑12233240');
    // Doce subdivisiones para combinar el corte de semicorchea con el tresillo.
    const turn=['↓30405263','↑132330','↓102030405263','↓112030405263'].flatMap((hit,i)=>{
      const beat=Array(12).fill('-');beat[0]=hit;
      if(i===1)beat[9]='5263X4';
      if(i===2)beat[8]='↓30405263';
      if(i===3)beat[6]='↑1021304253';
      return beat;
    }).join(' ');
    const expand=grid=>grid.split(' ').map(t=>t+' - -').join(' ');
    a.tab('Solo · acompañamiento','Espera cuatro pulsos en el 35. En las cruces apoya la palma sobre las cuerdas indicadas y roza con la púa.',
      [expand(bar('r|-|-|-')),expand(cd),turn,expand(stop),turn,expand(cd),turn,expand(cd)],'4/4',12);
    for(const j of [36,38,40,42])a.labels(j,[[0,'C'],[2,'D']]);
    for(const j of [37,39,41])a.labels(j,[[0,'G'],[2,'G6'],[3,'G7'],[3.5,'C']]);
    a.tab('Cierre','Pasa la primera cuerda del aire al primer traste. En el acorde final evita la sexta y deja vibrar las otras cinco.',
      [bar('↓30405263 ↑132330|↑132330 ↓102030405263|-|↓112030405263 ↑112030405263'),bar('↓1020304254|-|-|-')]);
    a.labels(43,[[0,'G'],[1.5,'G6'],[3,'G7']]);
    a.labels(44,[[0,'C#m7♭5']]);
    const song=a.finish();
    const solo=song.sections.find(x=>x.tabMeasures[0].num===35);
    // El ejercicio de punteo en 12:42–12:54 no alarga el acompañamiento.
    const phrase=[
      '1[10] - - - 1[10] - 1[10] - 2[12] - 2[10] - 2[12] - - -',
      '2[10] - - - 2[10] - 28 - 39 - 28 - - - 39 -',
      '28 - 37 - 39 - 28 - 47 - 49 - 37 - 47 -',
      '45 - - - - - - - - - - - - - - -'
    ];
    solo.lead=phrase.map((grid,i)=>{
      const events=decode(grid,4);
      for(const e of events.slice(0,[2,1,0,0][i])){
        e.tech='bend';e.chordLabel='↑ 1 tono';
      }
      return {num:36+i,beats:4,sub:4,meter:'4/4',events,coachTip:i<2?
        'Tutorial 12:42 · Estira un tono desde el traste 10 hasta que suene como el 12. Ritmo adaptado para practicar.':
        'Tutorial 12:50 · Alterna la segunda y la tercera cuerda. Termina en el traste 5 de la cuarta.'};
    });
    return song;
  }

  function nubeVideo(){
    const a=arrange(0,123.33,0,'Acompañamiento ajustado al videoclip de 3:51. Empieza hacia 0:02 y termina con el Do de 3:40. Se omiten los sonidos ambientales. El rasgueo es una guía en subdivisión ternaria.',
      ['Cuenta cuatro pulsos y divide cada uno en tres. La subida cae en la última casilla.','Los tiempos de cada parte corresponden al videoclip. Para ver la técnica de apagado abre el tutorial en 0:25.']);
    const muted='↓ · · X · ↑ ↓ · · X · ↑',open='↓ · ↑ ↓ · ↑ ↓ · ↑ ↓ · ↑';
    const loop=repeat(4,['Am','F','C','C']),verse=['C',[['C',2,'↓ · · X · ↑'],['F',2,'↓ · ↑ · ↑ ·']]];
    const rhythm=(name,tip,bars,pattern)=>a.rhythm(name,tip,bars,pattern,{sub:3});
    rhythm('Introducción','0:02 · Alterna Do con un paso breve por Fa al final de cada dos compases.',repeat(4,verse),muted);
    rhythm('Estrofa','0:17 · Conserva el gesto de la introducción. Quédate en Do dos compases más para entrar en La menor.',[...repeat(4,verse),'C','C'],muted);
    rhythm('Antes del coro','0:37 · La menor, Fa y dos compases de Do. Repite cuatro veces y abre la mano al final.',loop,muted);
    rhythm('Coro abierto','1:08 · Deja vibrar los acordes. Mantén las subidas ligeras.',loop,open);
    rhythm('Tarareo','1:39 · Haz tres vueltas y baja la intensidad al final de la tercera.',loop.slice(0,12),open);
    rhythm('Pasaje suave','2:02 · Da un golpe por compás. Cuenta hasta cuatro incluso cuando el sonido se apague.',loop,'↓');
    rhythm('Regreso del coro','2:33 · Recupera las subidas y prepara Fa antes de terminar La menor.',loop,open);
    rhythm('Últimas vueltas','3:05 · Repite tres veces y prepara el regreso a Do.',loop.slice(0,12),open);
    rhythm('Salida','3:28 · Recupera el gesto del inicio durante tres vueltas.',repeat(3,verse),muted);
    rhythm('Último Do','3:40 · Toca una vez y deja que el acorde se apague.',['C'],'↓');
    return a.finish();
  }
  const build=()=>[nubeVideo(),luchin(),hojasAcustica(),vista(),luna(),takeOnMe(),volarJara()];
  return {catalog,build,arrange,shapes};
})();
