/* Púa · Arreglos de estudio a partir de los materiales aportados.
   El catálogo también se usa en la portada. Solo el estudio expande los compases. */
const Canciones=(()=>{
  const catalog=[
    ['nubecita','Nubecita','Wuicho Kun','Rasgueo · Tutorial',2,1],
    ['luchin','Luchín','Víctor Jara','Arpegio · Cejillo 1',4,2],
    ['todas-las-hojas','Todas las hojas son del viento','Pescado Rabioso','Acompañamiento',3,5],
    ['a-primera-vista','A primera vista','Pedro Aznar','Arpegio guiado',4,4],
    ['luna','Luna','Zoé','MTV Unplugged · Base',2,0],
    ['take-on-me','Take On Me','a-ha','Unplugged · Cejillo 2',4,3],
    ['deja-volar','Deja la vida volar','Pedro Aznar','Estudio parcial · Cejillo 2',4,7],
    ['volar-jara','Deja la vida volar','Víctor Jara','Cachimbo · Cejillo 7',4,2]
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
      const notes=Array.from(token.matchAll(/([1-6])(\d)/g),m=>({s:+m[1],f:+m[2]}));
      const tech=token==='-'||token==='r'?'rest':token.includes('h')?'hammer-on-target':token.includes('/')?'slide':'let-ring';
      let end=i+1;
      while(slots[end]==='-')end++;
      events.push({beat:i/sub,dur:(end-i)/sub,notes,tech});
    });
    return events;
  }
  function arrange(index,bpm,capo,intro,bullets){
    const [id,title,artist,version,level]=catalog[index], sections=[],chords={};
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
        const meter=options.meter||parts.reduce((sum,p)=>sum+p[1],0)+'/4';
        let offset=0;
        return parts.map(([chord,beats,strum='↓'])=>{
          if(strum!=='·'&&!chords[chord])chords[chord]=voicing(chord,options.shapes);
          const beatOffset=offset;
          offset+=beats;
          const rest=strum==='·'&&!chords[chord];
          return {num:n,meter,beats,sub:options.sub||4,beatOffset,chord:rest?'Silencio':chord,strum,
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
      return {id,title:id==='volar-jara'||id==='deja-volar'?title+' · '+artist:title,artist,studyNote:intro,partial:index===6,tuning:'EADGBE',capo,chords,sections,transitions:{},specialChords:[],
        form:form||sections.map(s=>s.id),guide:{title:'Cómo tocar '+title,intro,stages,
          techniques:[{title:'Manos y pulso',bullets}]}};
    }
    return {tab,rhythm,labels,finish};
  }

  function nube(){
    const a=arrange(0,120,0,'Acompañamiento del tutorial de Wuicho Kun. El tempo y el reparto de los golpes son orientativos. Practica el contraste entre estrofa, coro y pasaje suave.',
      ['Ensaya el apagado del minuto 0:25 sobre Do. X es un golpe seco.','En el coro, levanta la palma y conserva el movimiento.','Adorno opcional de 3:44. En Do, pisa la cuarta cuerda en el segundo traste con el medio después de pulsarla al aire.']);
    const muted='↓ · X ↑ X ↑ ↓ ·',loop=repeat(4,['Am','F','C','C']);
    const verse=a.rhythm('Estrofa · con apagados','Cuenta cuatro pulsos en Do. En el compás siguiente cambia a Fa en el tercer pulso y vuelve a Do al empezar la frase.',
      repeat(4,['C',[['C',2,'↓ · X ↑'],['F',2,'X ↑ ↓ ·']]]),muted);
    const pre=a.rhythm('Antes del coro','Desde 1:41, mantén el golpe seco. Quédate dos compases en Do al final de cada vuelta.',loop,muted);
    const chorus=a.rhythm('Coro · abierto','Desde 2:16, deja sonar las cuerdas. Adelanta la mano izquierda al cambio de La menor a Fa.',loop);
    const hum=a.rhythm('Tarareo','Mantén la vuelta de cuatro compases durante el tarareo de 2:50. Baja la intensidad al final.',loop.slice(0,4));
    const soft=a.rhythm('Pasaje suave','Desde 3:00, da un solo golpe largo por compás. Cuenta en voz baja hasta volver al coro abierto.',loop,'↓');
    return a.finish([verse,pre,chorus,hum,soft,chorus]);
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

  function hojas(){
    const a=arrange(2,80,0,'Base de los 44 compases de la captura. El descenso y el cierre se estudian en tablatura. La estrofa y el estribillo tienen rasgueos simplificados. En el solo se toca la base de la guitarra acústica.',
      ['La primera postura del vídeo de D.A.M. se ve en 1:23. En Em7/D* toca solo las cuatro primeras cuerdas (xx0430).','Practica el descenso Sol, Fa sostenido, Fa, Mi sin apretar las cuerdas agudas.','En el solo de 11:06 del vídeo, sigue los acordes de la base.']);
    const cd=[['C',2,'↓ · ↓ ↑'],['D',2,'↓ · ↓ ↑']],gg=[['G',3,'↓ · ↓ ↑ ↓ ·'],['G7',1,'↓ ↑']];
    const turn=[['G',1],['G6',1],['G7',1],['C',1]],cut=[['C',2,'↓ · ↓ X'],['D',2,'↓ ↑ X ↑']];
    for(const i of [1,2]){
      a.rhythm('Estrofa '+i,'Alterna las dos posturas de cuatro cuerdas. Mantén el pulgar sobre la cuarta.',repeat(2,['Em7/D*','Dm7']),'↓ · ↓ ↑ ↓ · ↓ ↑');
      a.tab('Bajo descendente '+i,'Toca Sol y sostén el acorde. Baja por la sexta cuerda del tercer traste al segundo, al primero y al aire. El compás de enlace dura un solo pulso.',
        ['132330405263 - - - - - - - 132330405263 - - - 62 - - -',
         '61 - - - 102030425260 - - - - - - - - - 425260 -','425260 - - -'],'4/4 · 1/4');
      const start=i===1?5:22;
      a.labels(start,[[0,'G'],[3,'G/F#']]);
      a.labels(start+1,[[0,'G/F'],[1,'Em']]);
      a.rhythm('Estribillo '+i,'Reparte Do y Re en mitades. Cambia a Sol séptima en el cuarto pulso.',[cd,gg,cd,gg,cd,'G','Fmaj7','G','Fmaj7','G']);
    }
    a.rhythm('Solo · acompañamiento','Cuenta un compás en silencio. En los cortes con X, detén las cuerdas sin perder el pulso.',
      [[['Silencio',4,'·']],cd,turn,cut,turn,cd,turn,cd]);
    a.tab('Cierre en la guitarra acústica','En Sol alterna el bajo y las cuerdas agudas. Deja la primera al aire, añade el índice en el primer traste y termina con la quinta cuerda en el cuarto traste.',
      ['30405263 - - - 132330 - 132330 - 102030405263 - - - 112030405263 - 112030405263 -','1020304254 - - - - - - - - - - - - - - -']);
    a.labels(43,[[0,'G'],[2,'G6'],[3,'G7']]);
    a.labels(44,[[0,'C#m7♭5']]);
    return a.finish();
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
    const a=arrange(4,120,0,'Guitarra acústica de la captura MTV Unplugged. Base a corcheas con la entrada de Fa simplificada. Los huecos de esta pista se cuentan en silencio para practicar la reentrada. La versión de ukelele está en su curso.',
      ['Desliza la figura de Fa mayor séptima dos trastes para tocar Sol sexta. La primera sigue al aire.','Cuenta las pausas en grupos de cuatro compases. Mantén el metrónomo encendido.']);
    const g='G6 alto',loop=['Fmaj7',g,'Am',g],chorus=['Fmaj7',g],strum='↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑';
    const pause=(name,n,tip,remaining=0)=>a.rhythm(name,tip,Array.from({length:n},(_,i)=>{
      const left=remaining+n-i;
      return [[left===1?'Entra en Fa →':'Faltan '+left,4,'·']];
    }));
    a.rhythm('Introducción','Toca las cuatro cuerdas agudas en Fa y Sol. Añade la quinta en La menor.',repeat(4,loop),strum);
    a.rhythm('Estrofa','Conserva la alternancia de la muñeca, incluso en el cambio de posición.',repeat(4,loop),strum);
    a.rhythm('Precoro','Cuenta cuatro vueltas y prepárate para el primer descanso.',repeat(4,loop),strum);
    pause('Pausa corta',4,'Cuenta cuatro compases de cuatro pulsos antes de volver a Fa.');
    a.rhythm('Coro','Alterna Fa y Sol sin volver a La menor.',repeat(8,chorus),strum);
    pause('Pausa instrumental',8,'Cuenta ocho compases. La guitarra sigue en silencio durante el precoro siguiente.',16);
    pause('Segundo precoro · espera',16,'Cuenta cuatro grupos de cuatro compases y vuelve a entrar en Fa.');
    a.rhythm('Regreso del coro','Entra en Fa después del silencio largo. Acentúa el primer golpe de cada grupo.',repeat(12,chorus),strum);
    a.rhythm('Final','Recupera La menor y mantén el último Sol durante dos compases. El compás 126 prolonga el anterior sin un ataque nuevo.',[...repeat(2,loop),[[g,4]],[[g,4,'·']]],strum);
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

  // Los acordes del PDF de Aznar llevan trastes absolutos. La tablatura de Púa
  // utiliza posiciones relativas al cejillo y el motor suma esos dos trastes.
  function volar(){
    const a=arrange(6,80,2,'Estudio parcial de la versión de Pedro Aznar con cejillo en el segundo traste. Se muestran posiciones relativas al cejillo. En el coro se conserva el salto a las séptimas agudas. El PDF advierte que pueden faltar acordes del coro. Los tiempos son de práctica y se muestran en cuatro pulsos. La partitura de Víctor Jara usa otro arreglo.',
      ['En la introducción alterna el pulgar en la quinta con el índice en la tercera. Deja vibrar la cuerda al aire.','Estudia por separado las posiciones de séptima del coro. Elige una velocidad que te permita llegar al siguiente bajo.']);
    const ost='54 55 57 30 - 55 54 30 - 55 57 30 - 55 54 30';
    a.tab('Introducción','Espera medio pulso antes del primer bajo. Repite la figura sin apagar la tercera cuerda.',
      ['- - 57 30 - 55 54 30 - 55 57 30 - 55 54 30',ost,ost,ost]);
    a.tab('Entrada de la voz','Al subir al traste nueve pasa de la tercera cuerda al aire a la segunda.',
      [ost,ost,'54 55 57 20 47 56 20 47 59 20 47 56 20 47 53 30','42 55 30 44 57 - 30 55 54 - 30 55 57 30 - -']);
    const aznar={Bm:shapes.Am,A:['355433','134211'],'G#7♭5':['2x221x','2-341-'],
      'C#7':['x24242','-13141'],D7:['x35353','-13141'],G7:[[-1,8,10,8,10,8],'-13141'],
      'F#7':['x79797','-13141'],B7:shapes.A7,Bm7:['x02010','--2-1-'],'F#m':shapes.Em};
    const pair=(x,y)=>[[x,2],[y,2]];
    a.rhythm('Coro · aproximación','Usa golpes largos. Practica primero los cambios de séptimas y luego une las dos vueltas.',
      repeat(2,['Bm','A',pair('G#7♭5','C#7'),[['D7',1],['C#7',1],['G7',1],['F#7',1]]]),'↓',{shapes:aznar});
    a.rhythm('Respuesta','Haz dos pulsos por postura y deja sonar el último Fa sostenido menor.',
      [pair('B7','A'),pair('G#7♭5','F#m'),pair('Bm7','A'),pair('G#7♭5','F#m')],'↓',{shapes:aznar});
    return a.finish();
  }

  function volarJara(){
    const a=arrange(7,67,7,'Acompañamiento de guitarra de la partitura de Víctor Jara, páginas 75 y 76. Cejillo en 7. Los nombres indican el acorde que se oye y los diagramas muestran la postura desde el cejillo. La quena, la voz y el bombo quedan fuera de la guía.',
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
  const build=()=>[nube(),luchin(),hojas(),vista(),luna(),takeOnMe(),volar(),volarJara()];
  return {catalog,build};
})();
