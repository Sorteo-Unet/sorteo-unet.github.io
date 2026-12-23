# Guía para agentes

Sitio estático del sorteo, publicado con GitHub Pages desde la rama `main`. No hay paso de compilación ni dependencias.

## Estructura

- `disenos/inicial/` y `disenos/casino/`: los dos diseños de la página, cada uno completo (`index.html`, `css/`, `js/`, `img/`, `fuentes/`). `inicial` es el oscuro con neón; `casino` es el azul y menta con la ruleta realista.
- `index.html`: página que se publica. **Se genera, no se edita**: `python disenos/cambiar.py inicial` o `python disenos/cambiar.py casino`. Hay que repetirlo después de editar el `index.html` de un diseño.
- Las rutas `js/`, `css/`, `img/` y `fuentes/` de la lista que sigue están dentro de cada diseño, salvo las del panel.
- Solo en `casino`: `css/tema.css` (colores y composición, encima de `estilos.css`), `js/vida.js` (red neuronal, nieve y toques), `js/fuegos.js` (todos los fuegos artificiales y «¡Feliz Navidad!»), `js/juego.js` (giro de práctica), `js/simbolos.js` (símbolos de las filas sin ganador), `js/arbol.js` y `js/motor-arbol.js` (árbol 3D en WebGL; sus lienzos están en `#cielo`, detrás de los textos: el del árbol y el de la lluvia de hojas de la entrada, que cubre toda la portada para que nada se corte y se retira al terminar; sin WebGL se ve `img/arbol.webp`; un click lanza «¡Feliz Navidad!» y no se arrastra), `js/inscritos.js` (contador de inscritos) e `img/ruleta/` (piezas de la ruleta).
- Lienzos a 120 en `casino`: `js/lienzos.js` los reparte, `js/hilo.js` los dibuja en un hilo aparte con el bucle de `js/ritmo.js`, y cada dibujo es un `js/motor-*.js` registrado en `js/motores.js`. Un motor no puede usar `document`: la página le pasa medidas y órdenes con lo que devuelve `montar()`. Todos se detienen con la pestaña oculta y mientras la escena del ganador ocupa la pantalla. La escena también va así: `js/escena.js` pone los textos y el sonido, `js/motor-escena.js` dibuja, y los dos calculan el mismo giro con `js/plan.js`.
- `config.js`: módulo ES. Exporta `SUPABASE_URL` y `SUPABASE_KEY` (clave publicable) y `SORTEO`, con fechas, enlace del formulario, cuentas de Instagram, organizadores, ganadores, bases y `contadorDesde` (con cuántos inscritos aparece el contador). `SORTEO` es lo que editan los organizadores.
- `js/pagina.js`: fechas, cuenta regresiva, estados de la página (`pronto`, `programado`, `abierto`, `cerrado`, `finalizado`), bases, organizadores y ganadores.
- `sorteo.ics`: el evento que guarda «Recordármelo» en iPhone. En Android y computador se arma un enlace a Google Calendar en `js/pagina.js`. Si cambia la fecha del sorteo, hay que cambiarla también en `sorteo.ics`.
- `img/portada.jpg`: imagen que sale al compartir el enlace. `img/icono-*.png` e `img/app.webmanifest`: ícono al guardar la página en el teléfono.
- `js/efectos.js`: animaciones (fondo de circuito y nieve, guirnalda, árbol, cupones, cintas, revelado al desplazar, barra fija, confeti). Cada efecto es una función independiente.
- `js/ruleta.js`: consulta a Supabase y, cuando un administrador inicia el sorteo, presenta a cada ganador.
- `js/escena.js`, `css/escena.css`: animación a pantalla completa del giro y del ganador. `presentar()` calcula el giro completo antes de empezar y resuelve al terminar o al cerrarla.
- `js/sonido.js`: sonido de esa animación, generado con Web Audio (sin archivos).
- `js/altavoz.js`: cuándo suena. Viene activado; como los navegadores no dejan sonar nada sin un toque, el primero en cualquier parte de la página lo deja listo, y si nadie ha tocado la escena muestra «Toca para oír». Quien lo silencia sigue en silencio hasta recargar.
- `js/ensayo.js`: sorteo de mentira para `?ensayo`; no toca la base de datos.
- `css/estilos.css`: estilos, pensados primero para teléfono.
- `admin.html`, `js/admin.js`, `css/admin.css`: panel privado de los administradores. Entra con usuario de Supabase Auth; los permisos los comprueba la base de datos, no la página.
- `img/`, `fuentes/`: recursos.
- `supabase/migrations/`: esquema de la base de datos (tablas con RLS y funciones `estado_sorteo`, `ganadores`, `participantes_ruleta`, `iniciar_sorteo`, `girar`, `moderar`, `registrar_formulario`).
- `formulario/enviar-a-supabase.gs`: Apps Script del formulario de Google; envía cada respuesta a `registrar_formulario`.

