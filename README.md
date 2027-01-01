# Púa · Guitarra y ukelele
Escuela de guitarra personal: 110 lecciones en tres niveles y 30 canciones y piezas que se practican todas igual, en modo **Simple** o **Avanzado**. Incluye repaso espaciado, rutina diaria, evaluaciones, mástil, metrónomo, base de batería y bajo, afinador, cuaderno y grabadora. Funciona sin internet una vez instalada (PWA).

## Para quién
Al entrar se elige un punto de partida, que fija el nivel (`st.study.nivel`) y desde dónde parten las sugerencias. Se cambia en **Aprender**. Ninguna lección está bloqueada.

| Punto de partida | Nivel | Qué ofrece Hoy |
|---|---|---|
| Principiante | Básico | La ruta de 12 pasos, hasta tocar una pieza completa |
| Ya toco algo | Intermedio | Una canción y la rutina del día |
| Toco hace tiempo | Avanzado | Una canción más exigente, técnica y repaso |

Un nivel se termina con dos cosas: aprobar el 70 % de sus lecciones y tocar una canción de ese nivel en **Concierto** al 80 % o más, sin parar. Los objetivos están en `PROGRAMA` (`index.html`).

## Secciones
- **Hoy**: qué tocar ahora, la rutina, el repaso pendiente y los últimos 7 días.
- **Aprender**: el programa por niveles, Desde cero, Gimnasio, Manos (cuidado del pulgar y la muñeca), Folclore y Ukelele.
- **Canciones**: la biblioteca y **Mis canciones** (fichas propias y canciones con tablatura en JSON).
- **Cuaderno**: A mano, Bitácora con pendientes, Ideas con generador de progresiones, y Grabaciones.
- **Progreso**: Avance, Evaluaciones y Ajustes (sonidos, tema, rutina, respaldo y versión).
- **Mástil, Metrónomo y base, Afinador**: en la barra lateral o arriba en el teléfono.

## Practicar una canción
**Simple** enseña parte por parte en cuatro pasos: Escucha, Aprende, Toca y Une. Empieza lento, pregunta cómo salió y ajusta la velocidad. Las partes iguales se aprenden una sola vez. Una parte queda aprendida con una pasada limpia completa al 80 % o más.

**Avanzado** es para tocar: la canción entera se ve en una hoja que avanza sola con el pulso. Puedes tocarla **Completa**, por **Partes** (una o varias), en **Punto difícil** (repite los compases alrededor de un cambio) o en **Concierto** (una pasada sin parar que queda registrada). Arriba de la hoja se cambia el tamaño y se agrega tu letra. En **Ajustes** están la velocidad, las ayudas y la digitación fácil.

Cambiar de modo conserva la parte y la velocidad. El último modo elegido queda para la próxima canción.

Los arreglos son para práctica personal. La app no incluye letras: las pega o trae cada persona y quedan solo en su dispositivo.

Con teclado, en Avanzado: **Espacio** toca o pausa, **← →** cambian de parte, **↑ ↓** cambian la velocidad, **Inicio** vuelve al comienzo y **Esc** pausa o sale.

## Evaluaciones
Las lecciones prácticas muestran sus criterios antes de tocar y los usan para calificar. Cada «No» o «A veces» da un consejo. En las que tienen prueba de velocidad, las vueltas limpias valen la mitad. Los cuestionarios se corrigen solos y remiten a la lección que conviene repasar. Se aprueba con 70 %.

## Ukelele

Elige **Empezar con ukelele** en la bienvenida, **Ukelele** en el menú lateral o **Aprender → Ukelele** en el teléfono. También hay un acceso directo en el icono de Púa.

- En **Afinar**, elige Sol alto (G4) o Sol grave (G3) según la cuarta cuerda instalada. Las otras cuerdas son Do4, Mi4 y La4. El afinador analiza la cuerda seleccionada en el navegador sin grabarla. Puedes escuchar referencias sintetizadas sin micrófono.
- En **Practicar**, sigue nueve ejercicios con cuatro pulsos de entrada. Selecciona una columna de la tablatura o usa las flechas para escucharla. Abre **Notas por cuerda y traste** para seguir el recorrido. El paso siete reúne ocho compases sin pausa. Los dos últimos trabajan Luna y Take On Me. En este último hay un rasgueo a corcheas con apagados.
- En **Acordes** hay doce diagramas de cuatro cuerdas y en **Mástil** puedes tocar las 64 posiciones entre el traste 0 y el 15. El diagrama indica dedos y la TAB indica trastes.
- **Mi avance** conserva tiempo, posición, intentos y mejor velocidad por ejercicio. Solo las pasadas completas desde el inicio permiten marcar **Sin parar**. La calidad se declara al finalizar. Dos pasadas seguidas al mismo tempo suben 5 BPM y una dificultad baja 5 BPM. El rango es de 35 a 160 BPM.
- Los datos están en `gd1.uke` y viajan en el respaldo. Los ejercicios y las marcas de guitarra se mantienen separados. Las canciones del estudio siguen siendo arreglos de guitarra.

Los archivos `ukelele.js` y `ukelele.css` reutilizan el motor del metrónomo, el detector de tono y el mástil de `diapason.js`.

## Archivos
- `index.html`: la app (lecciones, programa, vistas, audio, afinador). `pua.js` lleva la ruta inicial, Hoy y los indicadores. `criterios.js`, los criterios de evaluación.
- `biblioteca.js`: tarjetas de canciones, apertura del estudio y respaldos.
- `studio.html`: la pantalla de una canción. `motor.js` es el reloj y el sonido; `tutorial.js`, el modo Simple; `ensayo.js`, el Avanzado; `hoja.js`, la hoja y las letras.
- `repertorio.js`, `canciones.js` y `piezas.js`: los arreglos, todos con el mismo formato. `ruta.js`: catálogo, referencias y avance por canción. Una canción nueva necesita su arreglo y su línea en el catálogo.
- `diapason.js`: notas, posiciones y cejillo. `folclore.js` y `ukelele.js`: sus talleres. `manos.js`: ejercicios para el pulgar y la muñeca, con sus fuentes.
- `guitarra.js` y `sonidos/`: 375 grabaciones de guitarra acústica de [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound), licencia CC0, y una cuerda modelada si faltan.
- `sw.js` y `manifest.webmanifest`: instalación y uso sin internet.

`framesFor(L)` decide la gráfica de un ejercicio. Si no sale de `seq`, `sc`, `cue` o `pat`, se agrega en `DRILL`.

## Datos (en cada dispositivo)
localStorage `gd1` (progreso, **no cambiar la clave**), `gd1-notas` (cuaderno), `gd-ensayo-1` (avance por canción), `guitarlab_*` (letras y canciones propias) e IndexedDB `gd-audio` (grabaciones). Los datos de funciones retiradas se conservan y siguen en el respaldo. Un dato dañado se copia en `<clave>-rescate`. Los respaldos son personales: guárdalos en privado.

## Probar y publicar
1. `node local.cjs` abre la app en `http://127.0.0.1:48932/index.html`. Se cierra con Ctrl+C.
2. Abrir `tests.html` en un perfil de prueba y comprobar que todo pasa.
3. `VERSION` de `sw.js` y `APP_VERSION` de `guitarra.js` deben coincidir, y `FILES` incluir todos los archivos.
4. Publicar solo con el sí de Diego.
