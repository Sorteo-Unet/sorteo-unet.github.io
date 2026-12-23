# Sorteo de Navidad: 4 cupones de Devin Max

Página del sorteo para estudiantes de la UNET, organizado por miembros del Centro de Estudiantes de Ingeniería Electrónica.

Dirección pública: https://sorteo-unet.github.io/

## Cómo cambiar algo

Casi todo lo que cambia está en `config.js`, dentro de `SORTEO`. Se puede editar desde github.com con el lápiz y guardar con «Commit changes». Las dos primeras líneas del archivo (`SUPABASE_URL` y `SUPABASE_KEY`) son la conexión con la base de datos y no se tocan.

| Campo | Qué es | Ejemplo |
|---|---|---|
| `apertura` | Fecha y hora en que se enciende el botón «Participar ahora». Debe coincidir con `abre_en` en la base de datos: lo que se envía antes queda rechazado | `"2026-12-22T00:00:00-04:00"` |
| `cierre` | Fecha y hora en que cierran las inscripciones | `"2026-12-24T12:00:00-04:00"` |
| `sorteo` | Fecha y hora del sorteo | `"2026-12-24T15:00:00-04:00"` |
| `vencimientoCupon` | Último día para canjear el cupón | `"2026-12-31T12:00:00-04:00"` |
| `formulario` | Enlace del formulario de Google. Vacío muestra «Inscripciones muy pronto» | `"https://forms.gle/..."` |
| `instagram` | Cuentas que hay que seguir, sin @ | `["cuenta_uno", "cuenta_dos"]` |
| `contacto` | WhatsApp de contacto | `"0424-0000000"` |
| `organizadores` | Nombres de los organizadores y su Instagram, sin @ | `[{ nombre: "Nombre Apellido", instagram: "usuario" }]` |
| `ganadores` | Ganadores; al llenarlo, la página pasa a mostrar el resultado | `[{ nombre: "Nombre Apellido", foto: "img/ganadores/1.jpg" }]` |
| `capturaSorteo` | Imagen de la ruleta al terminar | `"img/ganadores/ruleta.jpg"` |
| `bases` | Reglas del sorteo, cada una con `titulo` y `texto` | |

Las fechas llevan `-04:00` al final porque están en hora de Venezuela. En los textos de `bases` se pueden usar `{cierre}`, `{sorteo}`, `{vencimiento}`, `{cuentas}`, `{organizadores}` y `{contacto}`: la página los reemplaza por los valores de arriba.

La página cambia sola según la fecha: antes de la apertura muestra cuánto falta para abrir, antes del cierre muestra la cuenta regresiva y el botón, después anuncia el sorteo, y con `ganadores` lleno muestra a los ganadores.

## Cómo cambiar de diseño

```
python disenos/cambiar.py inicial
python disenos/cambiar.py casino
```

Después se sube el `index.html` de la raíz. Ningún diseño se borra al cambiar. Para verlos sin publicarlos: https://sorteo-unet.github.io/disenos/inicial/ y https://sorteo-unet.github.io/disenos/casino/

## Qué hay en cada carpeta

- `disenos/`: los dos diseños de la página, `inicial` y `casino`.
- `index.html`: la página publicada; la genera `disenos/cambiar.py`.
- `admin.html`, `css/`, `js/`: el panel de los administradores.
- `supabase/migrations/`: la base de datos del sorteo (inscritos, administradores y giros de la ruleta).
- `formulario/enviar-a-supabase.gs`: el script que se pega en el formulario de Google para enviar cada respuesta a la base de datos.

## Cómo ensayar el sorteo

Abre https://sorteo-unet.github.io/?ensayo en cualquier teléfono. A los 10 segundos gira la ruleta y salen cuatro ganadores inventados, con la misma animación y el mismo sonido del sorteo real. No usa ni cambia la base de datos.

El sonido viene activado, pero los navegadores no dejan sonar nada hasta que la persona toca la página una vez, en cualquier parte. A quien no la haya tocado le sale el aviso «Toca para oír».

## Cómo verla antes de publicar

```
python3 -m http.server 8000
```

Luego se abre http://localhost:8000. Para ver cómo quedará en otra fecha se añade `?ahora=` a la dirección, por ejemplo `http://localhost:8000/?ahora=2026-12-24T13:00:00-04:00`.

## Cómo se publica

Cada cambio guardado en la rama `main` se publica solo en GitHub Pages. Puede tardar hasta 10 minutos.

## Lo que nunca se sube aquí

El repositorio es público. No se suben la lista de inscritos, correos, contraseñas, el cupón del premio ni claves secretas.

## Créditos

Las fuentes Orbitron e Inter se distribuyen con la licencia SIL Open Font License; los textos están en la carpeta `fuentes/`.

El logo de Devin (`img/devin-logo.svg`) es el archivo oficial publicado por Cognition en https://devin.ai/brand. Se usa sin modificar, solo para indicar que la página fue hecha por Devin.

Los símbolos de las filas de ganadores son del Alfabeto Galáctico Estándar, creado por Tom Hall para Commander Keen y usado en la mesa de encantamientos de Minecraft. Los dibujos son de [Monocraft](https://github.com/IdreesInc/Monocraft), con licencia SIL Open Font License (`disenos/casino/fuentes/OFL-Monocraft.txt`).
