// All wording outside the event types. [German, English]
const TEXT = {
  recent: ['Letzte Einträge', 'Recent entries'],
  local: ['Testversion. Einträge bleiben nur auf diesem Gerät.', 'Test version. Entries stay on this device only.'],
  empty: ['Noch keine Einträge. Unten tippen, um den ersten zu machen.', 'No entries yet. Tap below to make the first one.'],
  addExamples: ['Beispiele laden', 'Load examples'],
  removeExamples: ['Beispiele entfernen', 'Remove examples'],
  example: ['Beispiel', 'Example'],
  back: ['Zurück', 'Back'],
  cancel: ['Abbrechen', 'Cancel'],
  next: ['Weiter', 'Next'],
  skip: ['Überspringen', 'Skip'],
  save: ['Speichern', 'Save'],
  remove: ['Löschen', 'Delete'],
  now: ['Jetzt', 'Now'],
  today: ['Heute', 'Today'],
  yesterday: ['Gestern', 'Yesterday'],
  min: ['Min', 'min'],
  sec: ['Sek', 'sec'],
  hour: ['Std', 'h'],
  average: ['Durchschnitt', 'Average'],
  noAverage: ['Noch kein Durchschnitt für diese Art. Startwert 1:00.', 'No average for this type yet. Starts at 1:00.'],
  dictate: ['Ins Feld tippen, dann das Mikrofon auf der Tastatur zum Diktieren.', 'Tap the field, then the microphone on the keyboard to dictate.'],
  clear: ['Nochmal tippen hebt die Auswahl auf.', 'Tap again to clear.'],
  notes: ['Notizen', 'Notes'],
  turn: ['Zeiger zurückdrehen oder die Uhrzeit antippen.', 'Turn the hand back, or tap the time.'],
  clock: ['Uhrzeit, Zeiger drehen', 'Time, turn the hand'],
  step: ['Schritt', 'Step'],
  saved: ['Gespeichert', 'Saved'],
  removed: ['Gelöscht', 'Deleted'],
  discarded: ['Verworfen', 'Discarded'],
  undo: ['Rückgängig', 'Undo'],
  failed: ['Speichern hat nicht geklappt. Bitte nochmal versuchen.', 'Saving did not work. Please try again.'],
  update: ['Neue Version verfügbar', 'New version available'],
  load: ['Laden', 'Load'],
  about: ['Info', 'About'],
  installTitle: ['Auf dem iPhone installieren', 'Install on the iPhone'],
  installWhy: ['Bitte zuerst installieren und dann eintragen. Einträge aus Safari erscheinen nicht in der installierten App.', 'Please install first, then log. Entries made in Safari do not appear in the installed app.'],
  installSteps: [
    ['Diese Seite in Safari öffnen.', 'Auf Teilen tippen (Quadrat mit Pfeil). Auf neueren iPhones liegt es hinter den drei Punkten.', '„Zum Home-Bildschirm“ wählen, „Als Web-App öffnen“ eingeschaltet lassen und hinzufügen.'],
    ['Open this page in Safari.', 'Tap Share (the square with an arrow). On newer iPhones it is behind the three dots.', 'Choose "Add to Home Screen", leave "Open as Web App" on, and add it.'],
  ],
  dataTitle: ['Daten', 'Data'],
  dataText: ['Es gibt noch keine Übertragung zwischen Geräten und keine Sicherung. Bitte die Logbücher weiterführen.', 'There is no sync between devices and no backup yet. Please keep using the paper logs.'],
  serverTitle: ['Geräte und Server', 'Devices and server'],
  notConnected: ['Noch nicht verbunden. Einträge bleiben auf diesem Gerät.', 'Not connected yet. Entries stay on this device.'],
  waitingShort: ['Wartet auf Freigabe', 'Waiting to be allowed'],
  lockedShort: ['Dieses Gerät hat keinen Zugriff mehr', 'This device no longer has access'],
  unsent: ['Noch nicht übertragen: {0}', 'Not sent yet: {0}'],
  offline: ['Server nicht erreichbar, alles gespeichert', 'Server out of reach, everything is saved'],
  synced: ['Alles übertragen', 'Everything is synced'],
  loading: ['Lädt …', 'Loading …'],
  show: ['Ansehen', 'Show'],
  connectTitle: ['Mit dem Server verbinden', 'Connect to the server'],
  connectText: ['Danach sind die Einträge auf allen freigegebenen Geräten zu sehen.', 'Entries then appear on every device that is allowed.'],
  connectAgain: ['Neu verbinden', 'Connect again'],
  unknownText: ['Der Server kennt dieses Gerät nicht. Die Einträge auf diesem Gerät bleiben erhalten und werden nach dem Verbinden übertragen.', 'The server does not know this device. The entries on this device are kept and sent once it is connected.'],
  address: ['Adresse des Servers', 'Server address'],
  changeAddress: ['Adresse ändern', 'Change address'],
  deviceName: ['Name für dieses Gerät', 'Name for this device'],
  deviceExample: ['z. B. iPhone Mama', 'e.g. Mum\'s iPhone'],
  code: ['Einrichtungscode', 'Setup code'],
  codeHint: ['Er steht in der Datei setup-code.txt im Eddy-Ordner auf dem NAS.', 'It is in the file setup-code.txt in the Eddy folder on the NAS.'],
  haveCode: ['Ich habe einen Einrichtungscode', 'I have a setup code'],
  connect: ['Verbinden', 'Connect'],
  pendingTitle: ['Auf einem anderen Gerät freigeben', 'Allow it on another device'],
  pendingText: ['Eddy auf einem verbundenen Gerät öffnen und dort dieses Gerät erlauben. Die Nummer muss übereinstimmen:', 'Open Eddy on a connected device and allow this one there. The number must match:'],
  numberIs: ['Möchte Zugriff. Nummer {0}', 'Wants access. Number {0}'],
  wantsAccess: ['Ein neues Gerät möchte Zugriff', 'A new device wants access'],
  lockedOut: ['Gesperrt', 'Locked out'],
  lockedTitle: ['Dieses Gerät ist gesperrt', 'This device is locked out'],
  lockedText: ['Es bekommt keine neuen Einträge mehr. Ein verbundenes Gerät kann es wieder erlauben.', 'It no longer gets new entries. A connected device can allow it again.'],
  thisDevice: ['Dieses Gerät', 'This device'],
  lastSeen: ['Zuletzt da: {0}', 'Last seen: {0}'],
  allow: ['Erlauben', 'Allow'],
  refuse: ['Ablehnen', 'Refuse'],
  allowAgain: ['Wieder erlauben', 'Allow again'],
  lockOut: ['Sperren', 'Lock out'],
  devices: ['Geräte', 'Devices'],
  offlineText: ['Dafür muss der Server erreichbar sein.', 'This needs a connection to the server.'],
  refusedTitle: ['Einträge nicht angenommen', 'Entries not accepted'],
  refusedText: ['Der Server hat {0} Einträge nicht angenommen. Sie sind nur auf diesem Gerät gespeichert.', 'The server did not accept {0} entries. They are saved on this device only.'],
  backups: ['Sicherung', 'Backup'],
  lastBackup: ['Letzte Sicherung: {0}', 'Last backup: {0}'],
  noBackup: ['Noch keine Sicherung. Die erste kommt heute Nacht.', 'No backup yet. The first one is made tonight.'],
  backupNow: ['Jetzt sichern', 'Back up now'],
  backupDone: ['Gesichert', 'Backed up'],
  backupFailed: ['Die letzte Sicherung hat nicht geklappt', 'The last backup did not work'],
  version: ['Version', 'Version'],
  checkUpdates: ['Nach Updates suchen', 'Check for updates'],
  upToDate: ['Das ist die neueste Version.', 'This is the newest version.'],
  newer: ['Version {0} ist verfügbar. Sie wird auf dem NAS installiert.', 'Version {0} is available. It is installed on the NAS.'],
  whatsNew: ['Was ist neu?', 'What is new?'],
  serverErrors: [
    {
      offline: 'Unter dieser Adresse ist kein Eddy-Server erreichbar.', address: 'Das ist keine gültige Adresse.', name: 'Bitte einen Namen eingeben.',
      code: 'Der Einrichtungscode stimmt nicht.', slow: 'Zu viele Versuche. Bitte in 10 Minuten nochmal.', stopped: 'Der Server hat ein Problem. Bitte seine Adresse im Browser öffnen.',
      norepo: 'Es wurde noch keine Version veröffentlicht.', server: 'Das hat nicht geklappt. Bitte nochmal versuchen.',
    },
    {
      offline: 'No Eddy server can be reached at this address.', address: 'This is not a valid address.', name: 'Please enter a name.',
      code: 'The setup code is not right.', slow: 'Too many attempts. Please try again in 10 minutes.', stopped: 'The server has a problem. Open its address in the browser.',
      norepo: 'No version has been published yet.', server: 'That did not work. Please try again.',
    },
  ],
  sharedData: ['Einträge sind auf diesem Gerät und auf dem Server gespeichert.', 'Entries are saved on this device and on the server.'],
  clearAll: ['Alle Einträge löschen', 'Delete all entries'],
  allRemoved: ['Alle Einträge gelöscht', 'All entries deleted'],
  report: ['Bericht (PDF)', 'Report (PDF)'],
  layoutList: ['Liste', 'List'],
  layoutCalendar: ['Kalender', 'Calendar'],
  include: ['Einträge', 'Events'],
  statistics: ['Anfall-Statistik', 'Seizure statistics'],
  showMonths: ['Monate in Liste oder Kalender', 'Months in the list or calendar'],
  showMonthsHint: ['Mit dem laufenden Monat', 'Including the current month'],
  meanMonths: ['Monate für den Mittelwert', 'Months for the mean'],
  meanMonthsHint: ['Nur volle Monate. Gilt für die ganze Statistik.', 'Full months only. Applies to all statistics.'],
  parts: [
    { table: 'Übersicht mit Mittelwert und Schwankung', charts: 'Balkendiagramme', trend: 'Trend und Prognose', link: 'Zusammenhang von Anzahl und Dauer' },
    { table: 'Table with mean and variance', charts: 'Bar charts', trend: 'Trend and forecast', link: 'Correlation of number and length' },
  ],
  fewer: ['weniger', 'fewer'],
  greater: ['mehr', 'more'],
  source: ['Daten', 'Data'],
  sourceDemo: ['Erfunden', 'Made-up'],
  sourceOwn: ['Eigene', 'My entries'],
  sourceNone: ['Es gibt noch keine eigenen Einträge.', 'There are no entries of your own yet.'],
  blankHint: ['Name, Geburtsdatum und andere persönliche Angaben bleiben leer, zum Ausfüllen von Hand.', 'Name, date of birth and other personal details stay blank, to fill in by hand.'],
  notesHint: ['Notizen können Namen enthalten.', 'Notes may contain names.'],
  create: ['PDF erstellen', 'Create PDF'],
  reportFailed: ['Das PDF konnte nicht erstellt werden.', 'The PDF could not be created.'],
  fileName: ['bericht', 'report'],

  // ---- Inside the PDF. {0}, {1} ... are filled in by fill(). ----
  reportTitle: ['Ereignisbericht', 'Event report'],
  created: ['Erstellt am', 'Created on'],
  personName: ['Name', 'Name'],
  birthDate: ['Geburtsdatum', 'Date of birth'],
  demoMark: ['ERFUNDENE BEISPIELDATEN', 'MADE-UP EXAMPLE DATA'],
  blanks: [
    ['Name', 'Geburtsdatum', 'Adresse', 'Telefon', 'Krankenkasse und Versichertennummer', 'Eltern / Kontaktperson', 'Praxis / Klinik', 'Diagnosen', 'Aktuelle Medikamente', 'Allergien'],
    ['Name', 'Date of birth', 'Address', 'Phone', 'Health insurance and number', 'Parents / contact person', 'Doctor / clinic', 'Diagnoses', 'Current medication', 'Allergies'],
  ],
  overview: ['Anfälle: Übersicht', 'Seizures: overview'],
  month: ['Monat', 'Month'],
  number: ['Anzahl', 'Number'],
  againstMean: ['zum Mittel', 'vs. mean'],
  meanLength: ['Ø Dauer', 'Mean length'],
  range: ['Spanne', 'Range'],
  soFar: ['(bisher)', '(so far)'],
  meanOf: ['Mittel (volle Monate: {0})', 'Mean (full months: {0})'],
  fewMonths: ['Volle Monate mit Einträgen bisher: {0}. Gewünscht waren {1}.', 'Full months logged so far: {0}. The mean was set to {1}.'],
  meanNote: ['Dauer in Minuten:Sekunden. Der laufende Monat zählt nicht für den Mittelwert. Die mittlere Dauer ist der Mittelwert aller einzelnen Anfälle.', 'Length in minutes:seconds. The current month does not count towards the mean. The mean length is the mean of all single seizures.'],
  variance: ['Anfälle: Schwankung', 'Seizures: variance'],
  perMonth: ['Anfälle pro Monat', 'Seizures per month'],
  lengthEach: ['Dauer der Anfälle', 'Length of seizures'],
  mean: ['Mittel', 'Mean'],
  deviation: ['Standardabw.', 'Standard deviation'],
  variation: ['Streuung', 'Variation'],
  levels: [['niedrig', 'mittel', 'hoch'], ['low', 'medium', 'high']],
  varianceNote: ['Streuung = Standardabweichung geteilt durch Mittelwert. Niedrig: unter 20 %, mittel: 20 bis 50 %, hoch: über 50 %. Diese Stufen sind keine medizinischen Grenzwerte.', 'Variation = standard deviation divided by mean. Low: under 20 %, medium: 20 to 50 %, high: over 50 %. These levels are not medical limits.'],
  charts: ['Anfälle: Diagramme', 'Seizures: bar charts'],
  meanLengthMonth: ['Mittlere Dauer pro Monat', 'Mean length per month'],
  notEntered: ['Nicht angegeben', 'Not entered'],
  lastBar: ['Der letzte Balken ({0}) ist ein unvollständiger Monat.', 'The last bar ({0}) is an unfinished month.'],
  trend: ['Anfälle: Trend und Prognose', 'Seizures: trend and forecast'],
  trendShort: ['Trend', 'Trend'],
  noTrend: ['Dafür braucht es mindestens {0} volle Monate.', 'This needs at least {0} full months.'],
  change: ['Änderung/Monat', 'Change per month'],
  directions: [['fallend', 'nicht eindeutig', 'steigend'], ['falling', 'no clear trend', 'rising']],
  trendNote: ['Punkte: volle Monate. Linie: Trend, gestrichelt fortgesetzt. Quadrate: Prognose für ganze Monate, mit dem Bereich, in den ein Monat in 95 von 100 Fällen fällt. „Steigend“ oder „fallend“ steht nur da, wenn Zufall unwahrscheinlich ist (95 %). Die Prognose verlängert nur die Linie und ist keine medizinische Vorhersage.', 'Dots: full months. Line: trend, continued as dashes. Squares: forecast for whole months, with the range that a month falls into in 95 of 100 cases. "Rising" or "falling" is only stated when chance is unlikely (95 %). The forecast only extends the line and is not a medical prediction.'],
  link: ['Anfälle: Zusammenhang von Anzahl und Dauer', 'Seizures: correlation of number and length'],
  noLink: ['Dafür braucht es mindestens {0} Wochen mit Anfällen unterschiedlicher Anzahl und Dauer.', 'This needs at least {0} weeks with seizures that differ in number and length.'],
  linkAxisX: ['Anfälle in der Woche', 'Seizures in the week'],
  linkAxisY: ['Mittlere Dauer in der Woche', 'Mean length in the week'],
  strengths: [['Schwacher Zusammenhang', 'Mittlerer Zusammenhang', 'Starker Zusammenhang'], ['Weak correlation', 'Moderate correlation', 'Strong correlation']],
  linkUp: ['In Wochen mit mehr Anfällen dauern sie länger.', 'in weeks with more seizures, they last longer.'],
  linkDown: ['In Wochen mit mehr Anfällen dauern sie kürzer.', 'in weeks with more seizures, they are shorter.'],
  linkNone: ['Kein eindeutiger Zusammenhang', 'No clear correlation'],
  linkNumbers: ['Korrelation r = {0} (95-%-Bereich {1} bis {2}), {3} Wochen mit Anfällen.', 'Correlation r = {0} (95 % range {1} to {2}), {3} weeks with seizures.'],
  linkNote: ['Jeder Kreis ist eine Woche. r liegt zwischen -1 und 1, 0 bedeutet kein Zusammenhang. Ein Zusammenhang sagt nichts über die Ursache.', 'Each circle is one week. r lies between -1 and 1, and 0 means no correlation. A correlation says nothing about the cause.'],
  eventList: ['Liste der Einträge', 'List of events'],
  noEvents: ['Keine Einträge in diesem Zeitraum.', 'No events in this period.'],
  date: ['Datum', 'Date'],
  time: ['Zeit', 'Time'],
  event: ['Eintrag', 'Event'],
  details: ['Einzelheiten', 'Details'],
  more: ['+{0} weitere', '+{0} more'],
  monthTotal: ['Anfälle: {0} (groß {1}, klein {2}), mittlere Dauer {3}', 'Seizures: {0} (big {1}, small {2}), mean length {3}'],
  calendarKey: ['Uhrzeit, Dauer in Min:Sek, {0}, {1}', 'Time, length in min:sec, {0}, {1}'],
  toiletLetters: [['T', 'K', 'St', '?'], ['T', 'C', 'B', '?']],
  toiletKey: ['Anzahl am Tag: T = Toilette, K = Katheter, St = Stuhlgang, ? = nicht angegeben', 'Count for the day: T = toilet, C = catheter, B = bowel movement, ? = not entered'],
  footer: ['Von den Eltern aufgezeichnet', 'Recorded by the parents'],
  page: ['Seite {0} von {1}', 'Page {0} of {1}'],
};

