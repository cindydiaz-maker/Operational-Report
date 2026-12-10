# Instrucciones para agentes (Cursor y otros)

Antes de editar, lee:

1. [`docs/README.md`](docs/README.md) — índice de memorias  
2. [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) — flujo y piezas  
3. [`docs/MAPA-ECOSISTEMA.md`](docs/MAPA-ECOSISTEMA.md) — proyectos hermanos (BigQuery / Looker / `monthly-report`)  
4. [`docs/APPS-SCRIPT.md`](docs/APPS-SCRIPT.md) — funciones y propiedades  

## Qué es

Dos frentes en el mismo repo:

1. **`index.html`** — aplicación de un solo archivo (HTML, CSS y JavaScript). Datos de incidentes embebidos. Chart.js (CDN), letra Montserrat. Grande: filtros, gráficas, exportación PowerPoint. Léelo antes de editarlo.
2. **`apps-script/`** — Google Apps Script en **dos archivos**: `Code.gs` (sync + `doGet`/KPIs) e `Index.html` (Summary UI). Credenciales solo en propiedades del script. Detalle en `apps-script/README.md` y `docs/APPS-SCRIPT.md`.

## Estructura del dashboard estático (`index.html`)

- Barra superior: **Incidents**, **Request**, **Changes**.
- Dentro de Incidents: General Data, Data por país, Data por team, Performance YTD, Tendencias.
- Request y Changes pueden estar vacías ("Sin datos cargados"). No inventes datos.

## Estructura del Summary Apps Script

- Cards vivas: Incidents, Changes, Requests (desde `sn_incident`, `sn_change_request`, `sn_sc_task`).
- Placeholders: Projects, Cybersecurity, Core Systems.
- `doGet` vive en `Code.gs` (no duplicar en otro `.gs`).

## Convenciones acordadas con el dueño del proyecto (verifícalas en el código antes de cambiar nada)

- Idioma de la interfaz: español, con términos de ITSM en inglés. Usar "incidentes", no "tickets".
- Colores de marca Holcim: Premium Blue #041739, Medium Blue #1d4370, Bright Blue #04bbf1, Medium Green #4bb05b, Bright Green #94c12e. Excepciones: fucsia #e6007e para incumplimientos de SLA y semáforo (rojo #d8452b &lt; 80%, amarillo #d99a00 80–95%, azul claro ≥ 95%).
- Letra: Montserrat. Nombre del reporte: "LA - Monthly Operations Report".
- Filtros (dashboard estático): listas con casillas, buscador, conteo y botón "SOLO".
- SLA en Summary Sheets: incumplido = cerrado con `made_sla` falso (como `slaResumen`). En el dashboard BigQuery hermano la regla oficial es "Out of sla"; no mezclar sin confirmar.
- Empresas fuera de Latinoamérica se agrupan como "Global" en el dashboard estático (Canadá ECAN, Corporate France, EMEA Digital Center, Filipinas, South Asia, Technology and Services).

## Trampas conocidas de los datos de ServiceNow

- Algunas fechas vienen como `yyyy-dd-mm` (día y mes invertidos) mezcladas con `dd-mm-yyyy`. Verifica que cierre ≥ creación al interpretarlas.
- "Business duration" viene en segundos.
- Las encoded queries se parten en bloques (`^NQ`) por el límite de URL de Apps Script (~2 KB).

## Reglas

- Privacidad: no subir exports de ServiceNow ni nombres de personas al repositorio (`data/` ignorada).
- No hacer cambios en `index.html` sin probar: abrir en un navegador y recorrer las pestañas.
- Tras cambiar `apps-script/`: documentar en `docs/` si cambia arquitectura o operación; el usuario pega en Apps Script y publica **nueva versión**.
- No asumir que este repo es el dashboard BigQuery publicado: ver `docs/MAPA-ECOSISTEMA.md`.
