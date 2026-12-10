# Arquitectura — Operational-Report

## Objetivo

Soportar el **LA - Monthly Operations Report** (Holcim ADC Latam): traer incidentes, requests (sc_task) y changes desde ServiceNow, guardarlos de forma reutilizable y mostrar un resumen ejecutivo (Summary).

## Piezas dentro de este repositorio

```
Operational-Report/
├── index.html              # Dashboard de un solo archivo (datos fijos / legado)
├── AGENTS.md               # Reglas para quien edita con agentes
├── apps-script/
│   ├── Code.gs             # Sync ServiceNow → Google Sheets
│   ├── Dashboard.gs        # doGet + KPIs del Summary
│   ├── Index.html          # Front del Summary (HTML servido por Apps Script)
│   └── README.md           # Instalación rápida
└── docs/                   # Memorias (este directorio)
```

## Flujo de datos (camino Sheets de este repo)

```
ServiceNow (Table API)
        │
        │  Apps Script: Code.gs
        │  (credenciales en propiedades del script)
        ▼
Google Sheets (SHEET_ID)
   pestañas: sn_incident · sn_sc_task · sn_change_request
             sync_log · SLA_Resumen
        │
        │  Apps Script: Dashboard.gs → getSummaryData()
        ▼
Aplicación web (Index.html vía doGet)
   Summary: Incidents / Changes / Requests + cajitas placeholder
```

### Qué no hace este repo

- No escribe a BigQuery (eso está en `cindydiasorg/monthly-report` + sync `MonthlyReportSync.gs`).
- No usa Looker Studio embebido todavía (el tablero BigQuery sí puede enlazar/embebder Looker; ver mapa).
- `index.html` de la raíz **no** se alimenta solo del sync: lleva datos embebidos; es independiente del Summary de Apps Script.

## Dos “frentes” a no confundir

| Pieza | Dónde | Datos | Cuándo usarla |
|---|---|---|---|
| `index.html` (raíz) | GitHub Pages / abrir en navegador | Embebidos en el HTML | Maqueta, exportación PPT, análisis offline |
| `apps-script/Index.html` | Web app de Apps Script (`/exec`) | Hojas `sn_*` en vivo | Summary ejecutivo conectado a ServiceNow vía Sheets |

## Convenciones de negocio ( Holcim LA )

Detalle en `AGENTS.md`. Resumen:

- UI en español; términos ITSM en inglés (“incidentes”, no “tickets”).
- Colores Holcim; letra Montserrat; nombre del reporte: **LA - Monthly Operations Report**.
- Zona horaria de fechas de operación: **America/Bogota**.
- En el Summary de este repo, **fuera de SLA** = incidente cerrado (`closed_at`) con `made_sla === false` (misma regla que `slaResumen()` en `Code.gs`).

## Dónde se ejecuta el código

| Código en Git | Se pega / publica en |
|---|---|
| `apps-script/*.gs` + `Index.html` | Proyecto Apps Script [LA Monthly Operations Report](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit) (ID `18MEM4…`) |
| Datos | Spreadsheet cuyo ID está en la propiedad `SHEET_ID` |
| Credenciales ServiceNow | Propiedades del script (`SN_*`), **nunca** en Git |

## Seguridad

- No subir exports de ServiceNow, nombres de personas ni contraseñas.
- Carpeta `data/` ignorada (si se usa).
- El navegador del Summary solo recibe KPIs agregados (`getSummaryData`), no filas completas de tickets.
