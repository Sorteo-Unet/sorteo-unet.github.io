"""Elige qué diseño se publica en la página principal.

Uso:  python disenos/cambiar.py inicial
      python disenos/cambiar.py casino

Solo reescribe el index.html de la raíz; las carpetas de los diseños no se tocan.
"""

import re
import sys
from pathlib import Path

DISENOS = Path(__file__).resolve().parent
SITIO = "https://sorteo-unet.github.io/"
disponibles = sorted(carpeta.parent.name for carpeta in DISENOS.glob("*/index.html"))

if len(sys.argv) != 2 or sys.argv[1] not in disponibles:
    sys.exit(f"Uso: python disenos/cambiar.py [{' | '.join(disponibles)}]")

nombre = sys.argv[1]
ruta = f"disenos/{nombre}/"
html = (DISENOS / nombre / "index.html").read_text(encoding="utf-8")
html = re.sub(r'((?:href|src)=")(?=(?:css|js|img|fuentes)/)', rf"\g<1>{ruta}", html)
html = html.replace(f"{SITIO}img/", f"{SITIO}{ruta}img/")
html = html.replace("<head>", f"<head>\n<!-- Diseño «{nombre}». No editar aquí: se genera con disenos/cambiar.py -->", 1)
(DISENOS.parent / "index.html").write_text(html, encoding="utf-8", newline="\n")
print(f"La página principal usa ahora el diseño «{nombre}».")
