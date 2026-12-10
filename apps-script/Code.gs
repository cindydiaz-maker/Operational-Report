// ==================== Config ====================
/**
 * Constantes de ServiceNow usadas en las consultas (sys_id y patrones de nombre).
 * Las credenciales van en las propiedades del script (SN_USER, SN_PASSWORD).
 */
const SN_CONFIG = {
  // Centro de servicio IT Latinoamérica (u_itsc / u_affected_service_centers)
  ITS_C_LA: '58d8c18e2bfea100e653224e59da15a0',

  // Empresas. Van unidas con OR, el orden no cambia el resultado.
  COMPANY_ABSC_ID: '046ec7dd6ff87900d7aa2e82be3ee4df',
  COMPANY_ADC_ID: '99c2259adb7a5490458262a916961967',

  // Grupos
  GROUP_NETWORK_ID: '43212c28db03b30407b7174b0696193c',
  GROUP_GRC_ID: 'ea02abbe4fd2860093e310ee0310c72e',

  // Equipos (assignment_group.u_team)
  TEAM_LOCAL_SUPPORT: 'ADC - LA IT Local Support',
  TEAM_APPLICATIONS: 'ADC - Applications',
  TEAM_ITSEC: 'ADC - ITSEC', // sc_task
  TEAM_ITSM: 'ADC - ITSM',   // sc_task

  // Changes
  CATALOG_LA_ID: 'f4d0cb982b636100e653224e59da1569',          // LA Catalog
  GROUP_SN_SUPPORT_T2_ID: '43a18c7ddb00cdd423c38985329619f0', // Global-ServiceNow-Support-T2
  USER_NESSUS_ID: '1fbb9f084f0a3ec090bfca1f0310c75f',         // Nessus Security Center
  CHANGE_STATES: '13,22,30,23,24,25,32,26,27',
  MSP_GROUP_PATTERN: 'MSP',

  // Tomados de los valores fijos de la consulta de sc_task ("Holcim" y "GIO").
  COMPANY_PREFIX: 'Holcim',
  GROUP_GIO_PREFIX: 'GIO',

  // Prefijo de grupos LA: cada tabla trae su propio valor.
  GROUP_PREFIX_INCIDENT: 'ADC-LA-',
  GROUP_PREFIX_TASK: 'ADC-LA',

  // Incidentes, bloque GIO
  EXCLUDED_GROUP_PATTERN: 'MSP',
  DESCRIPTION_REGION: 'LATAM',

  // sc_task: exclusiones por nombre de grupo (NOT LIKE = "no contiene", sin distinguir mayúsculas)
  GROUP_EXCLUSION_1: 'ku',  // bloque soporte local
  GROUP_EXCLUSION_2: 'NA',  // bloque ITSM
  GROUP_EXCLUSION_3: 'MSP', // bloque GIO
};


// ==================== Queries ====================
/**
 * Encoded queries de ServiceNow por tabla.
 *
 * Cada tabla es una lista de BLOQUES que se unen con ^NQ (OR entre bloques).
 * Dentro de un bloque las condiciones son AND; una condición que empieza con "OR"
 * se une con OR a la anterior:  a ^ b ^ORc   =>   a AND (b OR c)
 *
 * ${NOMBRE} se reemplaza con SN_CONFIG; ${DATE_FROM}/${DATE_TO} con el rango de fechas.
 */
const SN_QUERIES = {
  incident: [
    // 1. Soporte local LA
    [
      snRange_('opened_at'),
      'assignment_group.u_itsc=${ITS_C_LA}',
      'assignment_group.u_team=${TEAM_LOCAL_SUPPORT}',
      'companySTARTSWITH${COMPANY_PREFIX}',
      'ORcompany=${COMPANY_ABSC_ID}',
      'ORcompany=${COMPANY_ADC_ID}',
      'assignment_groupSTARTSWITH${GROUP_PREFIX_INCIDENT}',
      'ORassignment_groupLIKE- Soporte',
      'ORassignment_groupLIKE- Colaboración',
      'ORassignment_groupLIKE- Seguridad de IT',
      'ORassignment_group=${GROUP_NETWORK_ID}',
    ],
    // 2. Aplicaciones
    [
      'assignment_group.u_team=${TEAM_APPLICATIONS}',
      snRange_('sys_created_on'),
    ],
    // 3. GRC
    [
      snRange_('sys_created_on'),
      'assignment_group=${GROUP_GRC_ID}',
    ],
    // 4. Grupos globales GIO que atienden LA
    [
      snRange_('sys_created_on'),
      'assignment_groupSTARTSWITH${GROUP_GIO_PREFIX}',
      'state!=9',
      'assignment_groupNOT LIKE${EXCLUDED_GROUP_PATTERN}',
      'u_affected_service_centersLIKE${ITS_C_LA}',
      'ORu_itsc=${ITS_C_LA}',
      'ORshort_descriptionLIKE${DESCRIPTION_REGION}',
      'ORcmdb_ci.u_itsc=${ITS_C_LA}',
    ],
  ],

  change_request: [
    // A. Catálogo LA
    [
      'u_catalog=${CATALOG_LA_ID}',
      'u_master_change_request=false',
      snRange_('sys_created_on'),
      'u_assignment_group!=${GROUP_SN_SUPPORT_T2_ID}',
      'requested_by!=${USER_NESSUS_ID}',
      'u_assignment_groupNOT LIKE${MSP_GROUP_PATTERN}',
    ],
    // B. Otros catálogos que afectan al centro de servicio LA, en ciertos estados
    [
      snRange_('sys_created_on'),
      'stateIN${CHANGE_STATES}',
      'u_assignment_groupNOT LIKE${MSP_GROUP_PATTERN}',
      'u_master_change_request=false',
      'u_affected_service_centersLIKE${ITS_C_LA}',
      'ORcmdb_ci.u_itsc=${ITS_C_LA}',
    ],
  ],

  sc_task: [
    // 1. Soporte local LA (empresa del "requested_for" del request)
    [
      snRange_('sys_created_on'),
      'assignment_group.u_itsc=${ITS_C_LA}',
      'assignment_group.u_team=${TEAM_LOCAL_SUPPORT}',
      'assignment_groupNOT LIKE${GROUP_EXCLUSION_1}',
      'request_item.request.requested_for.companySTARTSWITH${COMPANY_PREFIX}',
      'ORrequest_item.request.requested_for.company=${COMPANY_ABSC_ID}',
      'ORrequest_item.request.requested_for.company=${COMPANY_ADC_ID}',
      'assignment_groupSTARTSWITH${GROUP_PREFIX_TASK}',
      'ORassignment_groupLIKE- Soporte',
      'ORassignment_groupLIKE- Colaboración',
      'ORassignment_groupLIKE- Seguridad de IT',
      'ORassignment_group=${GROUP_NETWORK_ID}',
    ],
    // 2. ITSEC: grupo GRC
    [
      'assignment_group.u_itsc=${ITS_C_LA}',
      'assignment_group.u_team=${TEAM_ITSEC}',
      'assignment_group=${GROUP_GRC_ID}',
      snRange_('sys_created_on'),
    ],
    // 3. ITSM
    [
      snRange_('sys_created_on'),
      'assignment_group.u_team=${TEAM_ITSM}',
      'assignment_groupNOT LIKE${GROUP_EXCLUSION_2}',
    ],
    // 4. Aplicaciones
    [
      snRange_('sys_created_on'),
      'assignment_group.u_team=${TEAM_APPLICATIONS}',
    ],
    // 5. Grupos globales GIO que atienden LA
    [
      'assignment_groupSTARTSWITH${GROUP_GIO_PREFIX}',
      'assignment_groupNOT LIKE${GROUP_EXCLUSION_3}',
      snRange_('sys_created_on'),
      'u_itsc=${ITS_C_LA}',
      'ORcmdb_ci.u_itsc=${ITS_C_LA}',
    ],
  ],
};

