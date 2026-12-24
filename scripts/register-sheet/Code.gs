// Apps Script web app bound to the registrations spreadsheet. The header's REGISTER form posts here
// and each person gets a row in the Registrations tab. Setup is in README.md next to this file.
// Replies with { ok: true, duplicate } or { ok: false, error }.

var SHEET_NAME = "Registrations";
var HEADERS = ["Timestamp", "First name", "Last name", "WhatsApp", "Email", "Locale", "Page"];

function doPost(e) {
  try {
    var p = (e && e.parameter) || {};

    // honeypot: people never see this field, so if it's filled it's a bot
    if (p.website) return reply({ ok: true, duplicate: false });

    var firstName = clean(p.firstName, 80);
    var lastName = clean(p.lastName, 80);
    var whatsapp = clean(p.whatsapp, 24).replace(/\s+/g, "");
    var email = clean(p.email, 254).toLowerCase();

    if (!firstName || !lastName || !whatsapp || !email) return reply({ ok: false, error: "missing" });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, error: "email" });
    if (!/^\+?\d{7,15}$/.test(whatsapp)) return reply({ ok: false, error: "whatsapp" });

    // one writer at a time, so two submissions can't take the same row or both pass the duplicate check
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = getSheet();
      if (hasEmail(sheet, email)) return reply({ ok: true, duplicate: true });
      sheet.appendRow([new Date(), firstName, lastName, whatsapp, email, clean(p.locale, 8), clean(p.page, 200)]);
    } finally {
      lock.releaseLock();
    }

    return reply({ ok: true, duplicate: false });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

// health check
function doGet() {
  return reply({ ok: true, service: "beyond-service-register" });
}

function getSheet() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    // keep phone numbers as text so +234... isn't turned into a number
    sheet.getRange("D:D").setNumberFormat("@");
  }
  return sheet;
}

function hasEmail(sheet, email) {
  var last = sheet.getLastRow();
  if (last < 2) return false;
  var emails = sheet.getRange(2, 5, last - 1, 1).getValues();
  for (var i = 0; i < emails.length; i++) {
    if (String(emails[i][0]).toLowerCase() === email) return true;
  }
  return false;
}

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
