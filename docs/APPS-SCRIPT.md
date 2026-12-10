# Apps Script — cómo están construidos los scripts

Proyecto Google: **LA Monthly Operations Report**  
URL editor: https://script.google.com/home/projects/18MEM4lDFyN7Rf7DJHmRMMN3BJy94Hy-HxtbW0C5d7na5cQAjgQhUZ7sT/edit  
Fuente en Git: carpeta `apps-script/` de este repositorio.

## Mapa de archivos (paquete único)

| Archivo en Git | Nombre en Apps Script | Rol |
|---|---|---|
| `Code.gs` | **único** archivo `.gs` | Config/queries/campos, sync a Sheets, SLA_Resumen, **y** `doGet` + KPIs del Summary |
| `Index.html` | archivo HTML `Index` | UI del Summary (idioma, tema, tours, PDF/PPT) |

**Importante:** no dejes un segundo `.gs` con otro `doGet` (p. ej. un `Dashboard` viejo). Un solo script = `Code.gs`.

---

## 1. `Code.gs` — sincronización ServiceNow → Sheets

### Bloques lógicos (en orden dentro del archivo)

| Sección | Qué contiene |
|---|---|
| **Config** (`SN_CONFIG`) | sys_id y patrones (ITS LA, empresas, equipos, catálogo de changes, exclusiones) |
| **Queries** (`SN_QUERIES`) | Encoded queries por tabla (`incident`, `change_request`, `sc_task`) en **bloques** unidos con `^NQ` |
| **Fields** (`SN_FIELDS`) | Campo ServiceNow → columna de hoja (`bq`) y tipo |
| **Secrets** | `getSecret_` lee propiedades del script |
| **ServiceNow** | Basic Auth, `snFetchPage_`, `testSnConnection` |
| **Hojas** | `ssCfg_`, `snUpsert_`, `setupSheets` |
| **SLA** | `slaResumen` → pestaña `SLA_Resumen` |
| **Sync** | `syncAll`, cursor, marcas de agua, disparador |

### Tablas ServiceNow y pestañas destino

| Tabla SN | Pestaña Sheet | Uso |
|---|---|---|
| `incident` | `sn_incident` | Incidentes |
| `sc_task` | `sn_sc_task` | Requests / tasks |
| `change_request` | `sn_change_request` | Changes |
| — | `sync_log` | Historial de corridas |
| — | `SLA_Resumen` | Agregado mensual de SLA |

### Funciones que se ejecutan a mano

| Función | Para qué |
|---|---|
| `setupSheets()` | Crea pestañas y encabezados (una vez / al agregar campos) |
| `testSnConnection()` | Prueba usuario/clave (1 incidente) |
| `testBuildSnQueries()` | Solo imprime queries; no llama a SN |
| `checkSnFields()` | Campos de `SN_FIELDS` que SN no devolvió |
| `syncAll()` | Corre la sincronización |
| `slaResumen()` | Recalcula `SLA_Resumen` |
| `installSyncTrigger()` | Programa `syncAll` cada N horas (`EVERY_HOURS`, default 2) |
| `resetSync()` | Borra marcas de agua y cursor (próxima sync = carga completa) |

### Cómo sincroniza (idea clave)

1. Por cada tabla, arma **varios bloques** de query (la URL completa no cabe en el límite ~2 KB de `UrlFetchApp`).
2. Pide páginas de 1000 registros.
3. Hace **upsert** por `sys_id` en la hoja (solo reemplaza si el `sys_updated_on` nuevo es ≥ al guardado).
4. Primera vez (sin marca `WM_<tabla>`): rango del año en curso. Después: solo actualizados desde la marca − 24 h.
5. Si se acerca a 6 min de límite de Apps Script, guarda `SYNC_CURSOR` y programa `syncContinue` en 1 min.
6. Al terminar todas las tablas, llama `slaResumen()`.

### Propiedades del script (sync)

| Property | Quién la pone | Uso |
|---|---|---|
| `SN_INSTANCE` | Humano | Host sin `https://` |
| `SN_USER` / `SN_PASSWORD` | Humano | Integración (ideal solo lectura) |
| `SHEET_ID` | Humano | ID del spreadsheet destino |
| `WM_incident`, `WM_sc_task`, `WM_change_request` | El script | Marca de agua |
| `SYNC_CURSOR` | El script | Continuación si se corta |

---

## 2. Summary dentro de `Code.gs` — entrada web y KPIs

Al final del mismo `Code.gs`:

| Función | Rol |
|---|---|
| `doGet()` | Sirve `Index.html` (obligatoria para la URL `/exec`) |
| `getSummaryData(year)` | La llama el navegador con `google.script.run`; lee las hojas y devuelve KPIs |
| `testSummaryData()` | Prueba desde el editor sin publicar |

### Reglas de KPI (Summary)

**Incidents** (`sn_incident`, YTD por `opened_at` en America/Bogota):

- `total` = filas abiertas ese año  
- Cerrados = tienen `closed_at`  
- `outOfSla` = cerrados con `made_sla === false`  
- `slaPct` = (1 − out/cerrados) × 100  

**Changes / Requests** (`sn_change_request` / `sn_sc_task`, YTD por `sys_created_on` o `opened_at`):

- `created` = filas del año  
- `closed` = tienen `closed_at` o estado closed/cancel/complete/…  
- `active` = no cerrados  

`updated` sale de la última fila `OK` de `sync_log`.

---

## 3. `Index.html` — web app unificada

- Nav superior: **Summary | Incidents | Request | Changes**.
- **Summary:** cabecera executive Holcim; cards Incidents / Changes / Requests; Projects placeholder; Cybersecurity con comentario editable (`saveCyberComment`). Sin card Core Systems.
- Idioma ES/EN, tema light/dark, Tours, PDF/PPT en Summary.
- **Incidents / Request / Changes:** filtros País / Equipo / Área; subtabs General, Data, Data por país, Data por team, Tendencias. Datos vía `getIncidentsTabData` / `getOpsTabData`.
- Sin Apps Script (abrir el HTML solo) muestra ceros de maqueta.
- Con web app: `google.script.run.getSummaryData()` (+ APIs de pestañas al navegar).

---

## 4. Cómo actualizar el proyecto en Google

1. Pegar **todo** `Code.gs` en el único archivo de script (borra `Dashboard` u otros `.gs` duplicados).
2. Pegar `Index.html` en el archivo HTML `Index`.
3. Verificar propiedades `SN_*` y `SHEET_ID`.
4. `testSnConnection` / `testSummaryData` según el cambio.
5. **Deploy → Manage deployments → Edit → New version** (la URL `/exec` no cambia).

Sin `doGet`, la web app muestra: *Script function not found: doGet*.