/** Rango [DATE_FROM, DATE_TO) sobre un campo de fecha. */
function snRange_(field) {
  return field + ">=javascript:gs.dateGenerate('${DATE_FROM}','00:00:00')" +
    '^' + field + "<javascript:gs.dateGenerate('${DATE_TO}','00:00:00')";
}

/**
 * Construye la encoded query de una tabla.
 * @param {string} table  'incident' | 'change_request' | 'sc_task'
 * @param {Object} [opts]
 * @param {number} [opts.year]         Año a consultar (por defecto el actual).
 * @param {string} [opts.from]         'yyyy-MM-dd' inclusivo (tiene prioridad sobre year).
 * @param {string} [opts.to]           'yyyy-MM-dd' exclusivo.
 * @param {string} [opts.updatedSince] 'yyyy-MM-dd HH:mm:ss': solo registros modificados desde ahí (carga incremental).
 * @return {string}
 */
function buildSnQuery(table, opts) {
  return buildSnBlockQueries(table, opts).join('^NQ');
}

/**
 * Igual que buildSnQuery pero devuelve cada bloque por separado.
 * La sincronización consulta bloque por bloque: la consulta completa no cabe en el límite
 * de 2 KB de URL de UrlFetchApp. Los duplicados entre bloques se eliminan al guardar.
 * @return {string[]}
 */
function buildSnBlockQueries(table, opts) {
  opts = opts || {};
  const blocks = SN_QUERIES[table];
  if (!blocks || !blocks.length) throw new Error('No hay consulta definida para la tabla: ' + table);

  const year = opts.year || new Date().getFullYear();
  const vars = Object.assign({}, SN_CONFIG, {
    DATE_FROM: opts.from || year + '-01-01',
    DATE_TO: opts.to || (year + 1) + '-01-01',
  });
  ['DATE_FROM', 'DATE_TO'].forEach(function (k) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(vars[k])) throw new Error(k + ' debe ser yyyy-MM-dd: ' + vars[k]);
  });

  // La condición incremental se agrega a CADA bloque: si solo se pusiera al final,
  // aplicaría únicamente al último bloque del ^NQ.
  const extra = [];
  if (opts.updatedSince) {
    const m = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(opts.updatedSince);
    if (!m) throw new Error('updatedSince debe ser yyyy-MM-dd HH:mm:ss: ' + opts.updatedSince);
    extra.push("sys_updated_on>=javascript:gs.dateGenerate('" + m[1] + "','" + m[2] + "')");
  }

  return blocks.map(function (b) { return renderSnBlock_(b.concat(extra), vars); });
}

function renderSnBlock_(conds, vars) {
  return conds.join('^').replace(/\$\{(\w+)\}/g, function (_, k) {
    const v = vars[k];
    if (v === undefined || v === null || v === '') throw new Error('Falta ' + k + ' en SN_CONFIG');
    if (String(v).indexOf('CONFIRMAR') === 0) throw new Error('Valor pendiente de confirmar en SN_CONFIG: ' + k);
    if (String(v).indexOf('^') !== -1) throw new Error('Valor inválido (contiene ^) en ' + k);
    return String(v);
  });
}

/** Prueba sin conexión: solo registra las consultas generadas. No llama a ServiceNow. */
function testBuildSnQueries() {
  ['incident', 'change_request', 'sc_task'].forEach(function (t) {
    try {
      Logger.log(t + ':\n' + buildSnQuery(t, { updatedSince: '2026-11-01 00:00:00' }));
    } catch (e) {
      Logger.log(t + ': ' + e.message);
    }
  });
}


// ==================== Fields ====================
/**
 * Campos que se traen de ServiceNow y su columna en la hoja.
 * Es la única definición: de aquí salen sysparm_fields, las columnas y la conversión.
 *
 *   sn    nombre en ServiceNow (admite dot-walk, p. ej. 'assignment_group.u_team')
 *   bq    nombre de la columna en la hoja
 *   type  STRING | TIMESTAMP | INT64 | BOOL
 *   value true => guarda el valor interno (sys_id / código) en vez del visible
 *
 * VERIFICAR = campo personalizado cuyo nombre técnico es una suposición.
 * Ejecuta checkSnFields() para ver cuáles no existen.
 */
