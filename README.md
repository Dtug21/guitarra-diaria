# Púa · Guitarra y ukelele
Escuela de guitarra personal con 124 lecciones en 12 áreas, 15 piezas de repertorio y un estudio con 13 versiones de 9 canciones. Incluye repaso espaciado, base de batería y bajo, evaluaciones, rutina diaria, tablatura, mástil en vivo, cuaderno a mano, grabadora, metrónomo y afinador. Funciona sin internet una vez instalada (PWA).

## Ukelele · v34

Elige **Empezar con ukelele** en la bienvenida, **Ukelele** en el menú lateral o **Aprender → Ukelele** en el teléfono. También puedes acceder desde Hoy, Progreso o el acceso directo del icono de Púa.

- En **Afinar**, elige Sol alto (G4) o Sol grave (G3) según la cuarta cuerda instalada. Las otras cuerdas son Do4, Mi4 y La4. El afinador analiza la cuerda seleccionada en el navegador sin grabarla. Puedes escuchar referencias sintetizadas sin micrófono.
- En **Practicar**, sigue siete ejercicios con cuatro pulsos de entrada. Selecciona una columna de la tablatura o usa las flechas para escucharla. Abre **Notas por cuerda y traste** para seguir el recorrido. La última práctica tiene ocho compases sin pausa.
- En **Acordes** hay doce diagramas de cuatro cuerdas y en **Mástil** puedes tocar las 64 posiciones entre el traste 0 y el 15. El diagrama indica dedos y la TAB indica trastes.
- **Mi avance** conserva tiempo, posición, intentos y mejor velocidad por ejercicio. Solo las pasadas completas desde el inicio permiten marcar **Sin parar**. La calidad se declara al finalizar. Dos pasadas seguidas al mismo tempo suben 5 BPM y una dificultad baja 5 BPM. El rango es de 35 a 160 BPM.
- Los datos están en `gd1.uke` y viajan en el respaldo de Progreso. Los ejercicios y las marcas de guitarra se mantienen separados. Las canciones del estudio siguen siendo arreglos de guitarra.

Los archivos `ukelele.js` y `ukelele.css` reutilizan el motor del metrónomo, el detector de tono y el mástil de `diapason.js`.

## Primeros pasos de guitarra · v33

Abre una terminal en esta carpeta y ejecuta `node local.cjs`. Mantén la ventana abierta mientras practicas. El sitio local usa `http://127.0.0.1:48932/index.html`. Puedes instalarlo desde el navegador. Usa el mismo perfil para volver a ver tu progreso.

1. Elige **Principiante** y afina antes de empezar. Si ya usabas la app, entra en **Aprender → Desde cero → Priorizar esta ruta**. Puedes seguir ensayando canciones desde la biblioteca.
2. **Hoy** propone el primer paso pendiente o retoma tu ejercicio. Los 12 pasos van desde pulsar una cuerda al aire hasta acompañar una canción. Ya en el paso 8 puedes tocar una pieza completa.
3. Sigue las instrucciones y activa **Vista de práctica**. Usa **Notas por cuerda y traste** para ver el mástil junto a la tablatura. El color sólido marca lo que suena y el contorno la posición. T indica el traste y D el dedo. Usa las flechas para aislar un cambio. El 0 se toca al aire y la línea superior representa la cuerda más fina.
4. En **Mástil** explora las 150 posiciones, elige una de seis afinaciones y cambia la notación. La vista de acordes usa afinación estándar. El reto empieza en los trastes 0 a 5 y se amplía hasta el 12 al acertar al menos 7 de 8 preguntas. Los ejercicios usan la afinación de su material. En el ensayo con cejillo la TAB sigue siendo relativa y el mapa indica la posición física y la altura real.
5. Al terminar, evalúa la calidad de la ejecución. Las vueltas con metrónomo registran ciclos de la guía. Las limpias las indicas tú. Con 70 % apruebas y con dos intentos al mismo tempo, cuatro vueltas limpias y al menos 85 % en cada uno, la app sugiere subir hasta la meta. Si fallas o haces menos de dos vueltas limpias, propone bajar. Las preguntas de teoría y notas se corrigen automáticamente.
6. En **Progreso** compara intentos, BPM, fechas y repaso. El historial conserva hasta 60 intentos por lección y muestra los últimos diez en el gráfico. Se mantienen los totales y marcas anteriores. Los datos previos a v33 no permiten reconstruir intentos individuales que nunca se guardaron.

El último ejercicio en curso conserva paso, tempo, vueltas y tiempo al pausar, salir o cada cinco segundos de práctica. Los cuestionarios incompletos se reinician. Abrir otro ejercicio reemplaza el punto de reanudación. La app conserva `gd1` y añade `study` e historial por ejercicio. **Progreso → Exportar progreso** guarda el archivo para recuperar o cambiar de dispositivo. Las tomas se exportan aparte. En la bienvenida, **Recuperar mi respaldo** importa el archivo de progreso. Antes de importar, exporta la sesión existente, porque se reemplaza. Borrar los datos del navegador puede eliminar la práctica.

