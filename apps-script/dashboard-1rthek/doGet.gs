// Solo para un proyecto de Apps Script DEDICADO al dashboard (en un proyecto que ya tenga doGet, no copiar:
// agregar en su doGet existente:  if (e && e.parameter && e.parameter.view === 'monthly-report') return monthlyReportPage(e);)
function doGet(e) { return monthlyReportPage(e); }
