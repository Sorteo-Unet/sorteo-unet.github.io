# Guía para agentes

Sitio estático del sorteo, publicado con GitHub Pages desde la rama `main`. No hay paso de compilación ni dependencias.

## Estructura

- `index.html`: estructura y textos fijos.
- `config.js`: módulo ES. Exporta `SUPABASE_URL` y `SUPABASE_KEY` (clave publicable) y `SORTEO`, con fechas, enlace del formulario, cuentas de Instagram, organizadores, ganadores y bases. `SORTEO` es lo que editan los organizadores.
- `js/pagina.js`: fechas, cuenta regresiva, estados de la página (`pronto`, `programado`, `abierto`, `cerrado`, `finalizado`), bases, organizadores y ganadores.
- `js/efectos.js`: animaciones (fondo de circuito y nieve, guirnalda, árbol, cupones, cintas, revelado al desplazar, barra fija, confeti). Cada efecto es una función independiente.
- `js/ruleta.js`: consulta a Supabase y, cuando un administrador inicia el sorteo, presenta a cada ganador.
- `js/escena.js`, `css/escena.css`: animación a pantalla completa del giro y del ganador. `presentar()` calcula el giro completo antes de empezar y resuelve al terminar o al cerrarla.
- `js/sonido.js`: sonido de esa animación, generado con Web Audio (sin archivos). Solo suena si la persona toca «Activar sonido».
- `js/ensayo.js`: sorteo de mentira para `?ensayo`; no toca la base de datos.
- `css/estilos.css`: estilos, pensados primero para teléfono.
- `admin.html`, `js/admin.js`, `css/admin.css`: panel privado de los administradores. Entra con usuario de Supabase Auth; los permisos los comprueba la base de datos, no la página.
- `img/`, `fuentes/`: recursos.
- `supabase/migrations/`: esquema de la base de datos (tablas con RLS y funciones `estado_sorteo`, `ganadores`, `participantes_ruleta`, `iniciar_sorteo`, `girar`, `moderar`, `registrar_formulario`).
- `formulario/enviar-a-supabase.gs`: Apps Script del formulario de Google; envía cada respuesta a `registrar_formulario`.

## Verificación

- Vista previa: `python3 -m http.server 8000` y abrir http://localhost:8000.
- Simular una fecha: `?ahora=2026-12-24T13:00:00-04:00`. Ensayar el sorteo: `?ensayo` (tres ganadores) o `?ensayo=1`.
- Revisar en ancho de teléfono (390 px) y de escritorio, y en todos los estados, antes de subir cambios.

## Reglas

- Rutas siempre relativas. El sitio vive en la raíz de https://sorteo-unet.github.io/.
- `js/pagina.js` y `js/efectos.js` se cargan como módulos, en ese orden; la página necesita un servidor HTTP, no se abre con `file://`.
- El repositorio es público: nada de datos de participantes, contraseñas, cupones ni claves secretas.
- Las fechas se muestran en hora de Venezuela (`America/Caracas`), sin depender del reloj del visitante.
- Nombres de clases, funciones y textos en español.
- Al cambiar un archivo de `css/` o `js/`, sube el número de `?v=` en `index.html`: GitHub Pages deja los archivos en caché 10 minutos y sin eso los visitantes mezclan versiones. Si un cambio de `config.js` tiene que verse al instante, sube también el número en el `import` de `js/pagina.js`. Los `import` de `js/ruleta.js` y `js/escena.js` llevan su propio `?v=`.
- Animar solo `transform` y `opacity` en CSS; los efectos de hover van dentro de `@media (hover: hover) and (pointer: fine)`.
- Las animaciones se muestran en todos los dispositivos. Quien quiera las pausa con el botón del pie: eso guarda `sorteo-animaciones = pausa` en `localStorage` y pone la clase `quieto` en `<html>`. Todo efecto debe detenerse con `quieto`.
- El contenido debe verse completo aunque `js/efectos.js` no cargue: las entradas de la portada son animaciones CSS y la clase `js` la pone el propio script.