const SN_FIELDS = {
  incident: [
    { sn: 'sys_id', bq: 'sys_id', type: 'STRING', value: true },
    { sn: 'number', bq: 'number', type: 'STRING' },
    { sn: 'opened_at', bq: 'opened_at', type: 'TIMESTAMP' },
    { sn: 'sys_created_on', bq: 'sys_created_on', type: 'TIMESTAMP' },
    { sn: 'sys_updated_on', bq: 'sys_updated_on', type: 'TIMESTAMP' },
    { sn: 'resolved_at', bq: 'resolved_at', type: 'TIMESTAMP' },
    { sn: 'closed_at', bq: 'closed_at', type: 'TIMESTAMP' },
    { sn: 'state', bq: 'state', type: 'STRING' },
    { sn: 'state', bq: 'state_code', type: 'STRING', value: true },
    { sn: 'priority', bq: 'priority', type: 'STRING' },
    { sn: 'priority', bq: 'priority_code', type: 'STRING', value: true },
    { sn: 'company', bq: 'company', type: 'STRING' },
    { sn: 'location', bq: 'location', type: 'STRING' },
    { sn: 'assignment_group', bq: 'assignment_group', type: 'STRING' },
    { sn: 'assignment_group.u_team', bq: 'assignment_group_team', type: 'STRING' },
    { sn: 'assigned_to', bq: 'assigned_to', type: 'STRING' },
    { sn: 'caller_id', bq: 'caller', type: 'STRING' },
    { sn: 'category', bq: 'category', type: 'STRING' },
    { sn: 'business_service', bq: 'business_service', type: 'STRING' },     // VERIFICAR (¿o u_service?)
    { sn: 'cmdb_ci', bq: 'cmdb_ci', type: 'STRING' },
    { sn: 'contact_type', bq: 'contact_type', type: 'STRING' },
    { sn: 'short_description', bq: 'short_description', type: 'STRING' },
    { sn: 'close_code', bq: 'close_code', type: 'STRING' },
    { sn: 'close_notes', bq: 'close_notes', type: 'STRING' },
    { sn: 'u_resolution_category', bq: 'resolution_category', type: 'STRING' }, // VERIFICAR
    { sn: 'made_sla', bq: 'made_sla', type: 'BOOL' },                       // Fuera de SLA = NOT made_sla. VERIFICAR
    { sn: 'u_sla_breach_reason', bq: 'sla_breach_reason', type: 'STRING' }, // VERIFICAR
    { sn: 'u_reassignment_reason', bq: 'reassignment_reason', type: 'STRING' }, // VERIFICAR
    { sn: 'reassignment_count', bq: 'reassignment_count', type: 'INT64' },
    { sn: 'reopen_count', bq: 'reopen_count', type: 'INT64' },
    { sn: 'calendar_stc', bq: 'calendar_stc_seconds', type: 'INT64' },
    { sn: 'business_stc', bq: 'business_stc_seconds', type: 'INT64' },
  ],

  sc_task: [
    { sn: 'sys_id', bq: 'sys_id', type: 'STRING', value: true },
    { sn: 'number', bq: 'number', type: 'STRING' },
    { sn: 'opened_at', bq: 'opened_at', type: 'TIMESTAMP' },
    { sn: 'sys_created_on', bq: 'sys_created_on', type: 'TIMESTAMP' },
    { sn: 'sys_updated_on', bq: 'sys_updated_on', type: 'TIMESTAMP' },
    { sn: 'closed_at', bq: 'closed_at', type: 'TIMESTAMP' },
    { sn: 'due_date', bq: 'due_date', type: 'TIMESTAMP' },
    { sn: 'state', bq: 'state', type: 'STRING' },
    { sn: 'state', bq: 'state_code', type: 'STRING', value: true },
    { sn: 'priority', bq: 'priority', type: 'STRING' },
    { sn: 'priority', bq: 'priority_code', type: 'STRING', value: true },
    { sn: 'assignment_group', bq: 'assignment_group', type: 'STRING' },
    { sn: 'assignment_group.u_team', bq: 'assignment_group_team', type: 'STRING' },
    { sn: 'assigned_to', bq: 'assigned_to', type: 'STRING' },
    { sn: 'short_description', bq: 'short_description', type: 'STRING' },
    { sn: 'request_item', bq: 'ritm_number', type: 'STRING' },
    { sn: 'request_item.cat_item', bq: 'catalog_item', type: 'STRING' },
    { sn: 'request_item.request.requested_for', bq: 'requested_for', type: 'STRING' },
    { sn: 'request_item.request.requested_for.company', bq: 'requested_for_company', type: 'STRING' },
    { sn: 'made_sla', bq: 'made_sla', type: 'BOOL' },
    { sn: 'reassignment_count', bq: 'reassignment_count', type: 'INT64' },
    { sn: 'calendar_stc', bq: 'calendar_stc_seconds', type: 'INT64' },
  ],

  change_request: [
    { sn: 'sys_id', bq: 'sys_id', type: 'STRING', value: true },
    { sn: 'number', bq: 'number', type: 'STRING' },
    { sn: 'opened_at', bq: 'opened_at', type: 'TIMESTAMP' },
    { sn: 'sys_created_on', bq: 'sys_created_on', type: 'TIMESTAMP' },
    { sn: 'sys_updated_on', bq: 'sys_updated_on', type: 'TIMESTAMP' },
    { sn: 'closed_at', bq: 'closed_at', type: 'TIMESTAMP' },
    { sn: 'start_date', bq: 'planned_start', type: 'TIMESTAMP' },
    { sn: 'end_date', bq: 'planned_end', type: 'TIMESTAMP' },
    { sn: 'work_start', bq: 'work_start', type: 'TIMESTAMP' },
    { sn: 'work_end', bq: 'work_end', type: 'TIMESTAMP' },
    { sn: 'state', bq: 'state', type: 'STRING' },
    { sn: 'state', bq: 'state_code', type: 'STRING', value: true },
    { sn: 'type', bq: 'type', type: 'STRING' },
    { sn: 'category', bq: 'category', type: 'STRING' },
    { sn: 'priority', bq: 'priority', type: 'STRING' },
    { sn: 'risk', bq: 'risk', type: 'STRING' },
    { sn: 'impact', bq: 'impact', type: 'STRING' },
    { sn: 'u_catalog', bq: 'catalog', type: 'STRING' },
    { sn: 'u_assignment_group', bq: 'assignment_group', type: 'STRING' },
    { sn: 'assigned_to', bq: 'assigned_to', type: 'STRING' },
    { sn: 'requested_by', bq: 'requested_by', type: 'STRING' },
    { sn: 'cmdb_ci', bq: 'cmdb_ci', type: 'STRING' },
    { sn: 'business_service', bq: 'business_service', type: 'STRING' },
    { sn: 'close_code', bq: 'close_code', type: 'STRING' },
    { sn: 'short_description', bq: 'short_description', type: 'STRING' },
  ],
};

/** Nombres únicos de campos de ServiceNow para sysparm_fields. */
function snFieldNames_(table) {
  const seen = {};
  return SN_FIELDS[table].map(function (f) { return f.sn; })
    .filter(function (n) { return seen[n] ? false : (seen[n] = true); });
}

/**
 * Convierte un registro de la Table API (sysparm_display_value=all) en una fila.
 * Cada campo llega como { value, display_value }.
 */
function snToBqRow_(rec, table) {
  const row = {};
  SN_FIELDS[table].forEach(function (f) {
    const raw = rec[f.sn];
    let v = raw;
    if (raw !== null && typeof raw === 'object') {
      v = (f.value || f.type !== 'STRING') ? raw.value : raw.display_value;
    }
    row[f.bq] = snConvert_(v, f.type);
  });
  return row;
}

