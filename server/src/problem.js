// The page that people see when the server had to stop itself to protect the data.
const NEXT = {
  newer: [
    'Die Daten stammen von einer neueren Version von Eddy. Bitte die neuere Version wieder installieren, oder die Sicherung „before-update“ wiederherstellen.',
    'The data comes from a newer version of Eddy. Install the newer version again, or restore the "before-update" backup.',
  ],
  damaged: [
    'Die Datenbank ist beschädigt. Bitte die neueste Sicherung aus dem Ordner „backups“ in den Ordner „restore“ kopieren und den Container neu starten.',
    'The database is damaged. Copy the newest file from the "backups" folder into the "restore" folder and restart the container.',
  ],
  missing: [
    'Die Datenbank fehlt, aber es gibt Sicherungen. Bitte die neueste Sicherung aus dem Ordner „backups“ in den Ordner „restore“ kopieren und den Container neu starten.',
    'The database is missing, but there are backups. Copy the newest file from the "backups" folder into the "restore" folder and restart the container.',
  ],
  update: [
    'Das Update hat nicht geklappt. Die Daten sind unverändert. Bitte die vorige Version wieder installieren.',
    'The update did not work. The data is unchanged. Install the previous version again.',
  ],
  restore: [
    'Die Datei im Ordner „restore“ konnte nicht wiederhergestellt werden. Die Daten sind unverändert. Bitte genau eine Sicherung hineinlegen oder den Ordner leeren, dann den Container neu starten.',
    'The file in the "restore" folder could not be restored. The data is unchanged. Put exactly one backup there, or empty the folder, then restart the container.',
  ],
  busy: [
    'Ein anderer Eddy-Container benutzt denselben Ordner. Bitte den alten Container stoppen und diesen neu starten.',
    'Another Eddy container is using the same folder. Stop the old container and restart this one.',
  ],
  folder: [
    'Der Server kann nicht in den Datenordner schreiben. Bitte die Berechtigungen des Ordners prüfen und den Container neu starten.',
    'The server cannot write to the data folder. Check the permissions of the folder and restart the container.',
  ],
};

// Added where the way out is a restore.
const RECONNECT = [
  'Danach muss sich jedes Gerät neu verbinden. Das erste braucht den Einrichtungscode aus der Datei „setup-code.txt“.',
  'Every device then has to connect again. The first one needs the setup code from the file "setup-code.txt".',
];

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);

export function problemPage({ code, message }) {
  const [de, en] = NEXT[code] ?? ['Der Server konnte nicht starten.', 'The server could not start.'];
  const [thenDe, thenEn] = ['damaged', 'missing'].includes(code) ? RECONNECT.map((words) => ` ${words}`) : ['', ''];
  return `<!DOCTYPE html><html lang="de"><meta charset="utf-8"><title>Eddy</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:light dark}body{font:18px/1.5 system-ui,sans-serif;max-width:34em;margin:10vh auto;padding:0 20px}small{opacity:.7}</style>
<h1>Eddy</h1><p>${de}${thenDe}</p><p>Einträge auf den Handys bleiben erhalten und werden später übertragen.</p>
<hr><p lang="en">${en}${thenEn}</p><p lang="en">Entries on the phones are kept and sent later.</p>
<p><small>${escape(message)}</small></p></html>`;
}
