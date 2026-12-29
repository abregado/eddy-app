# Eddy auf einem Synology-NAS

[English version](manual.md)

Diese Anleitung führt vom leeren NAS bis zu Eddy auf euren Handys. Sie erklärt auch die Bedienung, Sicherung, Updates und was bei Problemen hilft. Plant für die Installation etwa eine Stunde ein.

1. [So funktioniert es](#1-so-funktioniert-es)
2. [Was ihr braucht](#2-was-ihr-braucht)
3. [Name und Zertifikat für das NAS](#3-name-und-zertifikat-für-das-nas)
4. [Router](#4-router)
5. [Eddy installieren](#5-eddy-installieren)
6. [Handys verbinden](#6-handys-verbinden)
7. [Eddy benutzen](#7-eddy-benutzen)
8. [Unterwegs](#8-unterwegs)
9. [Sicherung](#9-sicherung)
10. [Wiederherstellen](#10-wiederherstellen)
11. [Update](#11-update)
12. [Wenn etwas nicht klappt](#12-wenn-etwas-nicht-klappt)
13. [Sicherheit](#13-sicherheit)

Ersetzt `dein-name` überall in dieser Anleitung durch euren eigenen Namen. Je nach Version von NAS und Router können Menüs etwas anders heißen. Die Bilder vom NAS zeigen die englische Oberfläche, die Menüs liegen an denselben Stellen.

## 1. So funktioniert es

Eddy läuft auf eurem NAS. Jedes Handy speichert einen Eintrag zuerst bei sich und schickt ihn dann an das NAS. Von dort kommt er auf die anderen Handys. Ihr könnt deshalb auch ohne Verbindung eintragen, übertragen wird später.

Eddy ist nur aus eurem Heimnetz oder über euer VPN erreichbar. **Im Router werden keine Ports geöffnet.**

Der Name des NAS ist öffentlich, zeigt aber auf eine Adresse, die nur bei euch zu Hause funktioniert, zum Beispiel `192.168.178.20`. Ein richtiger Name ist nötig, weil iPhones eine App nur dann offline öffnen, wenn sie von einer Adresse mit gültigem Zertifikat stammt.

## 2. Was ihr braucht

- Ein Synology-NAS mit DSM 7.2 oder neuer, das im Paket-Zentrum den **Container Manager** anbietet. Getestet wurde Eddy auf einer DS720+.
- Einen Administrator-Zugang zum NAS.
- Ein kostenloses Synology-Konto. Der Name des NAS gehört zu diesem Konto, bewahrt die Zugangsdaten also gut auf.
- Zugang zu den Einstellungen eures Routers.
- Einen Computer im Heimnetz für die Installation.
- Für unterwegs ein VPN ins Heimnetz, zum Beispiel WireGuard auf einer FRITZ!Box.

## 3. Name und Zertifikat für das NAS

### Dem NAS eine feste Adresse geben

Stellt im Router ein, dass das NAS immer dieselbe IP-Adresse bekommt. Bei einer FRITZ!Box: **Heimnetz > Netzwerk** öffnen, das NAS bearbeiten und einschalten, dass ihm immer die gleiche IPv4-Adresse zugewiesen wird. Schreibt euch die Adresse auf.

### Einen Namen aussuchen

Den Namen darf es weltweit nur einmal geben. Gut geeignet sind zwei Wörter, die nichts miteinander zu tun haben, und eine Zahl. **Nehmt keinen Familiennamen und nicht den Namen eures Kindes**, denn Namen mit Zertifikat stehen in öffentlichen Listen.

### Den Namen anmelden

1. Öffnet auf dem NAS **Systemsteuerung > Externer Zugriff > DDNS** und klickt auf **Hinzufügen**.
2. Wählt **Synology** als Serviceanbieter und gebt euren Namen ein. Meldet euch bei eurem Synology-Konto an, falls ihr danach gefragt werdet.
3. Ersetzt bei der externen IPv4-Adresse die vorgeschlagene Adresse durch die **lokale Adresse des NAS**, zum Beispiel `192.168.178.20`. Lasst IPv6 möglichst leer.
4. Wenn euch ein Zertifikat von Let's Encrypt angeboten wird, nehmt es an.
5. Speichert.

Die Meldung, dass der Hostname bereits verwendet wird, bedeutet: Jemand anderes hat diesen Namen schon. Sucht einen anderen aus.

So sieht der fertige Eintrag aus, mit eurer lokalen Adresse unter **External Address**:

<img src="images/de-ddns.png" width="800" alt="Fertiger DDNS-Eintrag mit Name und lokaler Adresse des NAS">

### Das Zertifikat prüfen

Öffnet **Systemsteuerung > Sicherheit > Zertifikat**. Euer Zertifikat steht dort mit dem Namen des NAS und dem Ablaufdatum:

<img src="images/de-certificate.png" width="800" alt="Liste der Zertifikate mit Name und Ablaufdatum">

Klappt es mit dem Pfeil rechts auf. Es muss für zwei Namen gelten:

- `dein-name.synology.me`
- `*.dein-name.synology.me`

Wenn der zweite fehlt:

1. Klickt auf **Hinzufügen** und wählt, dass das vorhandene Zertifikat für diesen Namen ersetzt werden soll.
2. Wählt ein Zertifikat von **Let's Encrypt** und legt es als Standardzertifikat fest.
3. Gebt als Domainnamen `dein-name.synology.me` ein, dazu eure E-Mail-Adresse.
4. Tragt bei **Betreff Alternativer Name** (Subject Alternative Name) `*.dein-name.synology.me` ein und schließt ab.

Das Zertifikat gilt nur für begrenzte Zeit, und das NAS sollte es von selbst erneuern. Tragt euch zwei Wochen vor dem angezeigten Ablaufdatum eine Erinnerung in den Kalender ein. Steht dann noch dasselbe Datum da, hilft der Abschnitt [Zertifikatswarnung](#zertifikatswarnung).

## 4. Router

Viele Router sperren öffentliche Namen, die auf eine Adresse im eigenen Haus zeigen. Das heißt **DNS-Rebind-Schutz**. Er ist sinnvoll, schaltet ihn also nicht ab. Tragt stattdessen diese zwei Namen als Ausnahmen ein:

```
dein-name.synology.me
eddyapp.dein-name.synology.me
```

| Router | Sperrt er? | Was ist zu tun? |
| --- | --- | --- |
| FRITZ!Box, auch von 1&1 oder Kabelanbietern | Ja | [Ausnahmen eintragen](#fritzbox) |
| Telekom Speedport Smart 4, Smart 4 Plus, Pro Plus | Nur, wenn der Schutz eingeschaltet ist | [Einstellung prüfen](#telekom-speedport) |
| Vodafone Station | Wir haben keine dokumentierte Einstellung gefunden | [Testen](#den-namen-testen), bei Bedarf den [Umweg](#wenn-der-router-keine-ausnahmen-kennt) nehmen |
| o2 HomeBox | Wir haben keine dokumentierte Einstellung gefunden | [Testen](#den-namen-testen), bei Bedarf den [Umweg](#wenn-der-router-keine-ausnahmen-kennt) nehmen |
| Andere | Verschieden | In den Einstellungen nach „DNS-Rebind“ suchen oder [testen](#den-namen-testen) |

### FRITZ!Box

1. Öffnet `http://fritz.box` und geht zu **Heimnetz > Netzwerk > Netzwerkeinstellungen**.
2. Öffnet weiter unten **Erweiterte Netzwerkeinstellungen** und dort den Reiter **DNS-Filter**.
3. Klickt unter **DNS-Rebind-Schutz** auf **Ausnahme hinzufügen** und gebt den ersten Namen ein. Wiederholt das für den zweiten.
4. Klickt auf **Übernehmen**.
5. Wenn der Name danach noch nicht funktioniert, startet die FRITZ!Box unter **System > Sicherung > Neustart** neu.

So sieht es mit FRITZ!OS 8.51 aus. Die Filterlisten darüber braucht ihr für Eddy nicht:

<img src="images/de-fritzbox.png" width="800" alt="DNS-Rebind-Schutz der FRITZ!Box mit beiden Namen">

In älteren Versionen heißt der Bereich **Weitere Einstellungen**. Dort gibt es keinen Reiter, sondern ein Textfeld, in das ihr jeden Namen in eine eigene Zeile schreibt.

### Telekom Speedport

1. Öffnet `http://speedport.ip` und geht zu **Netzwerk > DNS-Rebind-Schutz**.
2. Ist der Schutz ausgeschaltet, müsst ihr nichts ändern.
3. Ist er eingeschaltet, tragt `dein-name.synology.me` als Ausnahme ein. Den zweiten Namen ergänzt ihr mit **Weiteren Domänennamen eintragen**.
4. Klickt auf **Speichern**.

Wenn der Speedport einen Namen sperrt, steht in seinen Systemmeldungen der Code `DRP003`.

### Den Namen testen

Öffnet unter Windows die Eingabeaufforderung oder auf dem Mac das Terminal und gebt beide Zeilen ein:

```
nslookup dein-name.synology.me
nslookup dein-name.synology.me 8.8.8.8
```

Die erste Zeile fragt euren Router, die zweite einen öffentlichen Server.

| Ergebnis | Bedeutung |
| --- | --- |
| Beide zeigen die lokale Adresse des NAS | Der Name funktioniert. |
| Nur die zweite zeigt sie | Der Router sperrt den Namen. Prüft die Ausnahme. |
| Die zweite zeigt eine andere Adresse | Unter **Externer Zugriff > DDNS** ist die falsche Adresse eingetragen. |

Öffnet jetzt `https://dein-name.synology.me:5001`. Die Anmeldeseite des NAS sollte **ohne Zertifikatswarnung** erscheinen. Falls ihr den HTTPS-Port des NAS geändert habt, nehmt euren statt 5001.

### Wenn der Router keine Ausnahmen kennt

Lasst das iPhone direkt einen öffentlichen Namensserver fragen. Auf jedem iPhone:

1. Öffnet **Einstellungen > WLAN** und tippt auf das **i** neben eurem Heimnetz.
2. Tippt auf **DNS konfigurieren** und wählt **Manuell**.
3. Entfernt die Server, die dort stehen, und fügt `8.8.8.8` und `8.8.4.4` hinzu.
4. Tippt auf **Sichern**.

Das gilt nur für dieses WLAN. Namen, die nur euer Router kennt, funktionieren dort auf dem iPhone nicht mehr. Öffnet den Router dann über seine IP-Adresse. Der Namensserver gehört Google, und Google sieht damit die Namen der Seiten, die ihr aufruft. Ihr könnt auch einen anderen öffentlichen Server nehmen, wenn er den Test mit `nslookup` besteht.

Die andere Möglichkeit ist ein eigener Router, der Ausnahmen erlaubt.

## 5. Eddy installieren

### Die Ordner vorbereiten

1. Öffnet das **Paket-Zentrum** und installiert den **Container Manager**. Er legt normalerweise einen gemeinsamen Ordner namens `docker` an.
2. Öffnet in der **File Station** den Ordner `docker` und legt darin zwei Ordner an:
   - `eddy` für die Daten
   - `eddy-project` für die Einstellungen
3. Klickt mit der rechten Maustaste auf `eddy`, wählt **Eigenschaften** und seht euch den Ort an. Normalerweise ist es `/volume1/docker/eddy`. Schreibt ihn auf, falls er bei euch anders ist.

### Den Container starten

1. Öffnet **Container Manager > Projekt** und klickt auf **Erstellen**.
2. Gebt `eddy` als Projektnamen ein. Klickt neben dem Pfad auf **Pfad festlegen** (englisch **Set Path**) und wählt den Ordner `docker/eddy-project`.
3. Wählt als Quelle **docker-compose.yml erstellen** und fügt diesen Text ein:

   ```yaml
   services:
     eddy:
       image: ghcr.io/abregado/eddy-app:1.0.0
       container_name: eddy
       restart: unless-stopped
       ports:
         - "127.0.0.1:8480:8080"
       volumes:
         - /volume1/docker/eddy:/data
       environment:
         TZ: Europe/Berlin
       read_only: true
       security_opt:
         - no-new-privileges:true
       cap_drop: [ALL]
       cap_add: [CHOWN, DAC_OVERRIDE, SETUID, SETGID]
       mem_limit: 256m
   ```

   <img src="images/nas-create-project.png" width="600" alt="Projekt erstellen mit Name, Pfad und eingefügtem Text">

4. Prüft zwei Zeilen:
   - `image`: Ersetzt `1.0.0` durch die neueste Version von der [Download-Seite](https://github.com/abregado/eddy-app/releases/latest).
   - `volumes`: Liegt euer Ordner woanders, ändert den Teil vor `:/data`.
5. Klickt auf **Weiter**. Überspringt die Einstellungen zum Webportal, schließt ab und startet das Projekt.

Das Projekt sollte jetzt als laufend angezeigt werden. In der File Station erscheint in `docker/eddy` die Datei `setup-code.txt`. Sie verschwindet, sobald das erste Handy verbunden ist. Danach sieht der Ordner so aus:

<img src="images/nas-data-folder.png" width="800" alt="Der Ordner docker/eddy in der File Station">

### Eddy eine Adresse geben

1. Öffnet **Systemsteuerung > Anmeldeportal > Erweitert > Reverse Proxy** und klickt auf **Erstellen**.
2. Gebt `Eddy` als Namen ein und dazu diese Werte:

   | | Quelle | Ziel |
   | --- | --- | --- |
   | Protokoll | **HTTPS** | HTTP |
   | Hostname | `eddyapp.dein-name.synology.me` | `localhost` |
   | Port | `443` | `8480` |

3. Speichert. Der Eintrag erscheint in der Liste:

   <img src="images/de-reverse-proxy.png" width="800" alt="Fertiger Eintrag im Reverse Proxy">

4. Öffnet **Systemsteuerung > Sicherheit > Zertifikat > Einstellungen** und prüft, ob `eddyapp.dein-name.synology.me` das Zertifikat aus Kapitel 3 benutzt.
5. Öffnet auf eurem Computer `https://eddyapp.dein-name.synology.me`, ohne Portnummer. Eddy sollte ohne Warnung erscheinen.

Seht ihr stattdessen die Anmeldeseite des NAS, hilft der Abschnitt [Die Anmeldeseite des NAS erscheint](#die-anmeldeseite-des-nas-erscheint).

## 6. Handys verbinden

### Die App auf dem iPhone installieren

Erst installieren, dann eintragen. Einträge aus Safari erscheinen nicht in der installierten App.

1. Verbindet das iPhone mit eurem WLAN zu Hause und öffnet `https://eddyapp.dein-name.synology.me` **in Safari**.
2. Tippt auf die drei Punkte neben der Adresszeile und dann auf **Teilen**. Auf älteren iPhones ist die Taste zum Teilen direkt zu sehen: ein Quadrat mit Pfeil.
3. Wählt **Zum Home-Bildschirm**. Eventuell müsst ihr dafür nach unten scrollen.
4. Lasst **Als Web-App öffnen** eingeschaltet und tippt auf **Hinzufügen**.
5. Schließt Safari. Öffnet Eddy ab jetzt immer über das Symbol auf dem Home-Bildschirm.

Falls ihr die frühere Testversion von Eddy benutzt habt, löscht sie vom Home-Bildschirm, damit ihr die beiden nicht verwechselt. Ihre Einträge werden nicht auf das NAS übernommen.

Auf Android öffnet ihr die Adresse in Chrome und wählt im Menü **Zum Startbildschirm hinzufügen** oder **App installieren**.

### Das erste Handy verbinden

1. Öffnet Eddy und tippt unter **Mit dem Server verbinden** auf **Verbinden**.
2. Gebt einen Namen für das Handy ein.
3. Öffnet auf dem NAS die Datei `docker/eddy/setup-code.txt` und gebt den Code ein, der darin steht.
4. Tippt auf **Verbinden**. Der Code gilt nur einmal, und die Datei verschwindet.

<img src="images/de-1-not-connected.png" width="260" alt="Startseite, die Taste Verbinden ist markiert"> <img src="images/de-2-setup-code.png" width="260" alt="Verbinden mit Name und Einrichtungscode">

### Jedes weitere Handy verbinden

Hier ist kein Code nötig. Ein Handy, das schon verbunden ist, erlaubt das neue.

1. **Auf dem neuen Handy:** Eddy installieren, auf **Verbinden** tippen, einen Namen eingeben und noch einmal auf **Verbinden** tippen. Es erscheint eine Nummer.
2. **Auf einem verbundenen Handy:** Eddy meldet „Ein neues Gerät möchte Zugriff“. Tippt auf **Ansehen**.
3. Vergleicht die Nummern. Stimmen sie überein, tippt auf **Erlauben**. Kennt ihr das Gerät nicht, tippt auf **Ablehnen**.

<img src="images/de-3-number.png" width="260" alt="Das neue Handy zeigt eine Nummer"> <img src="images/de-4-wants-access.png" width="260" alt="Ein verbundenes Handy meldet das neue Gerät"> <img src="images/de-5-allow.png" width="260" alt="Das neue Gerät erlauben">

Einen Computer verbindet ihr genauso, in seinem Browser.

### Was die Anzeige ganz oben bedeutet

| Neben „Eddy“ | Bedeutung |
| --- | --- |
| Alles übertragen | Alle Einträge sind auf dem NAS. |
| Wird übertragen … | Einträge werden gerade gesendet. |
| Noch nicht übertragen: 3 | Drei Einträge sind nur auf diesem Handy. Sie werden gesendet, sobald das NAS erreichbar und Eddy geöffnet ist. |
| Server nicht erreichbar | Es gibt keine Verbindung zum NAS. Ihr könnt weiter eintragen. |
| Wartet auf Freigabe | Ein anderes Handy muss dieses noch erlauben. |
| Dieses Gerät hat keinen Zugriff mehr | Es wurde gesperrt, oder eine Sicherung wurde wiederhergestellt. Dann müsst ihr es [neu verbinden](#die-handys-neu-verbinden). |

Um neue Einträge sofort zu holen, zieht ihr die Startseite nach unten, bis „Aktualisieren“ erscheint.

**Löscht Eddy nicht von einem Handy, solange dort „Noch nicht übertragen“ steht.** Diese Einträge wären verloren.

### Die Einstellungen von Eddy

Tippt oben rechts auf der Startseite auf das Zahnrad. Es öffnet die **Einstellungen**. Dort findet ihr die Statistik, den PDF-Bericht, die Sprache, die Geräte, die Sicherung, die Version, die Adresse des Servers sowie den Import und Export von Tabellen.

<img src="images/de-17-config.png" width="260" alt="Die Einstellungen mit Statistik, Bericht, Sprache und Geräten">

## 7. Eddy benutzen

### Etwas eintragen

1. Tippt unten auf der Startseite auf **Anfall**, **Toilette** oder **Notiz**. Eine Notiz besteht nur aus Uhrzeit und Text.
2. Dreht den Zeiger der Uhr auf den richtigen Zeitpunkt zurück, oder tippt auf die Uhrzeit und gebt sie ein.
3. Geht mit **Weiter** durch die Fragen. **Überspringen** lässt eine Frage offen.
4. Tippt am Ende auf **Speichern**.

Um eine Notiz zu diktieren, tippt ihr in das Textfeld und dann auf das Mikrofon der Tastatur.

### Die Uhrzeit aus einem Bild übernehmen

Habt ihr in dem Moment ein Foto oder einen Screenshot gemacht, kann Eddy die Uhrzeit daraus lesen:

1. Tippt auf der Seite mit der Uhr auf die Taste mit dem Bild neben der Uhrzeit und wählt das Bild aus.
2. Prüft Datum und Uhrzeit, die Eddy anzeigt, und tippt auf **Weiter**.

Eddy speichert und verschickt das Bild nicht. Manche Bilder enthalten die Uhrzeit nicht mehr, zum Beispiel wenn sie über einen Messenger kamen. Eddy sagt das dann und verstellt die Uhr nicht.

<img src="images/de-11-home.png" width="260" alt="Startseite mit Einträgen und den drei Tasten unten"> <img src="images/de-12-clock.png" width="260" alt="Seite mit der Uhr, die Taste mit dem Bild ist markiert">

### Einen Eintrag ändern oder löschen

Zum Ändern tippt ihr in der Liste auf den Eintrag, geht durch die Fragen und speichert. Zum Löschen tippt ihr auf den Eintrag und dann oben rechts auf **Löschen**.

Direkt nach dem Löschen könnt ihr auf **Rückgängig** tippen. Eine Stunde lang könnt ihr den Eintrag auch so zurückholen:

1. Tippt auf der Startseite auf **Kürzlich gelöscht**. Die Taste ist nur da, wenn in der letzten Stunde etwas gelöscht wurde.
2. Tippt neben dem Eintrag auf **Zurückholen**.

Das geht auf jedem verbundenen Gerät, nicht nur auf dem, das den Eintrag gelöscht hat. Nach einer Stunde müsst ihr ihn neu eingeben.

<img src="images/de-13-deleted.png" width="260" alt="Die Liste Kürzlich gelöscht mit der Taste Zurückholen">

### Einträge finden

Tippt auf die Lupe neben **Letzte Einträge**. Ihr könnt in den Notizen suchen und nur eine Art von Einträgen oder nur einen Zeitraum anzeigen, von heute bis zu den letzten 12 Monaten. Ein weiterer Tipp auf die Lupe zeigt wieder alles.

Wo in der Liste ein früheres Jahr beginnt, steht das Jahr als Überschrift.

### Statistik

**Einstellungen > Statistik** zeigt die Anfälle pro Monat, ihre mittlere Dauer und die Tageszeit. Wählt die letzten 3, 6 oder 12 Monate, oder tippt auf **Eigener** und gebt zwei Daten ein. Tippt auf einen Balken für Einzelheiten. Passt ein langer Zeitraum nicht auf den Bildschirm, schiebt ihr die Diagramme seitlich.

Die mittlere Anzahl pro Monat zählt nur volle Monate. Die mittlere Dauer zählt alle Anfälle im Zeitraum.

<img src="images/de-14-search.png" width="260" alt="Suche in den Notizen"> <img src="images/de-15-statistics.png" width="260" alt="Statistik mit einem Balkendiagramm der Anfälle pro Monat">

### PDF-Bericht

1. Tippt auf **Einstellungen > Bericht (PDF)**.
2. Wählt den Zeitraum, Liste oder Kalender, die Arten von Einträgen und die Statistik. Der Zeitraum ist derselbe wie unter **Statistik**: Ändert ihr ihn an einer Stelle, gilt das für beide.
3. Tippt auf **Speichern** oder **Teilen**. In der installierten App auf dem iPhone öffnen beide das Teilen-Menü. Zum Speichern wählt ihr dort **In Dateien sichern**.

Name, Geburtsdatum und andere persönliche Angaben bleiben leer, damit ihr sie von Hand ausfüllen könnt.

### Eine Tabelle importieren und exportieren

Eddy kann Anfälle und Notizen aus einer Tabelle übernehmen, zum Beispiel aus Numbers. Die Tabelle braucht eine Kopfzeile mit diesen Spalten: `Datum`, `Uhrzeit`, `Dauer`, `Anfallsart` und `Symptome/Besonderheiten/Bemerkungen`. Eine Zeile, in der nur Datum, Uhrzeit und Bemerkungen stehen, wird zu einer Notiz. Eine Zeile mit der Anfallsart `Aura` wird zu einem Anfall mit „Aura“ in der Notiz, ohne Angabe von groß oder klein. Fehlt die Dauer, bleibt sie offen.

1. Exportiert die Tabelle in Numbers als **CSV**. Auf dem Mac geht das im Menü **Ablage**.
2. Öffnet in Eddy die **Einstellungen** und tippt unter **Daten** auf **Import und Export**.
3. Tippt auf **CSV-Datei auswählen**. Eddy zeigt eine Vorschau. Es ist noch nichts gespeichert.
4. Prüft Daten und Einträge in der Vorschau und tippt unten auf **übernehmen**.

<img src="images/de-16-import.png" width="260" alt="Vorschau eines Imports mit einer Zeile ohne Uhrzeit">

- **Dieselbe Datei noch einmal zu importieren** legt nichts doppelt an. Ihr könnt die Tabelle also weiter benutzen und später wieder importieren.
- **Zeilen ohne Uhrzeit** werden nur übernommen, wenn ihr **Ohne Uhrzeit** ankreuzt. Sie erscheinen dann um 0:00 Uhr.
- **Nicht lesbare Zeilen** listet Eddy mit ihrer Nummer auf. Korrigiert sie in der Tabelle und wählt die Datei noch einmal aus.
- **Um einen Import rückgängig zu machen**, öffnet ihr **Einstellungen > Import und Export** und tippt auf **Diese Einträge löschen**. Eine Wiederherstellung kann das nicht.

Unter **Als Tabelle speichern** könnt ihr alle Anfälle und Notizen mit denselben Spalten exportieren. Toiletteneinträge sind nicht dabei, deshalb ersetzt das keine [Sicherung](#9-sicherung).

## 8. Unterwegs

Auch ohne VPN funktioniert Eddy unterwegs, überträgt die Einträge aber erst, wenn ihr wieder zu Hause seid. Mit VPN kommen sie von überall auf die anderen Handys.

1. Richtet WireGuard auf dem iPhone ein. Bei einer FRITZ!Box findet ihr es unter **Internet > Freigaben > VPN (WireGuard)**.
2. Schaltet das **WLAN am iPhone aus**, damit es mobile Daten benutzt.
3. Schaltet das VPN ein und öffnet Eddy. Macht einen Eintrag. Danach sollte „Alles übertragen“ dastehen.

Macht diesen Test, bevor ihr euch darauf verlasst.

**Wenn es nur in einem bestimmten WLAN nicht klappt**, benutzen wahrscheinlich beide Netze dieselben Adressen. Fast jede FRITZ!Box verwendet `192.168.178.x`. Ist das bei euch zu Hause auch so, sucht ein Handy im WLAN der Großeltern das NAS vielleicht dort. Eure Einträge bleiben auf dem Handy und werden später übertragen. Dauerhaft hilft ein anderer Adressbereich für euer Heimnetz, zum Beispiel `192.168.47.x`. Danach müssen auch die feste Adresse des NAS, die Adresse unter **Externer Zugriff > DDNS** und die WireGuard-Profile geändert werden. Am einfachsten macht ihr das, bevor ihr Eddy installiert.

## 9. Sicherung

### Was Eddy von selbst macht

Eddy speichert eine vollständige Kopie seiner Daten in `docker/eddy/backups`:

| Im Namen steht | Wann | Wie viele bleiben |
| --- | --- | --- |
| `nightly` | Jeden Tag nach 3 Uhr. War das NAS aus, sobald es wieder läuft. | Die letzten 14 und 12 Monate lang die letzte jedes Monats |
| `manual` | Wenn ihr auf **Jetzt sichern** tippt | Die letzten 10 |
| `before-update` | Vor einem Update | Die letzten 10 |
| `before-restore` | Vor einer Wiederherstellung | Die letzten 10 |

Ein Dateiname sieht so aus: `eddy-2027-01-15-0300-nightly-v1.0.0.db`. Er enthält Datum, Uhrzeit, Anlass und die Version von Eddy.

Wenn eine Sicherung nicht klappt, meldet Eddy das auf der Startseite der Handys.

### Jetzt sichern

1. Öffnet in Eddy die **Einstellungen**.
2. Tippt unter **Sicherung** auf **Jetzt sichern**. Unter der Taste erscheint „Gesichert“.

<img src="images/de-7-backup.png" width="260" alt="Die Taste Jetzt sichern mit der Meldung Gesichert">

### Eine Kopie außerhalb des NAS aufbewahren

**Die Sicherungen liegen auf demselben NAS wie die Daten.** Geht das NAS kaputt, wird es gestohlen oder verbrennt es, ist beides weg. Eure Handys haben ihre Einträge dann noch, aber verlasst euch nicht allein darauf.

So macht ihr eine Kopie mit **Hyper Backup**:

1. Installiert **Hyper Backup** aus dem Paket-Zentrum und erstellt eine neue Sicherungsaufgabe für Ordner.
2. Wählt ein Ziel außerhalb des NAS, zum Beispiel eine USB-Festplatte oder einen Cloud-Speicher.
3. Wählt nur den Ordner `docker/eddy/backups` aus. Nehmt nicht `eddy.db`, denn die Kopie einer Datei, die gerade benutzt wird, kann beschädigt sein.
4. Schaltet die **clientseitige Verschlüsselung** ein. Bewahrt Passwort und Schlüssel nicht auf dem NAS auf. Ohne sie kann niemand die Sicherung öffnen.
5. Lasst die Aufgabe einmal am Tag laufen, zum Beispiel um 5 Uhr.

Ohne Hyper Backup kopiert ihr einmal im Monat die neueste Datei aus `docker/eddy/backups` auf einen USB-Stick. Diese Kopie ist nicht verschlüsselt, schließt sie also weg.

## 10. Wiederherstellen

### Bevor ihr anfangt

**Wann ihr das braucht:** Die Datenbank fehlt oder ist beschädigt, oder ihr habt ein neues NAS.

**Was dabei nicht geht:** Einen gelöschten Eintrag zurückholen, eine Änderung oder einen Import rückgängig machen. Nach dem Wiederherstellen schickt jedes Handy alles, was es hat, an das NAS. So kommen Einträge zurück, die nach der Sicherung gemacht wurden, aber eben auch Löschungen, Änderungen und Importe. In der ersten Stunde holt ihr einen gelöschten Eintrag mit [Kürzlich gelöscht](#einen-eintrag-ändern-oder-löschen) zurück, später gebt ihr ihn neu ein. Bei einem Import tippt ihr auf [Diese Einträge löschen](#eine-tabelle-importieren-und-exportieren).

**Danach müsst ihr jedes Handy neu verbinden.** Das dauert nur ein paar Minuten. Ihr könnt die ganze Zeit weiter eintragen, und alle Einträge auf den Handys bleiben erhalten. Löscht Eddy aber von keinem Handy.

### Schritt für Schritt

1. Wählt in **Container Manager > Projekt** das Projekt `eddy` und stoppt es.
2. Öffnet in der File Station `docker/eddy/backups` und sucht die neueste Datei. Nehmt nur dann eine ältere, wenn die neueste nicht funktioniert.
3. **Kopiert** die Datei nach `docker/eddy/restore`. Verschiebt sie nicht, sonst fehlt die Sicherung in ihrem Ordner. In `restore` darf nur eine Datei liegen, die auf `.db` endet.
4. Startet das Projekt `eddy` wieder.
5. Seht in `docker/eddy/restore` nach. Endet der Name der Datei jetzt auf **`.restored`**, hat es geklappt. Diese Datei könnt ihr löschen.

   <img src="images/nas-restored.png" width="800" alt="Der Ordner restore mit einer Datei, die auf .restored endet">

6. Verbindet die Handys neu, wie im nächsten Abschnitt beschrieben.

War die alte Datenbank noch da, hat Eddy sie vorher in `backups` gesichert, mit `before-restore` im Namen.

### Die Handys neu verbinden

Nach dem Wiederherstellen hat kein Gerät mehr Zugriff. Die Sicherung könnte nämlich älter sein als eine Sperre, und ein verlorenes Handy käme sonst wieder herein. Auf den Handys steht „Dieses Gerät hat keinen Zugriff mehr“. Das ist hier normal.

**Das erste Handy:**

1. Öffnet Eddy. Tippt neben der Meldung „Dieses Gerät hat keinen Zugriff mehr“ auf **Ansehen**.
2. Öffnet auf dem NAS die Datei `docker/eddy/setup-code.txt` und gebt den Code ein.
3. Tippt auf **Verbinden**.

<img src="images/de-9-no-access.png" width="260" alt="Startseite mit der Meldung Dieses Gerät hat keinen Zugriff mehr"> <img src="images/de-10-reconnect.png" width="260" alt="Neu verbinden mit dem Einrichtungscode">

**Jedes weitere Handy:**

1. Tippt auch hier auf **Ansehen** und dann auf **Verbinden**, ohne Code. Es erscheint eine Nummer.
2. Tippt auf dem ersten Handy auf **Ansehen**, vergleicht die Nummern und tippt auf **Erlauben**.

Wartet zum Schluss auf jedem Handy, bis „Alles übertragen“ dasteht. Dann sind auch die Einträge wieder auf dem NAS, die nach der Sicherung gemacht wurden.

**Gesperrte Geräte** bleiben normalerweise gesperrt. Fehlte die alte Datenbank oder war sie beschädigt, kann eine Sperre verloren gehen, die neuer ist als die Sicherung. Das Gerät kommt trotzdem nicht von selbst herein, kann aber wie ein neues um Zugriff bitten. Tippt dann auf **Ablehnen**.

### Umzug auf ein neues NAS

1. Geht auf dem neuen NAS die Kapitel 3 bis 5 durch, verbindet aber noch keine Handys. Nehmt dasselbe Synology-Konto und denselben Namen, damit die Handys es finden. Entfernt den Namen vorher vom alten NAS.
2. Stoppt das Projekt `eddy` auf dem neuen NAS.
3. Kopiert die neueste Sicherung auf dem neuen NAS nach `docker/eddy/restore`.
4. Startet das Projekt und macht oben mit Schritt 5 weiter.

Müsst ihr einen neuen Namen nehmen, ändert auf jedem Handy zuerst die Adresse in Eddy unter **Einstellungen > Adresse des Servers** und verbindet es dann neu. Installiert die App später von der neuen Adresse neu: Wartet, bis „Alles übertragen“ dasteht, und löscht dann die alte.

### Einmal ausprobieren

Macht eine Wiederherstellung einmal, solange alles in Ordnung ist, am besten bevor ihr echte Einträge macht. Dann wisst ihr im Ernstfall, wie es geht.

## 11. Update

Eddy aktualisiert sich nie von selbst. Ihr entscheidet, wann. Tippt in Eddy ab und zu unter **Einstellungen > Version** auf **Nach Updates suchen**. Updates beheben auch Sicherheitslücken.

1. Tippt auf **Was ist neu?** und lest, was sich ändert.
2. Tippt auf **Jetzt sichern**. Eddy macht beim Update zusätzlich eine eigene Sicherung.
3. Öffnet in **Container Manager > Projekt** das Projekt `eddy` und stoppt es.
4. Öffnet den Reiter **YAML-Konfigurationen** (englisch **YAML Configurations**) und ändert **nur die Versionsnummer** am Ende dieser Zeile:

   ```yaml
   image: ghcr.io/abregado/eddy-app:1.0.0
   ```

   <img src="images/nas-yaml.png" width="800" alt="Der Reiter YAML Configurations im Container Manager">

   Die Nummer im Bild ist nur ein Beispiel.

5. Speichert, lasst das Projekt neu erstellen und startet es. Werdet ihr nicht danach gefragt, wählt oben rechts **Aktion > Erstellen**.
6. Öffnet Eddy auf jedem Handy. Nach kurzer Zeit erscheint „Neue Version verfügbar“. Tippt auf **Laden**.
7. Prüft die neue Nummer in Eddy unter **Einstellungen > Version** und ob eure Einträge da sind.

<img src="images/de-6-update.png" width="260" alt="Hinweis auf eine neue Version mit der Taste Laden">

Eure Daten liegen in `docker/eddy`, außerhalb des Containers. Weder **Erstellen** noch **Bereinigen** löscht sie. **Löscht niemals den Ordner `docker/eddy`.**

### Wenn ein Update nicht klappt

Eure Daten sind noch da: Eddy ändert nur eine Kopie und prüft sie, bevor es umschaltet.

1. Öffnet die Adresse von Eddy in einem privaten Browserfenster. Dort steht, was nicht stimmt.
2. Stoppt das Projekt, tragt die alte Versionsnummer wieder ein und startet es neu.
3. Meldet Eddy dann, dass die Daten von einer neueren Version stammen, stellt die neueste Sicherung mit `before-update` im Namen wieder her, wie in Kapitel 10 beschrieben.

## 12. Wenn etwas nicht klappt

Eure Handys behalten alle Einträge, solange das NAS nicht erreichbar ist. Ihr könnt in Ruhe nach der Ursache suchen.

### Die Adresse öffnet sich nicht

1. Ist das Handy im WLAN zu Hause, oder ist das VPN eingeschaltet?
2. Läuft das Projekt `eddy` im Container Manager?
3. Klappt der [Test des Namens](#den-namen-testen) auch mit `eddyapp.dein-name.synology.me`? Wenn nicht, fehlt dieser längere Name wahrscheinlich bei den Ausnahmen im Router.
4. Klappt es nur auf einem iPhone in eurem WLAN nicht? Öffnet dort **Einstellungen > WLAN**, tippt auf das **i** neben eurem Netz und schaltet zum Testen **IP-Adressen-Tracking beschränken** aus. iCloud Privat-Relay kann bei Adressen zu Hause stören.
5. Erlaubt die Firewall des NAS (**Systemsteuerung > Sicherheit > Firewall**) Port 443 aus eurem Heimnetz?

### Die Anmeldeseite des NAS erscheint

1. **Probiert es zuerst in einem privaten Tab** und gebt die ganze Adresse mit `https://` ein. Browser merken sich einen früheren Besuch.
2. Vergleicht den Eintrag unter **Anmeldeportal > Erweitert > Reverse Proxy** mit der Tabelle in Kapitel 5. Die Quelle muss **HTTPS** mit Port **443** sein, und im Hostnamen dürfen weder `https://` noch ein Schrägstrich stehen.
3. Unter **Anmeldeportal > DSM** darf als eigene Domain nicht `eddyapp.dein-name.synology.me` eingetragen sein.

### Zertifikatswarnung

- Prüft unter **Systemsteuerung > Sicherheit > Zertifikat**, ob das Zertifikat noch gilt und `*.dein-name.synology.me` enthält.
- Weist es auf derselben Seite unter **Einstellungen** dem Eintrag `eddyapp.dein-name.synology.me` zu.
- Ist es abgelaufen, fordert es wie in Kapitel 3 neu an.

Übergeht die Warnung nicht. Mit einem ungültigen Zertifikat funktioniert Eddy nicht offline.

### Eddy zeigt eine Seite mit einer Erklärung

Wenn mit den Daten etwas nicht stimmt, hält Eddy an und erklärt den Grund, statt leer zu starten. In der installierten App steht dann nur „Server nicht erreichbar“. Öffnet die Adresse deshalb in einem **privaten Browserfenster**.

<img src="images/de-8-problem.png" width="260" alt="Seite mit der Erklärung, dass die Datenbank fehlt">

| Auf der Seite steht | Was ist zu tun? |
| --- | --- |
| Die Datenbank fehlt | Habt ihr `eddy.db` umbenannt oder verschoben, stoppt das Projekt, legt sie zurück und startet neu. Sonst die neueste Sicherung [wiederherstellen](#10-wiederherstellen). |
| Die Datenbank ist beschädigt | Die neueste Sicherung [wiederherstellen](#10-wiederherstellen). |
| Die Daten stammen von einer neueren Version | Die neuere Versionsnummer wieder eintragen oder die Sicherung `before-update` wiederherstellen. |
| Das Update hat nicht geklappt | Die vorige Versionsnummer wieder eintragen. |
| Die Datei konnte nicht wiederhergestellt werden | Genau eine Sicherung in `restore` legen oder den Ordner leeren. Danach das Projekt neu starten. |
| Ein anderer Container benutzt den Ordner | Den alten Eddy-Container stoppen, dann das Projekt neu starten. |
| Der Server kann nicht in den Datenordner schreiben | Die Berechtigungen von `docker/eddy` und den freien Speicherplatz des NAS prüfen. |

### Der Einrichtungscode wird nicht angenommen

- Öffnet `setup-code.txt` noch einmal. Nach jedem Neustart gilt ein neuer Code.
- Nach 10 falschen Versuchen müsst ihr 10 Minuten warten.
- Gibt es die Datei nicht, ist schon ein Gerät verbunden. Es kann andere Geräte ohne Code erlauben.

### Es gibt kein verbundenes Handy mehr

1. Legt in `docker/eddy` einen **Ordner** mit dem Namen `new-setup-code` an.
2. Startet das Projekt `eddy` neu.
3. Es erscheint eine neue Datei `setup-code.txt`. Öffnet auf dem Handy in Eddy die **Einstellungen**, tippt auf **Ich habe einen Einrichtungscode** und gebt den Code ein. Das geht auch mit einem gesperrten Handy.
4. Sperrt die verlorenen Handys in Eddy unter **Einstellungen > Geräte**.

### Um Hilfe bitten

Öffnet im Container Manager den Container `eddy` und seht euch das Protokoll an. Entfernt den Einrichtungscode daraus, bevor ihr es jemandem schickt. Verschickt niemals Dateien, die auf `.db` enden, denn sie enthalten alle Einträge.

## 13. Sicherheit

- **Öffnet für Eddy keine Ports** und richtet dafür keine Portfreigabe zum NAS ein. Benutzt von außen das VPN.
- **Jedes Gerät muss erlaubt werden.** Erlaubt nur ein Gerät, das ihr in der Hand habt und bei dem die Nummer stimmt. Der Name allein beweist nichts.
- **Wenn ein Handy verloren geht:** Öffnet auf einem anderen Handy in Eddy die **Einstellungen** und tippt neben seinem Namen auf **Sperren**. Das verlorene Handy bekommt keine neuen Einträge mehr, die vorhandenen bleiben aber darauf. Löscht es aus der Ferne mit **Wo ist?** von Apple und entfernt seinen VPN-Zugang im Router.
- **Sichert jedes Handy mit einem Code.** Eddy hat kein eigenes Passwort.
- **Schützt das NAS.** Wer einen Administrator-Zugang hat, kann alle Einträge lesen. Nehmt ein starkes Passwort und die Zwei-Faktor-Authentifizierung.
- **Wird das NAS gestohlen**, sind die Einträge lesbar, außer das Volume ist verschlüsselt. DSM bietet das beim Anlegen eines Volumes an.
- **Haltet alles aktuell:** Eddy, DSM, den Router und die Handys.
- **PDF-Berichte und Tabellen** enthalten Gesundheitsdaten. Überlegt euch, wohin ihr sie schickt oder speichert.