function snConvert_(v, type) {
  if (v === undefined || v === null || v === '') return null;
  switch (type) {
    case 'TIMESTAMP':
      return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(v) ? v : null;
    case 'INT64': {
      const n = parseInt(v, 10);
      return isNaN(n) ? null : n;
    }
    case 'BOOL':
      return v === true || v === 'true' ? true : (v === false || v === 'false' ? false : null);
    default:
      return String(v);
  }
}


// ==================== Secrets ====================
/**
 * Lee un valor de las propiedades del script (Configuración del proyecto > Propiedades del script).
 * Cualquiera con permiso de edición del script puede verlas.
 */
function getSecret_(name) {
  const v = PropertiesService.getScriptProperties().getProperty(name);
  if (!v) throw new Error('Falta la propiedad del script ' + name);
  return v;
}


// ==================== ServiceNow ====================
/**
 * Lectura de la Table API de ServiceNow con usuario y contraseña (Basic Auth).
 *
 * Propiedades del script:
 *   SN_INSTANCE   p. ej. miempresa.service-now.com (con o sin https://)
 *   SN_USER       usuario de integración (idealmente solo lectura)
 *   SN_PASSWORD   contraseña
 */
const SN_URL_MAX = 2000; // límite de UrlFetchApp: 2 KB por URL

function snCredentials_() {
  const p = PropertiesService.getScriptProperties();
  const host = (p.getProperty('SN_INSTANCE') || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (!/^[\w.-]+$/.test(host)) throw new Error('Falta o es inválida la propiedad SN_INSTANCE (p. ej. miempresa.service-now.com)');
  return {
    instance: 'https://' + host,
    user: getSecret_('SN_USER'),
    password: getSecret_('SN_PASSWORD'),
  };
}

/** Prueba de conexión: pide 1 número de incidente. */
function testSnConnection() {
  const c = snCredentials_();
  const res = UrlFetchApp.fetch(c.instance + '/api/now/table/incident?sysparm_limit=1&sysparm_fields=number', {
    headers: {
      Authorization: 'Basic ' + Utilities.base64Encode(c.user + ':' + c.password, Utilities.Charset.UTF_8),
      Accept: 'application/json',
    },
    muteHttpExceptions: true,
  });
  console.log('ServiceNow respondió HTTP ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
}

/**
 * Trae una página de registros.
 * @return {Object[]} registros con cada campo como { value, display_value }
 */
function snFetchPage_(table, query, fields, offset, limit) {
  const c = snCredentials_();
  const params = {
    sysparm_query: query + '^ORDERBYsys_id', // orden estable para paginar por offset
    sysparm_fields: fields.join(','),
    sysparm_display_value: 'all',
    sysparm_exclude_reference_link: 'true',
    sysparm_no_count: 'true',
    sysparm_limit: limit,
    sysparm_offset: offset,
  };
  const url = c.instance + '/api/now/table/' + encodeURIComponent(table) + '?' +
    Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
  if (url.length > SN_URL_MAX) {
    throw new Error('URL de ' + table + ' demasiado larga (' + url.length + ' > ' + SN_URL_MAX + '). Reduce campos o divide el bloque.');
  }

  const options = {
    method: 'get',
    headers: {
      Authorization: 'Basic ' + Utilities.base64Encode(c.user + ':' + c.password, Utilities.Charset.UTF_8),
      Accept: 'application/json',
    },
    muteHttpExceptions: true,
  };

  for (let attempt = 1; ; attempt++) {
    const res = UrlFetchApp.fetch(url, options);
    const code = res.getResponseCode();
    if (code === 200) return JSON.parse(res.getContentText()).result || [];

    const retryable = code === 429 || code >= 500;
    if (!retryable || attempt >= 4) {
      // No se incluye la URL ni los headers en el error para no exponer datos.
      throw new Error('ServiceNow ' + table + ' respondió HTTP ' + code + ': ' + res.getContentText().slice(0, 300));
    }
    Utilities.sleep(Math.pow(2, attempt) * 1000); // 2 s, 4 s, 8 s
  }
}


// ==================== Hojas de cálculo ====================
/**
 * Destino de los datos: una hoja de Google Sheets (propiedad SHEET_ID).
 * Pestañas: sn_incident, sn_sc_task, sn_change_request (una fila por sys_id),
 *           sync_log (historial de ejecuciones) y SLA_Resumen (cálculo de SLA).
 */
function ssCfg_() {
  const id = (PropertiesService.getScriptProperties().getProperty('SHEET_ID') || '').trim();
  if (!/^[\w-]{20,}$/.test(id)) throw new Error('Falta o es inválida la propiedad SHEET_ID (el ID de la hoja de cálculo)');
  return SpreadsheetApp.openById(id);
}

function ssSheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function snCellValue_(v, type) {
  if (v === null || v === undefined) return '';
  if (type === 'TIMESTAMP') return new Date(v.replace(' ', 'T') + 'Z');
  return v;
}

/**
 * Inserta o actualiza filas en la pestaña sn_<tabla>, identificadas por sys_id.
 * Solo reemplaza una fila existente si el registro que llega tiene sys_updated_on igual o más reciente.
 * Agrega al final las columnas nuevas de SN_FIELDS sin borrar las existentes.
 */
function snUpsert_(table, rows) {
  const ss = ssCfg_();
  const sh = ssSheet_(ss, 'sn_' + table);
  const want = SN_FIELDS[table].map(function (f) { return f.bq; });
  const types = {};
  SN_FIELDS[table].forEach(function (f) { types[f.bq] = f.type; });

  let headers = sh.getLastColumn() > 0 ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0] : [];
  want.forEach(function (h) { if (headers.indexOf(h) === -1) headers.push(h); });
  if (sh.getMaxColumns() < headers.length) sh.insertColumnsAfter(sh.getMaxColumns(), headers.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  if (!rows.length) return;

  const lastRow = sh.getLastRow();
  const body = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
  const idCol = headers.indexOf('sys_id');
  const updCol = headers.indexOf('sys_updated_on');
  const byId = {};
  body.forEach(function (r, i) { if (r[idCol]) byId[r[idCol]] = i; });

  rows.forEach(function (row) {
    const line = headers.map(function (h) { return snCellValue_(row[h], types[h]); });
    const at = byId[row[headers[idCol]]];
    if (at === undefined) {
      body.push(line);
      byId[row[headers[idCol]]] = body.length - 1;
      return;
    }
    const old = body[at][updCol];
    const nu = line[updCol];
    const keep = old instanceof Date && (!(nu instanceof Date) || nu < old);
    if (!keep) body[at] = line;
  });

  if (sh.getMaxRows() < body.length + 1) sh.insertRowsAfter(sh.getMaxRows(), body.length + 1 - sh.getMaxRows());
  sh.getRange(2, 1, body.length, headers.length).setValues(body);
}

/** Crea las pestañas y encabezados si no existen. Se puede ejecutar las veces que quieras. */
function setupSheets() {
  const ss = ssCfg_();
  SYNC_SETTINGS.TABLES.forEach(function (t) { snUpsert_(t, []); });
  const log = ssSheet_(ss, 'sync_log');
  if (log.getLastRow() === 0) {
    log.appendRow(['run_id', 'table_name', 'started_at', 'finished_at', 'updated_since', 'rows_received', 'status', 'message']);
  }
  console.log('Hojas listas en: ' + ss.getName());
}


// ==================== SLA ====================
/**
 * Cuenta cerrados e incumplimientos de SLA por mes de creación (opened_at, hora de Bogotá)
 * y escribe el resultado en la pestaña SLA_Resumen.
 * Cerrado = closed_at con valor. Incumplido = cerrado con made_sla = FALSE.
 */
function slaResumen() {
  const ss = ssCfg_();
  const src = ss.getSheetByName('sn_incident');
  if (!src || src.getLastRow() < 2) throw new Error('No hay datos en sn_incident. Ejecuta syncAll() primero.');

  const values = src.getDataRange().getValues();
  const h = values[0];
  const iOpen = h.indexOf('opened_at');
  const iClosed = h.indexOf('closed_at');
  const iMade = h.indexOf('made_sla');

  const byMes = {};
  values.slice(1).forEach(function (r) {
    if (r[iClosed] === '' || r[iClosed] === null) return;
    const mes = r[iOpen] instanceof Date ? Utilities.formatDate(r[iOpen], 'America/Bogota', 'yyyy-MM') : 'SIN FECHA';
    const m = byMes[mes] || (byMes[mes] = { cerrados: 0, no_cumplidos: 0 });
    m.cerrados++;
    if (r[iMade] === false) m.no_cumplidos++;
  });

  const out = [['mes', 'cerrados', 'no_cumplidos', 'cumplimiento']];
  let tc = 0;
  let tn = 0;
  Object.keys(byMes).sort().forEach(function (k) {
    const m = byMes[k];
    tc += m.cerrados;
    tn += m.no_cumplidos;
    out.push([k, m.cerrados, m.no_cumplidos, m.cerrados ? 1 - m.no_cumplidos / m.cerrados : '']);
  });
  out.push(['TOTAL', tc, tn, tc ? 1 - tn / tc : '']);

  const sh = ssSheet_(ss, 'SLA_Resumen');
  sh.clearContents();
  if (sh.getMaxRows() < out.length) sh.insertRowsAfter(sh.getMaxRows(), out.length - sh.getMaxRows());
  sh.getRange(1, 1, out.length, 4).setValues(out);
  sh.getRange(2, 4, out.length - 1, 1).setNumberFormat('0.0%');
  console.log('SLA_Resumen actualizado: ' + tc + ' cerrados, ' + tn + ' no cumplidos.');
}


// ==================== Sync ====================
/**
 * Sincronización ServiceNow -> Google Sheets.
 *
 * Funciones para ejecutar a mano desde el editor:
 *   setupSheets()          crea pestañas y encabezados (una vez, y cada vez que agregues campos)
 *   checkSnFields()        verifica que los campos de SN_FIELDS existan en ServiceNow
 *   syncAll()              ejecuta una sincronización
 *   slaResumen()           calcula cerrados e incumplidos de SLA por mes
 *   installSyncTrigger()   programa syncAll cada SYNC_SETTINGS.EVERY_HOURS horas
 *   resetSync()            borra marcas de agua y cursor: la próxima ejecución recarga todo
 *
 * Funcionamiento:
 *   - Primera vez (sin marca de agua): trae todo el rango de fechas.
 *   - Después: solo registros con sys_updated_on >= última marca de agua - OVERLAP_HOURS.
 *     El solapamiento cubre la diferencia de zona horaria. Los repetidos se resuelven al guardar.
 *   - Consulta bloque por bloque (^NQ) y página por página. Si se acerca al límite de 6 min,
 *     guarda un cursor y programa una continuación en 1 minuto.
 */
const SYNC_SETTINGS = {
  TABLES: ['incident', 'sc_task', 'change_request'],
  PAGE_SIZE: 1000,
  TIME_BUDGET_MS: 4.5 * 60 * 1000,
  OVERLAP_HOURS: 24,
  // 0 = solo el año en curso (created this year).
  YEARS_BACK: 0,
  EVERY_HOURS: 2,
};

function syncAll() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) {
    console.log('Ya hay una sincronización en curso; se omite esta ejecución.');
    return;
  }
  try {
    runSync_();
  } finally {
    lock.releaseLock();
  }
}

