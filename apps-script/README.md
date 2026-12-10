# LA Monthly Operations Report — Apps Script

Proyecto de Apps Script: sincroniza ServiceNow → Google Sheets y publica el **Summary** como aplicación web.

Memorias completas: [docs/APPS-SCRIPT.md](../docs/APPS-SCRIPT.md) · [docs/ARQUITECTURA.md](../docs/ARQUITECTURA.md) · [docs/MAPA-ECOSISTEMA.md](../docs/MAPA-ECOSISTEMA.md)

Proyecto en Google: [LA Monthly Operations Report](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit)

## Archivos

| Archivo | Uso |
|---|---|
| `Code.gs` | Sync ServiceNow → Sheets (`sn_incident`, `sn_sc_task`, `sn_change_request`, `sync_log`, `SLA_Resumen`) |
| `Dashboard.gs` | `doGet` + `getSummaryData()` (KPIs del Summary leyendo las hojas) |
| `Index.html` | Front del Summary (6 cards; Incidents / Changes / Requests vivos) |

## Propiedades de script

| Property | Value |
|---|---|
| `SN_INSTANCE` | Host ServiceNow sin `https://` |
| `SN_USER` | Usuario de integración |
| `SN_PASSWORD` | Clave |
| `SHEET_ID` | ID de la hoja de cálculo destino |

## Cómo pegar en Apps Script

1. Abre el proyecto [18MEM4…](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit).
2. Reemplaza **todo** `Code.gs` con el de este repo.
3. Crea un archivo de script `Dashboard` y pega `Dashboard.gs`.
4. Crea un archivo HTML `Index` y pega `Index.html` (si ya existía, reemplázalo).
5. Ejecuta `testSummaryData` desde el editor (autoriza Sheets si lo pide).
6. **Deploy → Manage deployments → Web app** (o nueva versión si ya está publicada).

## Summary — qué calcula

| Card | Fuente | Métrica |
|---|---|---|
| Incidents | `sn_incident` | Total YTD por `opened_at`; SLA % y Out of SLA sobre cerrados (`closed_at`) con `made_sla === false` |
| Changes | `sn_change_request` | Created / Closed / Active YTD |
| Requests | `sn_sc_task` | Created / Closed / Active YTD |
| Projects, Cybersecurity, Core Systems | — | Placeholder (“Cajita en construcción”) |

Zona horaria de fechas: `America/Bogota`.

## Summary — chrome

- **Guardar PDF** / **Exportar a PowerPoint** bajo el hero.
- Arriba a la derecha: **idioma** (ES/EN, todo el Summary), **tema** light/dark con tokens de marca (`#041739`, green `#4ade80`/`#22c55e`, lime `#94c12e`/`#aad14a`, cyan `#04bbf1`, blue `#1d4370`), **Tours** (explica cada control).
- Preferencias de idioma/tema en `localStorage` (`la_report_lang`, `la_report_theme`).

## Sync (sin cambios de lógica)

- `setupSheets()`, `syncAll()`, `slaResumen()`, `installSyncTrigger()`, `checkSnFields()`, `resetSync()` siguen igual en `Code.gs`.
