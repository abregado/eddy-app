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
  clearAll: ['Alle Einträge löschen', 'Delete all entries'],
  allRemoved: ['Alle Einträge gelöscht', 'All entries deleted'],
};

let language = localStorage.getItem('eddy-language') === '1' ? 1 : 0;

export const getLanguage = () => language;
export function setLanguage(index) {
  language = index;
  localStorage.setItem('eddy-language', index);
}

export const text = (key) => TEXT[key][language];
export const pick = (pair) => pair[language];

export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);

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
  return new Date(day).toLocaleDateString(['de-DE', 'en-GB'][language], { weekday: 'short', day: 'numeric', month: 'short' });
}