/** Disparador de continuación: se borra a sí mismo y sigue donde quedó. */
function syncContinue() {
  deleteTriggers_('syncContinue');
  syncAll();
}

function runSync_() {
  const t0 = Date.now();
  const props = PropertiesService.getScriptProperties();
  let cur = JSON.parse(props.getProperty('SYNC_CURSOR') || 'null');
  if (!cur) {
    cur = { runId: Utilities.getUuid(), startedAt: nowUtc_(), tableIdx: 0, blockIdx: 0, offset: 0, opts: null, maxUpdated: null, rows: 0 };
  }
  const saveCursor = function () { props.setProperty('SYNC_CURSOR', JSON.stringify(cur)); };
  let pagesThisRun = 0;

  while (cur.tableIdx < SYNC_SETTINGS.TABLES.length) {
    const table = SYNC_SETTINGS.TABLES[cur.tableIdx];

    if (!cur.opts) { // inicio de tabla: fija rango y marca de agua para toda la tabla
      const year = new Date().getFullYear();
      const wm = props.getProperty('WM_' + table);
      cur.opts = {
        from: (year - SYNC_SETTINGS.YEARS_BACK) + '-01-01',
        to: (year + 1) + '-01-01',
        updatedSince: wm ? minusHours_(wm, SYNC_SETTINGS.OVERLAP_HOURS) : null,
      };
      cur.maxUpdated = wm;
      cur.rows = 0;
      cur.tableStartedAt = nowUtc_();
      saveCursor();
    }

    try {
      const blocks = buildSnBlockQueries(table, cur.opts);
      const fields = snFieldNames_(table);

      while (cur.blockIdx < blocks.length) {
        // Siempre procesa al menos una página por ejecución, para avanzar.
        if (pagesThisRun > 0 && Date.now() - t0 > SYNC_SETTINGS.TIME_BUDGET_MS) {
          saveCursor();
          ScriptApp.newTrigger('syncContinue').timeBased().after(60 * 1000).create();
          console.log('Tiempo agotado; continúa en 1 min (' + table + ', bloque ' + (cur.blockIdx + 1) + ', offset ' + cur.offset + ').');
          return;
        }

        const recs = snFetchPage_(table, blocks[cur.blockIdx], fields, cur.offset, SYNC_SETTINGS.PAGE_SIZE);
        pagesThisRun++;
        if (recs.length) {
          const rows = recs.map(function (r) { return snToBqRow_(r, table); });
          snUpsert_(table, rows);
          rows.forEach(function (r) {
            if (r.sys_updated_on && (!cur.maxUpdated || r.sys_updated_on > cur.maxUpdated)) cur.maxUpdated = r.sys_updated_on;
          });
          cur.rows += rows.length;
        }
        if (recs.length < SYNC_SETTINGS.PAGE_SIZE) {
          cur.blockIdx++;
          cur.offset = 0;
        } else {
          cur.offset += SYNC_SETTINGS.PAGE_SIZE;
        }
        saveCursor();
      }
    } catch (e) {
      // El cursor queda guardado: la próxima ejecución reintenta desde la misma página.
      safeLog_({ runId: cur.runId, table: table, startedAt: cur.tableStartedAt, updatedSince: cur.opts.updatedSince, rows: cur.rows, status: 'ERROR', message: e.message });
      throw e;
    }

    // Tabla terminada: la marca de agua solo avanza cuando la tabla se completó entera.
    if (cur.maxUpdated) props.setProperty('WM_' + table, cur.maxUpdated);
    safeLog_({ runId: cur.runId, table: table, startedAt: cur.tableStartedAt, updatedSince: cur.opts.updatedSince, rows: cur.rows, status: 'OK', message: null });
    console.log(table + ': ' + cur.rows + ' registros' + (cur.opts.updatedSince ? ' modificados desde ' + cur.opts.updatedSince : ' (carga completa)'));

    cur.tableIdx++;
    cur.blockIdx = 0;
    cur.offset = 0;
    cur.opts = null;
    saveCursor();
  }
  props.deleteProperty('SYNC_CURSOR');
  slaResumen();
}

