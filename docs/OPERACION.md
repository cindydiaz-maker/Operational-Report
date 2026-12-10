# Operación diaria y fallos frecuentes

## Arranque / primera vez (camino Sheets)

1. Crear o elegir un Google Spreadsheet vacío; copiar su ID (entre `/d/` y `/edit`).
2. En Apps Script `18MEM4…` → Propiedades: `SN_INSTANCE`, `SN_USER`, `SN_PASSWORD`, `SHEET_ID`.
3. Pegar `Code.gs` (único `.gs`) e `Index.html` desde este repo.
4. Ejecutar `setupSheets()` → `testSnConnection()` → `syncAll()` (puede tardar y auto-continuar).
5. Ejecutar `testSummaryData()`.
6. Publicar **Web app** (`doGet`) → abrir `/exec`.
7. Opcional: `installSyncTrigger()` para sync cada 2 h.

## Rutina

| Momento | Acción |
|---|---|
| Cada 2 h (si hay trigger) | `syncAll` solo |
| Tras cambiar `SN_FIELDS` | `setupSheets` + borrar `WM_*` + `syncAll` (o `resetSync`) |
| Tras cambiar Summary HTML/KPIs | Pegar archivos + **New version** del deployment |
| Revisar salud | Pestaña `sync_log` (filas `OK` / `ERROR`) y `SLA_Resumen` |

## Errores frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `Falta la propiedad …` | Property mal escrita o vacía | Revisar nombres exactos en Configuración |
| HTTP 401 ServiceNow | Usuario/clave | Actualizar `SN_PASSWORD` |
| HTTP 403 ServiceNow | Sin permiso en tabla | Revisar ACL del usuario de integración |
| URL demasiado larga | Query/bloque + fields | Reducir campos o partir bloques (ya se parte por diseño) |
| `SHEET_ID` inválida | ID incorrecto | Copiar de nuevo desde la URL del Sheet |
| *Script function not found: doGet* | No hay `doGet` o deployment viejo | Asegurar `doGet` en `Code.gs` y **New version** |
| Summary vacío / ceros | Sync no corrió o año sin filas | `syncAll`; mirar `sn_incident` |
| BigQuery / “GCP no configurado” | Estás en el **otro** dashboard (BigQuery) | Ver [MAPA-ECOSISTEMA.md](MAPA-ECOSISTEMA.md); habilitar BigQuery API + `BQ_PROJECT_ID` |
| BigQuery no sale en “Add a service” | Ya está en el manifiesto / API del GCP del script | Revisar barra Services y `appsscript.json` |

## Privacidad

- No pegar contraseñas ni exports en chats, Git ni capturas.
- Si una clave se filtró: rotar en ServiceNow y actualizar `SN_PASSWORD`.
- No versionar hojas con números de incidente o nombres de personas.

## Contacto de proyectos (referencia)

- Dueña / operación reporte: cuenta Holcim asociada al script (`cindy.diaz@holcim.com` en el contexto Cursor).
- GCP datos BigQuery: equipo con acceso a `lam-reportautomation-prd`.
