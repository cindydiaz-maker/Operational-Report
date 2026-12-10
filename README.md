# Operational-Report

Código del **LA - Monthly Operations Report** (Holcim ADC Latam): dashboard estático y proyecto de Apps Script (ServiceNow → Google Sheets + Summary web).

## Empezar por aquí

1. **[docs/README.md](docs/README.md)** — índice de memorias  
2. **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)** — cómo está armado  
3. **[docs/MAPA-ECOSISTEMA.md](docs/MAPA-ECOSISTEMA.md)** — no confundir con el dashboard BigQuery / Looker  
4. **[docs/APPS-SCRIPT.md](docs/APPS-SCRIPT.md)** — detalle de `Code.gs` / `Dashboard.gs` / `Index.html`  
5. **[AGENTS.md](AGENTS.md)** — convenciones para quien edita con Cursor u otros agentes  

## Contenido

| Ruta | Descripción |
|---|---|
| `index.html` | Dashboard de un solo archivo (datos embebidos; legado) |
| `apps-script/` | Sync ServiceNow → Sheets + Summary como web app |
| `docs/` | Documentación operativa y de arquitectura |

## Apps Script en Google

Proyecto: [LA Monthly Operations Report](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit)

Instrucciones de pegado: [apps-script/README.md](apps-script/README.md).