## Ensayo

El servidor escucha solo en este PC. Ciérralo con Ctrl+C. El progreso local es independiente del de GitHub Pages. Exporta los datos antes de cambiar de origen o dispositivo.

1. En Canciones, elige una versión. Hoy retoma el último ensayo. La portada inicial es una sugerencia.
2. En Mi ruta, practica cada parte y marca las que ya salen. La misma marca aparece en Estudio detallado. En Enlaces, elige la aparición exacta y ajusta el primer y último compás.
3. En Ajustes, reduce la velocidad o retira ayudas. Completa repite la canción en bucle. Concierto hace una sola pasada y pregunta cómo salió. Si te pierdes, usa Marcar dificultad y sigue tocando.
4. En Progreso compara intentos y grabaciones. El micrófono se activa con permiso. Usa audífonos para reducir el sonido de la guía en el micrófono. Los ataques y la nota aislada son estimaciones orientativas. Los contratiempos también pueden ser intencionales.

### Lección guiada

**Estudio detallado** abre una lección por canción. Cada parte se aprende en orden: Escucha, Acordes o Notas, Ritmo, Cambios, Completa y Unir (los pasos dependen de si la parte lleva acordes, tablatura o ambos). Cada ejercicio cuenta la entrada, repite unas vueltas, se detiene y pregunta cómo salió: la respuesta ajusta la velocidad de a 5 %. Una parte cuenta como aprendida al salir limpia y completa a 80 % o más. El avance se guarda por canción junto a los datos del ensayo. El tablero anterior sigue en el botón **Tablero**.

`tutorial.js` arma la lección con los compases que ya existen en `studio.html` y usa su mismo reloj. `tutorial.css` define la vista.

`ruta.js` comparte los metadatos, portadas y estado. `biblioteca.js` conecta la escuela, el historial y los respaldos. `ensayo.js` usa el reloj del estudio. `ensayo.css` define ambas vistas. Para agregar versiones incluidas, mantén la ficha en `ruta.js` y el arreglo en `studio.html`. Las canciones importadas válidas aparecen al volver a la biblioteca.

## Archivos
- `pua.js` y `pua.css` gestionan la ruta inicial, los indicadores y la interfaz. `diapason.js` comparte notas, posiciones y cejillo entre escuela y ensayo. `icons/pua.svg` contiene el original del icono.
- `index.html`: la app (datos, vistas, audio, afinador, gráficas).
- `guitarra.js`: motor de sonido compartido: grabaciones reales y, si faltan, una cuerda modelada.
- `sonidos/`: 375 grabaciones de guitarra acústica (6 cuerdas, 3 intensidades), de [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound), licencia CC0. Recortadas a 7 s y convertidas a AAC 192 kbps. `indice.js` guarda la corrección de afinación y volumen de cada una.
- `studio.html`: Canciones → Estudio detallado (GuitarLab Studio). Lleva el CSS de Tailwind ya compilado: una clase nueva obliga a recompilarlo.
- `sw.js` + `manifest.webmanifest`: instalación y uso sin internet.
- `tests.html` ejecuta las pruebas automáticas. Usa un perfil de navegador de prueba, ya que se sustituyen temporalmente los datos y se restauran al final.

## Datos (en cada dispositivo)
localStorage `gd1` (progreso, no cambiar la clave), `gd1-notas` (cuaderno), `guitarlab_*` (Canciones) e IndexedDB `gd-audio` (grabaciones). Si un dato llega dañado se guarda copia en `<clave>-rescate`.

El ensayo se guarda en `gd-ensayo-1` por versión, hasta 200 resultados recientes por versión. La bitácora general mantiene sus entradas. El respaldo de progreso incluye además los datos del estudio y las letras guardadas. Exporta las tomas por separado y usa Importar para recuperarlas sin duplicar IDs. Los archivos contienen datos personales. Guárdalos en privado. Las tomas se eliminan individualmente desde Cuaderno.

## Antes de publicar
1. Ejecutar `tests.html` en un perfil de prueba y comprobar que todo pasa.
2. Revisar que `VERSION` de `sw.js` y `APP_VERSION` de `guitarra.js` coincidan, y que el caché incluya todos los archivos.
3. Usar el procedimiento de publicación del proyecto solo con autorización expresa de Diego.

## Gráficas de un ejercicio
`framesFor(L)` decide qué se dibuja. Si un ejercicio nuevo no sale de `seq`, `sc`, `cue` o `pat`, agrégalo en `DRILL` (por id o nombre).
