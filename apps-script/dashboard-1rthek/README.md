# Paste para Apps Script `1Rthek…` (BigQuery dashboard)

El repo `cindydiasorg/monthly-report` es **privado**: los Raw de GitHub dan *Not Found* sin login.
Estos archivos son una copia pública del commit unificado (`a9fa80d`) para pegar en el editor.

## Incidents (Excel cruzado)
- **Equipo** = `assignment_group`
- **Área** = `team` (`assignment_group_team`; vacío → Sin team)
- **Out of SLA:** sin exclusiones manuales (`DEFAULT_SLA_EXCLUDE = []`) para acercarse a **85** del Excel ene–nov 2026. Si en Script Properties existe `DASHBOARD_SLA_EXCLUDE` con los 3 INC viejos, bórrala o déjala vacía.
- **Alcance del reporte SN** (`e63641c247dcd7106d82d2d8736d43b8`): solo incidentes que cumplen el OR de Local Support LA / Applications / LASER GRC / GIO (no MSP, no Cancelled, con toque LA). Sin columnas de Service Center en BigQuery, GIO usa la lista de grupos del Excel oficial; **`GIO-OPS-AD & IAM` queda fuera** salvo que el ticket tenga Service Center LA o “LATAM” en la descripción.

## Cómo pegar
1. Abre el archivo **`MonthlyReportDashboard`** (o créalo) → borra todo → pega el contenido de `MonthlyReportDashboard.gs`.
2. Si el proyecto es dedicado al dashboard: **`doGet`** → pega `doGet.gs` (si ya tienes otro `doGet`, no lo reemplaces; llama a `monthlyReportPage(e)` desde el tuyo).
3. Guarda → **Deploy → Manage deployments → New version**.

No pegues estos `.gs` dentro de un HTML ni pegues `Index.html` de Operational-Report en este proyecto.