let language = localStorage.getItem('eddy-language') === '1' ? 1 : 0;

export const getLanguage = () => language;
export function setLanguage(index) {
  language = index;
  localStorage.setItem('eddy-language', index);
}

export const text = (key) => TEXT[key][language];
// text() with {0}, {1} ... replaced by the values
export const fill = (key, ...values) => text(key).replace(/\{(\d)\}/g, (_, i) => values[i]);
export const pick = (pair) => pair[language];

export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);

const locale = () => ['de-DE', 'en-GB'][language];
export const formatDate = (time, parts) => new Date(time).toLocaleDateString(locale(), parts);
export const formatNumber = (value, options) => value.toLocaleString(locale(), options);

const two = (n) => String(n).padStart(2, '0');
export const seconds = two;
export const formatDuration = (s) => `${Math.floor(s / 60)}:${two(s % 60)}`;
export function formatTime(time) {
  const d = new Date(time);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}
export function formatDay(time) {
  const day = new Date(time).setHours(0, 0, 0, 0);
  const daysAgo = Math.round((new Date().setHours(0, 0, 0, 0) - day) / 864e5);
  if (daysAgo === 0) return text('today');
  if (daysAgo === 1) return text('yesterday');
  return formatDate(day, { weekday: 'short', day: 'numeric', month: 'short' });
}
