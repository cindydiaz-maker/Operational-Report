# LA Monthly Operations Report — Apps Script (paquete único)

**Solo 2 archivos para pegar** (todos los cambios de sync + Summary):

| Archivo | En Apps Script |
|---|---|
| `Code.gs` | Reemplaza todo el `.gs` del proyecto (sync ServiceNow → Sheets **y** Summary: `doGet`, KPIs, idioma/tema van en el HTML) |
| `Index.html` | Archivo HTML llamado exactamente `Index` |

Proyecto Google: [LA Monthly Operations Report](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit)

Memorias: [docs/APPS-SCRIPT.md](../docs/APPS-SCRIPT.md) · [docs/ARQUITECTURA.md](../docs/ARQUITECTURA.md)

## Qué incluye este paquete

- Sync ServiceNow → hojas `sn_incident`, `sn_sc_task`, `sn_change_request`, `sync_log`, `SLA_Resumen`
- Web app unificada (`doGet`): nav **Summary | Incidents | Request | Changes**
- Summary UI: cards Incidents / Changes / Requests + Projects placeholder + Cybersecurity editable
- Pestañas **Incidents / Request / Changes** a nivel de la versión pasada:
  - Incidents: filtros multi (Empresa / País / Prioridad + SOLO), General Data, Data por país, Data por team, Performance YTD, Tendencias, gráficas Chart.js, PDF/PPT
  - Request / Changes: filtros multi (Equipo / País / Status / Área), mismas subtabs, KPIs Created/Closed/Active, gráficas, PDF/PPT
- Equipo = `assignment_group`; Área = team; sin filas Sin dato / total 0
- Idioma ES/EN, tema light/dark (tokens Holcim), Tours, Guardar PDF, Exportar PowerPoint (Summary)

## Propiedades de script

| Property | Value |
|---|---|
| `SN_INSTANCE` | Host ServiceNow sin `https://` |
| `SN_USER` | Usuario de integración |
| `SN_PASSWORD` | Clave |
| `SHEET_ID` | ID de la hoja de cálculo destino |

## Cómo desplegar (una sola vez / cada actualización)

1. Abre el proyecto [18MEM4…](https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit).
2. Borra o vacía cualquier otro `.gs` suelto (`Dashboard`, etc.): debe quedar **un** script = contenido de `Code.gs`.
3. Crea/reemplaza el HTML `Index` con `Index.html`.
4. Confirma propiedades `SN_*` y `SHEET_ID`.
5. Ejecuta `testSnConnection` y `testSummaryData` (autoriza si pide).
6. **Deploy → Manage deployments → Edit → New version** (Web app, `doGet`).

## Funciones útiles

| Función | Uso |
|---|---|
| `setupSheets()` | Crea pestañas/encabezados |
| `syncAll()` | Sincroniza ServiceNow |
| `slaResumen()` | Recalcula `SLA_Resumen` |
| `installSyncTrigger()` | Sync cada 2 h |
| `testSummaryData()` | Prueba KPIs sin publicar |
| `testIncidentsTabData()` | Prueba agregados Incidents |
| `testOpsTabData()` | Prueba Request + Changes |
| `doGet()` | Entrada de la web app |

## Summary — métricas

| Card | Fuente | Métrica |
|---|---|---|
| Incidents | `sn_incident` | Total YTD (`opened_at`); SLA % / Out of SLA en cerrados (`made_sla === false`) |
| Changes | `sn_change_request` | Created / Closed / Active YTD |
| Requests | `sn_sc_task` | Created / Closed / Active YTD |
| Projects | — | Placeholder |
| Cybersecurity | propiedad `SUMMARY_CYBER_COMMENT` | Comentario manual editable |

Zona horaria: `America/Bogota`.
