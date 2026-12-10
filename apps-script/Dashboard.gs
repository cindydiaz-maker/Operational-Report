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
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * KPIs del Summary (YTD del año indicado). Lo llama Index.html con google.script.run.
 * @param {number=} year
 * @return {Object}
 */
function getSummaryData(year) {
  var y = Number(year) || Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'yyyy'));
  var ss = ssCfg_();
  var updated = lastSyncText_(ss);
  return {
    year: y,
    asOfMonth: MES_ES_[Number(Utilities.formatDate(new Date(), DASHBOARD_TZ_, 'M')) - 1],
    updated: updated,
    incidents: summaryIncidents_(ss, y),
    changes: summaryOps_(ss, 'sn_change_request', y),
    requests: summaryOps_(ss, 'sn_sc_task', y),
  };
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