/** Registra una ejecución en la pestaña sync_log. */
function safeLog_(e) {
  try {
    const sh = ssSheet_(ssCfg_(), 'sync_log');
    if (sh.getLastRow() === 0) {
      sh.appendRow(['run_id', 'table_name', 'started_at', 'finished_at', 'updated_since', 'rows_received', 'status', 'message']);
    }
    sh.appendRow([e.runId, e.table, e.startedAt, nowUtc_(), e.updatedSince || '', e.rows, e.status, e.message ? String(e.message).slice(0, 2000) : '']);
  } catch (err) {
    console.error('No se pudo escribir sync_log: ' + err.message);
  }
}

/** Programa syncAll cada EVERY_HOURS horas (reemplaza el disparador anterior). */
function installSyncTrigger() {
  deleteTriggers_('syncAll');
  ScriptApp.newTrigger('syncAll').timeBased().everyHours(SYNC_SETTINGS.EVERY_HOURS).create();
  console.log('syncAll programado cada ' + SYNC_SETTINGS.EVERY_HOURS + ' h.');
}

/** Fuerza recarga completa en la próxima ejecución. No borra datos de la hoja. */
function resetSync() {
  const props = PropertiesService.getScriptProperties();
  props.deleteProperty('SYNC_CURSOR');
  SYNC_SETTINGS.TABLES.forEach(function (t) { props.deleteProperty('WM_' + t); });
  deleteTriggers_('syncContinue');
  console.log('Sincronización reiniciada.');
}

/**
 * Pide 1 registro por tabla y lista los campos de SN_FIELDS que ServiceNow no devolvió
 * (nombre incorrecto o sin permiso de lectura). Solo lectura.
 */
function checkSnFields() {
  SYNC_SETTINGS.TABLES.forEach(function (table) {
    const fields = snFieldNames_(table);
    const blocks = buildSnBlockQueries(table, {});
    let rec = null;
    for (let i = 0; i < blocks.length && !rec; i++) rec = snFetchPage_(table, blocks[i], fields, 0, 1)[0] || null;
    if (!rec) { console.log(table + ': la consulta no devolvió registros; no se pudo verificar.'); return; }
    const missing = fields.filter(function (f) { return !(f in rec); });
    console.log(table + ': ' + (missing.length ? 'NO EXISTEN o sin permiso -> ' + missing.join(', ') : 'todos los campos OK'));
  });
}

function deleteTriggers_(handler) {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === handler) ScriptApp.deleteTrigger(t);
  });
}

/** 'yyyy-MM-dd HH:mm:ss' (UTC) menos N horas, mismo formato. */
function minusHours_(s, hours) {
  const d = new Date(s.replace(' ', 'T') + 'Z');
  return new Date(d.getTime() - hours * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

function nowUtc_() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ') + '+00:00';
}

// ==================== Summary web (doGet + KPIs) ====================
// Antes vivía en Dashboard.gs. Un solo Code.gs para pegar en Apps Script.
/**
 * Front del dashboard (Summary). Lee las pestañas sn_incident, sn_sc_task y
 * sn_change_request de la hoja SHEET_ID. No modifica la sincronización de Code.gs.
 */

var DASHBOARD_TZ_ = 'America/Bogota';
var MES_ES_ = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('LA - Monthly Operations Report')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * KPIs del Summary (YTD del año indicado). Lo llama Index.html con google.script.run.
 * @param {number=} year
 * @return {Object}
 */
var SUMMARY_CYBER_PROP_ = 'SUMMARY_CYBER_COMMENT';

function getSummaryData(year) {
  var y = Number(year) || Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'yyyy'));
  var ss = ssCfg_();
  var updated = lastSyncText_(ss);
  var cyber = readCyberComment_();
  return {
    year: y,
    asOfMonth: MES_ES_[Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'M')) - 1],
    updated: updated,
    incidents: summaryIncidents_(ss, y),
    changes: summaryOps_(ss, 'sn_change_request', y),
    requests: summaryOps_(ss, 'sn_sc_task', y),
    cyberComment: cyber.text,
    cyberCommentUpdated: cyber.updated,
  };
}

