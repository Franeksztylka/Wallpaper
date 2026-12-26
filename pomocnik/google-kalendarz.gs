// Wklej na https://script.google.com jako nowy projekt.
// TOKEN zmień na długi, losowy ciąg i ten sam wpisz w .env jako CALENDAR_TOKEN.
const TOKEN = 'ZMIEN_MNIE';

function doGet(e) {
  if (TOKEN === 'ZMIEN_MNIE' || e.parameter.token !== TOKEN) {
    return json({ error: 'brak dostępu' });
  }
  const now = new Date();
  const week = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const zone = Session.getScriptTimeZone();
  const events = CalendarApp.getDefaultCalendar()
    .getEvents(now, week)
    .filter(ev => !ev.isAllDayEvent() && ev.getStartTime() >= now)
    .slice(0, 5)
    .map(ev => ({
      data: Utilities.formatDate(ev.getStartTime(), zone, 'yyyy-MM-dd'),
      godzina: Utilities.formatDate(ev.getStartTime(), zone, 'HH:mm'),
      tytul: ev.getTitle()
    }));
  return json({ events: events });
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