## Verificación

- Vista previa: `python3 -m http.server 8000` y abrir http://localhost:8000.
- Simular una fecha: `?ahora=2026-12-24T13:00:00-04:00`. Ensayar el sorteo: `?ensayo` (cuatro ganadores) o `?ensayo=1`.
- Revisar en ancho de teléfono (390 px) y de escritorio, y en todos los estados, antes de subir cambios.
- Revisar también en Safari: en iPhone todos los navegadores usan su motor, y hay fondos que Chrome pinta y Safari no.
- Medir la fluidez en Safari contando las imágenes distintas por segundo que se ven en una ventana real (WKWebView y ScreenCaptureKit): `requestAnimationFrame` siempre dice 60. Alternar la versión nueva con la anterior, porque la cifra cambia con la carga y la batería del equipo. Una máquina virtual no da 120; ahí solo sirve comparar milisegundos por cuadro.

## Decisiones de los organizadores

- La meta es 120 imágenes por segundo en las pantallas que las dan. Un efecto nuevo no puede bajar esa cifra.
- Los cambios de diseño se le muestran a Roberth y se publican cuando los aprueba.
- Solo se pide seguir a `@ceie_unet` y comentar la publicación. La página no enlaza esa publicación: es Instagram el que lleva a la página.
- El aviso de que Instagram no avala el sorteo se retiró del pie y de las bases a pedido de Roberth.
- El correo de «Quedaste inscrito» lo hace Ernesto en el Apps Script.

## Reglas

- Si piden «vuelve al diseño inicial» o «vuelve al segundo diseño» (`casino`), ejecuta `disenos/cambiar.py` con ese nombre y sube solo el `index.html` de la raíz.
- `config.js` es común a los dos diseños: el premio, las fechas y las bases se cambian una sola vez ahí, pero los textos fijos están en el `index.html` de cada uno.
- Rutas siempre relativas. El sitio vive en la raíz de https://sorteo-unet.github.io/.
- `js/pagina.js` y `js/efectos.js` se cargan como módulos, en ese orden; la página necesita un servidor HTTP, no se abre con `file://`.
- El repositorio es público: nada de datos de participantes, contraseñas, cupones ni claves secretas.
- Las fechas se muestran en hora de Venezuela (`America/Caracas`), sin depender del reloj del visitante.
- Nombres de clases, funciones y textos en español.
- Al cambiar un archivo de `css/` o `js/`, sube el número de `?v=` en `index.html`: GitHub Pages deja los archivos en caché 10 minutos y sin eso los visitantes mezclan versiones. Si un cambio de `config.js` tiene que verse al instante, sube también el número en el `import` de `js/pagina.js`. Los `import` de `js/ruleta.js` y `js/escena.js` llevan su propio `?v=`.
- Safari limita a 60 lo que se anima con `requestAnimationFrame`, aunque la pantalla dé 120. Para llegar a 120, anima con CSS o `element.animate()` (solo `transform` y `opacity`) o dibuja en un motor de `js/lienzos.js`.
- Animar solo `transform` y `opacity` en CSS; los efectos de hover van dentro de `@media (hover: hover) and (pointer: fine)`.
- Las animaciones se muestran en todos los dispositivos. Quien quiera las pausa con el botón del pie: eso guarda `sorteo-animaciones = pausa` en `localStorage` y pone la clase `quieto` en `<html>`. Todo efecto debe detenerse con `quieto`.
- El contenido debe verse completo aunque `js/efectos.js` no cargue: las entradas de la portada son animaciones CSS y la clase `js` la pone el propio script.