/**
 * Guarda el comentario manual de la card Cybersecurity (propiedad del script).
 * Lo llama Index.html con google.script.run.
 * @param {string} text
 * @return {{ok:boolean, text:string, updated:string}}
 */
function saveCyberComment(text) {
  var clean = String(text == null ? '' : text).replace(/\r\n/g, '\n').trim();
  if (clean.length > 4000) {
    throw new Error('El comentario de Cybersecurity admite máximo 4000 caracteres');
  }
  var stamp = Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'dd-MM-yyyy HH:mm');
  PropertiesService.getScriptProperties().setProperty(
    SUMMARY_CYBER_PROP_,
    JSON.stringify({ text: clean, updated: stamp })
  );
  return { ok: true, text: clean, updated: stamp };
}

function readCyberComment_() {
  var raw = PropertiesService.getScriptProperties().getProperty(SUMMARY_CYBER_PROP_) || '';
  if (!raw) return { text: '', updated: '' };
  try {
    var o = JSON.parse(raw);
    return {
      text: String(o.text || ''),
      updated: String(o.updated || ''),
    };
  } catch (e) {
    // Valor antiguo: texto plano
    return { text: String(raw), updated: '' };
  }
}

/** Prueba desde el editor: registra los KPIs sin publicar. */
function testSummaryData() {
  var d = getSummaryData();
  console.log(JSON.stringify(d));
}

function lastSyncText_(ss) {
  var sh = ss.getSheetByName('sync_log');
  if (!sh || sh.getLastRow() < 2) return '';
  var values = sh.getDataRange().getValues();
  var h = values[0];
  var iFin = h.indexOf('finished_at');
  var iStatus = h.indexOf('status');
  if (iFin < 0) return '';
  for (var i = values.length - 1; i >= 1; i--) {
    if (iStatus >= 0 && String(values[i][iStatus]) !== 'OK') continue;
    var fin = values[i][iFin];
    if (fin instanceof Date) {
      return Utilities.formatDate(fin, DASHBOARD_TZ_, 'dd-MM-yyyy');
    }
    if (fin) return String(fin).slice(0, 10);
  }
  return '';
}

function sheetRows_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return { headers: [], rows: [] };
  var values = sh.getDataRange().getValues();
  return { headers: values[0], rows: values.slice(1) };
}

function col_(headers, name) {
  return headers.indexOf(name);
}

function yearOf_(v) {
  if (!(v instanceof Date) || isNaN(v.getTime())) return null;
  return Number(Utilities.formatDate(v, DASHBOARD_TZ_, 'yyyy'));
}

function isClosedState_(state) {
  return /(closed|cancel|complete|skipped|rejected)/i.test(String(state || ''));
}

/**
 * Incidentes YTD: total por opened_at; SLA sobre cerrados (closed_at) con made_sla.
 * Fuera de SLA = cerrado y made_sla === false (misma regla que slaResumen).
 */
function summaryIncidents_(ss, year) {
  var data = sheetRows_(ss, 'sn_incident');
  var h = data.headers;
  var iOpen = col_(h, 'opened_at');
  var iClosed = col_(h, 'closed_at');
  var iMade = col_(h, 'made_sla');
  var total = 0;
  var closed = 0;
  var out = 0;

  data.rows.forEach(function (r) {
    if (yearOf_(r[iOpen]) !== year) return;
    total++;
    if (r[iClosed] === '' || r[iClosed] === null) return;
    closed++;
    if (r[iMade] === false) out++;
  });

  return {
    total: total,
    closed: closed,
    outOfSla: out,
    slaPct: closed ? Math.round((1 - out / closed) * 10000) / 100 : null,
  };
}

/**
 * Changes / Requests YTD por sys_created_on (o opened_at si no hay created).
 * Closed = closed_at con valor o estado cerrado/cancelado/completo.
 * Active = no cerrados.
 */
function summaryOps_(ss, sheetName, year) {
  var data = sheetRows_(ss, sheetName);
  var h = data.headers;
  var iCreated = col_(h, 'sys_created_on');
  var iOpened = col_(h, 'opened_at');
  var iClosed = col_(h, 'closed_at');
  var iState = col_(h, 'state');
  var created = 0;
  var closed = 0;
  var active = 0;

  data.rows.forEach(function (r) {
    var when = iCreated >= 0 && r[iCreated] instanceof Date ? r[iCreated] : r[iOpened];
    if (yearOf_(when) !== year) return;
    created++;
    var done = (iClosed >= 0 && r[iClosed] !== '' && r[iClosed] !== null) ||
      (iState >= 0 && isClosedState_(r[iState]));
    if (done) closed++;
    else active++;
  });

  return { created: created, closed: closed, active: active };
}

// ==================== Tabs Incidents / Request / Changes ====================

var GLOBAL_COMPANY_HINTS_ = [
  'ecan', 'canada', 'corporate france', 'emea digital', 'filipinas', 'philippines',
  'south asia', 'technology and services'
];

function companyCountry_(name) {
  var n = String(name || '').toLowerCase();
  if (!n) return 'Sin dato';
  for (var i = 0; i < GLOBAL_COMPANY_HINTS_.length; i++) {
    if (n.indexOf(GLOBAL_COMPANY_HINTS_[i]) !== -1) return 'Global';
  }
  var m = String(name).match(/^Holcim\s+(.+)$/i);
  return m ? m[1] : String(name);
}

function priorityBucket_(priority) {
  var p = String(priority || '').toUpperCase();
  if (p.indexOf('P1') === 0 || p === '1' || p.indexOf('CRITICAL') >= 0) return 'P1';
  if (p.indexOf('P2') === 0 || p === '2' || p.indexOf('HIGH') >= 0) return 'P2';
  if (p.indexOf('P3') === 0 || p === '3' || p.indexOf('MODERATE') >= 0 || p.indexOf('MEDIUM') >= 0) return 'P3';
  return 'P3';
}

function monthLabelEs_(m) {
  return ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][m - 1] || String(m);
}

function blankAgg_() {
  return { p1: 0, p2: 0, p3: 0, closed: 0, slaOut: 0, total: 0 };
}

function bumpPriority_(agg, pr) {
  if (pr === 'P1') agg.p1++;
  else if (pr === 'P2') agg.p2++;
  else agg.p3++;
  agg.total = agg.p1 + agg.p2 + agg.p3;
}

/**
 * Datos agregados para la pestaña Incidents (desde sn_incident).
 * Equipo = assignment_group; Área = assignment_group_team (team).
 */
