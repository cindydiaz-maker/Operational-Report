# Mapa del ecosistema (no confundir proyectos)

Hay **varios** proyectos Google/Git relacionados con el mismo reporte mensual LA. Esta memoria evita mezclarlos.

## Diagrama rápido

```
                    ┌─────────────────────────────────────┐
                    │         ServiceNow (oneservice)     │
                    └──────────────┬──────────────────────┘
               ┌───────────────────┼───────────────────┐
               ▼                   ▼                   ▼
   ┌───────────────────┐  ┌──────────────────┐  ┌─────────────────┐
   │ Sync → Sheets     │  │ Sync → BigQuery  │  │ ETL LA PMO      │
   │ Apps Script       │  │ MonthlyReportSync│  │ (otro proyecto) │
   │ 18MEM4…           │  │ + LA PMO ETL     │  │                 │
   │ (este repo        │  │ repo monthly-    │  │                 │
   │  apps-script/)    │  │ report           │  │                 │
   └─────────┬─────────┘  └────────┬─────────┘  └─────────────────┘
             ▼                     ▼
      Google Sheets          BigQuery EU
      sn_*                   lam-reportautomation-prd
             │               monthly_report
             ▼                     │
      Summary web app              ├─► Apps Script Dashboard
      (doGet + Index)              │   MonthlyReportDashboard.gs
                                   │   (Incidents/Request/Changes
                                   │    + Summary + ADC LA Projects)
                                   └─► Looker Studio (p. ej. Projects)
```

## Inventario

| Nombre | Qué es | ID / URL |
|---|---|---|
| **Operational-Report** (este GitHub) | Código Sheets + Summary + `index.html` legado | https://github.com/cindydiaz-maker/Operational-Report |
| **Apps Script LA Monthly Operations Report** | Donde se pega `apps-script/` de este repo | Script ID `18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT` |
| **monthly-report** (org) | Camino BigQuery + plantilla dashboard completa | https://github.com/cindydiasorg/monthly-report |
| **Apps Script LA Monthly Report - Dashboard** | Dashboard BigQuery publicado (`MonthlyReportDashboard.gs`) | https://script.google.com/d/1RthekfK0mMy21Z8_dz_9lXfkQKd5l8tPFo7w-i-M7Y4JvTgoPH7FsED0/edit |
| **GCP datos** | BigQuery dataset `monthly_report` | Proyecto `lam-reportautomation-prd`, ubicación **EU** |
| **LA PMO Dashboard Automation & ETL** | ETL histórico LA (incidents/tasks/changes a BQ legacy) | https://script.google.com/d/1VmGhEvAOxu2bVOpoufyA9uf6SjqKT3os2gzPTq2ZFJ-P8uDkT4oeIk40/edit |
| **Looker — ADC LA Projects** | Reporte de proyectos | https://datastudio.google.com/u/0/reporting/1a8e9b38-02eb-483b-9d7c-1ba68d6ba1a8/page/p_urzg8siqhd |

## ¿Cuál abrir según la tarea?

| Quiero… | Ir a… |
|---|---|
| Cambiar queries/campos del sync a **Sheets** | Este repo → `apps-script/Code.gs` → pegar en `18MEM4…` |
| Cambiar el **Summary** sobre Sheets | Este repo → `Dashboard.gs` / `Index.html` |
| Cambiar el dashboard grande (Incidents/Request/Changes, Summary BigQuery, pestaña Projects Looker) | Repo `cindydiasorg/monthly-report` → `web/` → regenerar `MonthlyReportDashboard.gs` |
| Ver proyectos PMO en Looker | URL Looker de arriba (o pestaña embebida en el dashboard BigQuery) |
| Maqueta HTML estática | `index.html` en la raíz de este repo |

## Un mismo GCP en varios Apps Script

Sí: varios proyectos de Apps Script pueden compartir el **mismo Project number** de Google Cloud (p. ej. `lam-reportautomation-prd`). Las APIs (BigQuery) se habilitan una vez en ese GCP; cada script tiene sus propias propiedades y deployments.

## Convención de nombres

- **Sheets path** = este repositorio + script `18MEM4…`
- **BigQuery path** = `monthly-report` + dashboard dedicado / sync bundle  

Antes de editar, confirmar en qué editor de Apps Script estás (título del proyecto + Script ID en ⚙️ Configuración).