function getIncidentsTabData(year) {
  var y = Number(year) || Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'yyyy'));
  var ss = ssCfg_();
  var data = sheetRows_(ss, 'sn_incident');
  var h = data.headers;
  var iOpen = col_(h, 'opened_at');
  var iClosed = col_(h, 'closed_at');
  var iMade = col_(h, 'made_sla');
  var iCo = col_(h, 'company');
  var iPr = col_(h, 'priority');
  var iGrp = col_(h, 'assignment_group');
  var iTeam = col_(h, 'assignment_group_team');
  var iState = col_(h, 'state');

  var byCo = {};
  var byArea = {};
  var byEquipo = {};
  var byMonth = {};
  var i;

  for (i = 1; i <= 12; i++) byMonth[i] = 0;

  data.rows.forEach(function (r) {
    if (yearOf_(r[iOpen]) !== y) return;
    var pr = priorityBucket_(r[iPr]);
    var coName = String(r[iCo] || '').trim() || 'Sin dato';
    if (coName === 'Sin dato') return; // ocultar filas sin empresa
    var country = companyCountry_(coName);
    if (country === 'Sin dato') return;

    var co = byCo[coName] || (byCo[coName] = Object.assign({ name: coName, country: country }, blankAgg_()));
    bumpPriority_(co, pr);
    if (r[iClosed] !== '' && r[iClosed] !== null) {
      co.closed++;
      if (r[iMade] === false) co.slaOut++;
      if (r[iOpen] instanceof Date) {
        var m = Number(Utilities.formatDate(r[iOpen], DASHBOARD_TZ_, 'M'));
        byMonth[m] = (byMonth[m] || 0) + 1;
      }
    } else if (r[iOpen] instanceof Date) {
      var m2 = Number(Utilities.formatDate(r[iOpen], DASHBOARD_TZ_, 'M'));
      byMonth[m2] = (byMonth[m2] || 0) + 1;
    }

    var areaName = String(r[iTeam] || '').trim() || 'Sin team';
    var area = byArea[areaName] || (byArea[areaName] = Object.assign({ name: areaName }, blankAgg_()));
    bumpPriority_(area, pr);
    if (r[iClosed] !== '' && r[iClosed] !== null) {
      area.closed++;
      if (r[iMade] === false) area.slaOut++;
    }

    var eqName = String(r[iGrp] || '').trim() || 'Sin grupo';
    var eq = byEquipo[eqName] || (byEquipo[eqName] = Object.assign({ name: eqName }, blankAgg_()));
    bumpPriority_(eq, pr);
    if (r[iClosed] !== '' && r[iClosed] !== null) {
      eq.closed++;
      if (r[iMade] === false) eq.slaOut++;
    }
  });

  function toList(map) {
    return Object.keys(map).map(function (k) { return map[k]; })
      .filter(function (row) { return row.total > 0; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  var months = [];
  for (i = 1; i <= 12; i++) {
    if (byMonth[i]) months.push({ label: monthLabelEs_(i), value: byMonth[i] });
  }

  return {
    year: y,
    updated: lastSyncText_(ss),
    companies: toList(byCo),
    areas: toList(byArea),
    equipos: toList(byEquipo),
    months: months,
  };
}

/**
 * Datos para Request (sc_task) o Changes (change_request).
 * @param {string} kind 'request' | 'change'
 */
function getOpsTabData(kind, year) {
  var y = Number(year) || Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'yyyy'));
  var sheet = kind === 'change' ? 'sn_change_request' : 'sn_sc_task';
  var ss = ssCfg_();
  var data = sheetRows_(ss, sheet);
  var h = data.headers;
  var iCreated = col_(h, 'sys_created_on');
  var iOpened = col_(h, 'opened_at');
  var iClosed = col_(h, 'closed_at');
  var iState = col_(h, 'state');
  var iGrp = col_(h, 'assignment_group');
  var iTeam = col_(h, 'assignment_group_team');
  var iCo = col_(h, kind === 'change' ? 'company' : 'requested_for_company');
  if (iCo < 0) iCo = col_(h, 'company');

  var byStatus = {};
  var byEquipo = {};
  var byArea = {};
  var byCountry = {};
  var byMonth = {};
  var created = 0;
  var closed = 0;
  var active = 0;
  var i;

  for (i = 1; i <= 12; i++) byMonth[i] = { created: 0, closed: 0 };

  data.rows.forEach(function (r) {
    var when = iCreated >= 0 && r[iCreated] instanceof Date ? r[iCreated] : r[iOpened];
    if (yearOf_(when) !== y) return;
    created++;
    var done = (iClosed >= 0 && r[iClosed] !== '' && r[iClosed] !== null) ||
      (iState >= 0 && isClosedState_(r[iState]));
    if (done) closed++;
    else active++;

    if (when instanceof Date) {
      var m = Number(Utilities.formatDate(when, DASHBOARD_TZ_, 'M'));
      byMonth[m].created++;
      if (done) byMonth[m].closed++;
    }

    var st = String(r[iState] || 'Sin status').trim() || 'Sin status';
    byStatus[st] = (byStatus[st] || 0) + 1;

    var eq = String(r[iGrp] || '').trim() || 'Sin grupo';
    byEquipo[eq] = (byEquipo[eq] || 0) + 1;

    var area = String(r[iTeam] || '').trim() || 'Sin team';
    byArea[area] = (byArea[area] || 0) + 1;

    var co = iCo >= 0 ? String(r[iCo] || '').trim() : '';
    var country = companyCountry_(co || 'Global');
    if (country !== 'Sin dato') byCountry[country] = (byCountry[country] || 0) + 1;
  });

  function topMap(map) {
    return Object.keys(map).map(function (k) { return { name: k, total: map[k] }; })
      .filter(function (x) { return x.total > 0; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  var months = [];
  for (i = 1; i <= 12; i++) {
    if (byMonth[i].created || byMonth[i].closed) {
      months.push({
        label: monthLabelEs_(i),
        created: byMonth[i].created,
        closed: byMonth[i].closed,
      });
    }
  }

  return {
    kind: kind === 'change' ? 'change' : 'request',
    year: y,
    updated: lastSyncText_(ss),
    kpis: { created: created, closed: closed, active: active },
    statuses: topMap(byStatus),
    equipos: topMap(byEquipo),
    areas: topMap(byArea),
    countries: topMap(byCountry),
    months: months,
  };
}

function testIncidentsTabData() {
  console.log(JSON.stringify(getIncidentsTabData()));
}

function testOpsTabData() {
  console.log(JSON.stringify(getOpsTabData('request')));
  console.log(JSON.stringify(getOpsTabData('change')));
}

