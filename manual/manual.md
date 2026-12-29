# Eddy on a Synology NAS

[Deutsche Fassung](anleitung.md)

This manual takes you from an empty NAS to Eddy on your phones, and covers daily use, backups, updates and what to do when something goes wrong. Plan about an hour for the installation.

1. [How it works](#1-how-it-works)
2. [What you need](#2-what-you-need)
3. [Name and certificate for the NAS](#3-name-and-certificate-for-the-nas)
4. [Router](#4-router)
5. [Install Eddy](#5-install-eddy)
6. [Connect the phones](#6-connect-the-phones)
7. [Use Eddy](#7-use-eddy)
8. [Away from home](#8-away-from-home)
9. [Backup](#9-backup)
10. [Restore](#10-restore)
11. [Update](#11-update)
12. [When something goes wrong](#12-when-something-goes-wrong)
13. [Security](#13-security)

Replace `your-name` with your own name everywhere in this manual. Menu names can differ slightly between versions of the NAS and router software. The pictures of the FRITZ!Box show its German menus.

## 1. How it works

Eddy runs on your NAS. Each phone saves an entry on the phone first, then sends it to the NAS. The NAS passes it on to the other phones. You can therefore log an entry without a connection, and it is sent later.

Eddy can only be reached from your home network or through your VPN. **You do not open any ports in the router.**

The name of the NAS is public, but it points to an address that only works inside your home, such as `192.168.178.20`. Eddy needs a real name because iPhones only run an app offline if it comes from an address with a valid certificate.

## 2. What you need

- A Synology NAS with DSM 7.2 or newer that offers **Container Manager** in the Package Center. Eddy was tested on a DS720+.
- An administrator login for the NAS.
- A free Synology Account. The name of the NAS belongs to it, so keep the login safe.
- Access to the settings of your router.
- A computer in your home network for the installation.
- For use away from home, a VPN into your home network, such as WireGuard on a FRITZ!Box.

## 3. Name and certificate for the NAS

### Give the NAS a fixed address

In your router, set the NAS to always get the same IP address. On a FRITZ!Box, open **Home Network > Network**, edit the NAS and turn on the option to always assign the same IPv4 address. Write the address down.

### Choose a name

The name must be unique in the world. Two unrelated words and a number work well. **Do not use a family name or your child's name**, because names with a certificate appear in public lists.

### Register the name

1. On the NAS, open **Control Panel > External Access > DDNS** and click **Add**.
2. Choose **Synology** as the service provider and enter your name. Sign in to your Synology Account if you are asked to.
3. For the external IPv4 address, replace the suggested address with the **local address of the NAS**, such as `192.168.178.20`. Leave IPv6 empty if you can.
4. If you are offered a certificate from Let's Encrypt, accept it.
5. Save.

"The hostname is already used" means that someone else has this name. Choose another one.

This is the finished entry, with your local address under **External Address**:

<img src="images/en-ddns.png" width="800" alt="Finished DDNS entry with the name and local address of the NAS">

### Check the certificate

Open **Control Panel > Security > Certificate**. Your certificate is listed with the name of the NAS and its expiry date:

<img src="images/en-certificate.png" width="800" alt="List of certificates with name and expiry date">

Expand it with the arrow on the right. It must cover two names:

- `your-name.synology.me`
- `*.your-name.synology.me`

If the second one is missing:

1. Click **Add** and choose to replace the existing certificate for this name.
2. Choose **Get a certificate from Let's Encrypt** and set it as the default certificate.
3. Enter `your-name.synology.me` as the domain name and your email address.
4. Enter `*.your-name.synology.me` under **Subject Alternative Name**, then finish.

The certificate is valid for a limited time, and the NAS should renew it by itself. Put a reminder in your calendar for two weeks before the date shown here. If the date has not moved by then, see [Certificate warning](#certificate-warning).

## 4. Router

Many routers block public names that point to an address inside the home. This is called **DNS rebind protection**. It is useful, so do not turn it off. Add an exception for these two names instead:

```
your-name.synology.me
eddyapp.your-name.synology.me
```

| Router | Does it block? | What to do |
| --- | --- | --- |
| FRITZ!Box, also from 1&1 or cable providers | Yes | [Add the exceptions](#fritzbox) |
| Telekom Speedport Smart 4, Smart 4 Plus, Pro Plus | Only if the protection is on | [Check the setting](#telekom-speedport) |
| Vodafone Station | We found no documented setting | [Test it](#test-the-name), then use the [workaround](#if-your-router-has-no-exception) if needed |
| o2 HomeBox | We found no documented setting | [Test it](#test-the-name), then use the [workaround](#if-your-router-has-no-exception) if needed |
| Others | Depends | Look for "DNS rebind" in the settings, or [test it](#test-the-name) |

### FRITZ!Box

1. Open `http://fritz.box` and go to **Home Network > Network > Network Settings**.
2. Further down the page, open **Advanced Network Settings** (Erweiterte Netzwerkeinstellungen), then the **DNS filter** tab (DNS-Filter).
3. Under **DNS Rebind Protection** (DNS-Rebind-Schutz), click the button to add an exception (Ausnahme hinzufügen) and enter the first name. Repeat this for the second one.
4. Click **Apply** (Übernehmen).
5. If the name still does not work, restart the FRITZ!Box under **System > Backup > Restart**.

This is how it looks in FRITZ!OS 8.51. Eddy does not need the filter lists above it:

<img src="images/en-fritzbox.png" width="800" alt="DNS rebind protection of the FRITZ!Box with both names">

In older versions, the section is called **Additional Settings**. It has no tab, but a text field where you enter each name on its own line.

### Telekom Speedport

1. Open `http://speedport.ip` and go to **Netzwerk > DNS-Rebind-Schutz** (Network > DNS rebind protection).
2. If the protection is off, you do not need to change anything.
3. If it is on, enter `your-name.synology.me` as an exception. Use **Weiteren Domänennamen eintragen** to add the second name.
4. Click **Speichern** (Save).

If the Speedport blocks a name, its system messages show the code `DRP003`.

### Test the name

Open the command prompt on Windows, or the Terminal on a Mac, and enter both lines:

```
nslookup your-name.synology.me
nslookup your-name.synology.me 8.8.8.8
```

The first line asks your router, the second one asks a public server.

| Result | Meaning |
| --- | --- |
| Both show the local address of the NAS | The name works. |
| Only the second shows it | The router blocks the name. Check the exception. |
| The second shows another address | The wrong address is entered under **External Access > DDNS**. |

Now open `https://your-name.synology.me:5001`. The sign-in page of the NAS should appear **without a certificate warning**. If you changed the HTTPS port of the NAS, use yours instead of 5001.

### If your router has no exception

Let the iPhone ask a public name server directly. On every iPhone:

1. Open **Settings > Wi-Fi** and tap the **i** beside your home network.
2. Tap **Configure DNS** and choose **Manual**.
3. Remove the servers listed there and add `8.8.8.8` and `8.8.4.4`.
4. Tap **Save**.

This only applies to this Wi-Fi network. Names that only your router knows no longer work on the iPhone there, so open the router by its IP address. The name server belongs to Google, which then sees the names of the sites you open. You can use another public server if it passes the `nslookup` test above.

The other way is to use a router of your own that allows exceptions.

## 5. Install Eddy

### Prepare the folders

1. Open the **Package Center** and install **Container Manager**. It normally creates a shared folder named `docker`.
2. In **File Station**, open `docker` and create two folders:
   - `eddy` for the data
   - `eddy-project` for the settings
3. Right-click `eddy`, choose **Properties** and look at the location. It is normally `/volume1/docker/eddy`. Write it down if yours is different.

### Start the container

1. Open **Container Manager > Project** and click **Create**.
2. Enter `eddy` as the project name. Click **Set Path** and choose the folder `docker/eddy-project`.
3. As the source, choose **Create docker-compose.yml** and paste this text:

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

   <img src="images/nas-create-project.png" width="600" alt="Creating the project with its name, path and pasted text">

4. Check two lines:
   - `image`: replace `1.0.0` with the newest version from the [release page](https://github.com/abregado/eddy-app/releases/latest).
   - `volumes`: if your folder is somewhere else, change the part before `:/data`.
5. Click **Next**. Skip the settings for the web portal, then finish and start the project.

The project should now show as running. In File Station, the file `setup-code.txt` appears in `docker/eddy`. It disappears once the first phone is connected. The folder then looks like this:

<img src="images/nas-data-folder.png" width="800" alt="The folder docker/eddy in File Station">

### Give Eddy its address

1. Open **Control Panel > Login Portal > Advanced > Reverse Proxy** and click **Create**.
2. Enter `Eddy` as the name, and these values:

   | | Source | Destination |
   | --- | --- | --- |
   | Protocol | **HTTPS** | HTTP |
   | Hostname | `eddyapp.your-name.synology.me` | `localhost` |
   | Port | `443` | `8480` |

3. Save. The entry appears in the list:

   <img src="images/en-reverse-proxy.png" width="800" alt="Finished reverse proxy entry">

4. Open **Control Panel > Security > Certificate > Settings** and check that `eddyapp.your-name.synology.me` uses the certificate from chapter 3.
5. On your computer, open `https://eddyapp.your-name.synology.me`, without a port number. Eddy should appear without a warning.

If you see the sign-in page of the NAS instead, go to [The NAS sign-in page appears](#the-nas-sign-in-page-appears).

## 6. Connect the phones

### Install the app on the iPhone

Install first, then log. Entries made in Safari do not appear in the installed app.

1. Connect the iPhone to your home Wi-Fi and open `https://eddyapp.your-name.synology.me` **in Safari**.
2. Tap the three dots beside the address bar, then **Share**. On older iPhones, the Share button is directly visible: a square with an arrow.
3. Choose **Add to Home Screen**. You may have to scroll down.
4. Leave **Open as Web App** on and tap **Add**.
5. Close Safari. From now on, always open Eddy with its icon on the Home Screen.

If you used the earlier test version of Eddy, delete it from the Home Screen so that you do not mix them up. Its entries are not moved to the NAS.

On Android, open the address in Chrome and choose **Add to Home screen** or **Install app** from the menu.

### Connect the first phone

1. Open Eddy. Under **Connect to the server**, tap **Connect**.
2. Enter a name for the phone.
3. On the NAS, open `docker/eddy/setup-code.txt` and enter the code from this file.
4. Tap **Connect**. The code can only be used once, and the file disappears.

<img src="images/en-1-not-connected.png" width="260" alt="Home screen with the Connect button marked"> <img src="images/en-2-setup-code.png" width="260" alt="Connecting with a name and the setup code">

### Connect every other phone

No code is needed here. A phone that is already connected allows the new one.

1. **On the new phone:** install Eddy, tap **Connect**, enter a name and tap **Connect** again. A number appears.
2. **On a connected phone:** Eddy says "A new device wants access". Tap **Show**.
3. Compare the numbers. If they match, tap **Allow**. If you do not know the device, tap **Refuse**.

<img src="images/en-3-number.png" width="260" alt="The new phone shows a number"> <img src="images/en-4-wants-access.png" width="260" alt="A connected phone reports the new device"> <img src="images/en-5-allow.png" width="260" alt="Allowing the new device">

A computer is connected in the same way, in its browser.

### What the status at the top means

| Beside "Eddy" | Meaning |
| --- | --- |
| Everything is synced | All entries are on the NAS. |
| Sending … | Entries are being sent right now. |
| Not sent yet: 3 | Three entries are only on this phone. They are sent when the NAS can be reached and Eddy is open. |
| Server out of reach | There is no connection to the NAS. You can keep logging. |
| Waiting to be allowed | Another phone still has to allow this one. |
| This device no longer has access | It was locked out, or a backup was restored. In that case, [connect it again](#connect-the-phones-again). |

To fetch new entries right away, pull the home screen down until it says "Refresh".

**Do not delete Eddy from a phone while it says "Not sent yet".** Those entries would be lost.

### The Config screen

Tap the gear at the top right of the home screen. This opens **Config**, with the statistics, the PDF report, the language, the devices, the backup, the version, the server address, and the import and export of spreadsheets.

<img src="images/en-17-config.png" width="260" alt="The Config screen with statistics, report, language and devices">

## 7. Use Eddy

### Make an entry

1. At the bottom of the home screen, tap **Seizure**, **Toilet** or **Note**. A note is just a time and a text.
2. Turn the hand of the clock back to when it happened, or tap the time and enter it.
3. Go through the questions with **Next**. **Skip** leaves a question open.
4. Tap **Save** at the end.

To dictate a note, tap the text field and then the microphone on the keyboard.

### Take the time from a picture

If you took a photo or a screenshot at the time, Eddy can read the time from it:

1. On the clock screen, tap the button with the picture beside the time and choose the picture.
2. Check the date and time that Eddy shows, then tap **Next**.

Eddy does not save or send the picture. Some pictures no longer contain the time, for example after being sent through a messenger. Eddy then tells you and leaves the clock as it was.

<img src="images/en-11-home.png" width="260" alt="Home screen with entries and the three buttons at the bottom"> <img src="images/en-12-clock.png" width="260" alt="Clock screen with the picture button marked">

### Correct or delete an entry

To correct an entry, tap it in the list, go through the questions and save. To delete it, tap it and then **Delete** at the top right.

Right after deleting, you can tap **Undo**. For one hour, you can also bring the entry back like this:

1. On the home screen, tap **Recently deleted**. The button is only there if something was deleted in the last hour.
2. Tap **Bring back** beside the entry.

This works on every connected device, not only on the one that deleted the entry. After an hour, you have to enter it again.

<img src="images/en-13-deleted.png" width="260" alt="The list of recently deleted entries with the Bring back button">

### Find entries

Tap the magnifying glass beside **Recent entries**. You can search the notes, and show only one kind of entry or only one period, from today up to the last 12 months. Tap the magnifying glass again to see everything.

In the list, a heading with the year shows where an earlier year begins.

### Statistics

**Config > Statistics** shows the seizures per month, their mean length and the time of day. Choose the last 3, 6 or 12 months, or tap **Custom** and enter two dates. Tap a bar for details. If a long period does not fit on the screen, slide the charts sideways.

The mean number per month only counts full months. The mean length counts all seizures in the period.

<img src="images/en-14-search.png" width="260" alt="Searching the notes"> <img src="images/en-15-statistics.png" width="260" alt="Statistics with a bar chart of seizures per month">

### PDF report

1. Tap **Config > Report (PDF)**.
2. Choose the period, list or calendar, the kinds of entries and the statistics. The period is the same as under **Statistics**: if you change it in one place, it changes in both.
3. Tap **Save** or **Share**. In the installed app on the iPhone, both open the share menu. To save the report there, choose **Save to Files**.

Name, date of birth and other personal details stay blank, so that you can fill them in by hand.

### Import and export a spreadsheet

Eddy can take seizures and notes from a spreadsheet, for example from Numbers. The table needs a heading row with these columns: `Datum` (date), `Uhrzeit` (time), `Dauer` (length), `Anfallsart` (kind of seizure) and `Symptome/Besonderheiten/Bemerkungen` (remarks). A row with only a date, a time and remarks becomes a note. A row of the kind `Aura` becomes a seizure with "Aura" in the note, without big or small. If the length is missing, it stays open.

1. In Numbers, export the spreadsheet as **CSV**. On a Mac, this is in the **File** menu.
2. In Eddy, open **Config** and tap **Import and export** under **Data**.
3. Tap **Choose the CSV file**. Eddy shows a preview. Nothing has been saved yet.
4. Check the dates and entries in the preview, then tap **Import** at the bottom.

<img src="images/en-16-import.png" width="260" alt="Preview of an import with a row that has no time">

- **Importing the same file again** adds nothing twice. You can keep using the spreadsheet and import it again later.
- **Rows without a time** are only imported if you tick **Without a time**. They then appear at 0:00.
- **Rows that cannot be read** are listed with their number. Correct them in the spreadsheet and choose the file again.
- **To undo an import**, open **Config > Import and export** and tap **Delete these entries**. A restore cannot undo an import.

Under **Save as a spreadsheet**, you can export all seizures and notes with the same columns. Toilet entries are not included, so this does not replace a [backup](#9-backup).

## 8. Away from home

Without a VPN, Eddy still works away from home, but it only sends entries once you are back. With a VPN, entries reach the other phones from anywhere.

1. Set up WireGuard on the iPhone. On a FRITZ!Box, this is under **Internet > Permit Access > VPN (WireGuard)**.
2. Turn **Wi-Fi off** on the iPhone, so that it uses mobile data.
3. Turn on the VPN and open Eddy. Add an entry. It should say "Everything is synced".

Do this test before you rely on it.

**If it only fails in one particular Wi-Fi network**, both networks probably use the same addresses. Almost every FRITZ!Box uses `192.168.178.x`. If your home does too, a phone in your grandparents' Wi-Fi may look for the NAS there. Your entries stay on the phone and are sent later. To solve it for good, change the address range of your home network, for example to `192.168.47.x`. Afterwards, the fixed address of the NAS, the address under **External Access > DDNS** and the WireGuard profiles must be changed too. This is easiest before you install Eddy.

## 9. Backup

### What Eddy does by itself

Eddy saves a complete copy of its data to `docker/eddy/backups`:

| Name contains | When | How many are kept |
| --- | --- | --- |
| `nightly` | Every day after 3 am. If the NAS was off, when it starts again. | The last 14, and the last one of each month for 12 months |
| `manual` | When you tap **Back up now** | The last 10 |
| `before-update` | Before an update | The last 10 |
| `before-restore` | Before a restore | The last 10 |

A file name looks like this: `eddy-2027-01-15-0300-nightly-v1.0.0.db`. It holds the date, the time, the reason and the version of Eddy.

If a backup fails, Eddy reports it on the home screen of the phones.

### Back up now

1. In Eddy, open **Config**.
2. Under **Backup**, tap **Back up now**. "Backed up" appears below the button.

<img src="images/en-7-backup.png" width="260" alt="The Back up now button with the message Backed up">

### Keep a copy away from the NAS

**The backups are on the same NAS as the data.** If the NAS breaks, is stolen or burns, both are gone. Your phones still have their entries, but do not rely on that alone.

This is how to make a copy with **Hyper Backup**:

1. Install **Hyper Backup** from the Package Center and create a new backup task for folders.
2. Choose a destination outside the NAS, such as a USB drive or cloud storage.
3. Choose only the folder `docker/eddy/backups`. Do not choose `eddy.db`, because a copy of a file that is in use can be damaged.
4. Turn on **client-side encryption**. Keep the password and the key somewhere other than the NAS. Nobody can open the backup without them.
5. Schedule it once a day, for example at 5 am.

Without Hyper Backup, copy the newest file from `docker/eddy/backups` to a USB stick once a month. This copy is not encrypted, so lock it away.

## 10. Restore

### Before you start

**When you need a restore:** the database is missing or damaged, or you have a new NAS.

**What a restore cannot do:** bring back a deleted entry, undo a change or undo an import. After a restore, every phone sends everything it has to the NAS. This is how entries made after the backup come back, but deletions, changes and imports come back too. In the first hour, bring a deleted entry back with [Recently deleted](#correct-or-delete-an-entry). Later, enter it again. For an import, tap [Delete these entries](#import-and-export-a-spreadsheet).

**Afterwards, you have to connect every phone again.** This only takes a few minutes. You can keep logging the whole time, and all entries on the phones are kept. Just do not delete Eddy from any phone.

### Step by step

1. In **Container Manager > Project**, select `eddy` and stop it.
2. In File Station, open `docker/eddy/backups` and find the newest file. Choose an older one only if the newest does not work.
3. **Copy** the file into `docker/eddy/restore`. Do not move it, or the backup is missing from its folder. There must be only one file ending in `.db` in `restore`.
4. Start the project `eddy` again.
5. Look into `docker/eddy/restore`. If the name of the file now ends in **`.restored`**, it worked. You can delete this file.

   <img src="images/nas-restored.png" width="800" alt="The restore folder with a file ending in .restored">

6. Connect the phones again, as described in the next section.

If the old database was still there, Eddy saved it to `backups` first, with `before-restore` in its name.

### Connect the phones again

After a restore, no device has access. The backup could be older than a lockout, and a lost phone would otherwise get back in. The phones say "This device no longer has access". This is normal here.

**The first phone:**

1. Open Eddy. Beside the notice "This device no longer has access", tap **Show**.
2. On the NAS, open `docker/eddy/setup-code.txt` and enter the code.
3. Tap **Connect**.

<img src="images/en-9-no-access.png" width="260" alt="Home screen with the notice This device no longer has access"> <img src="images/en-10-reconnect.png" width="260" alt="Connecting again with the setup code">

**Every other phone:**

1. Tap **Show** there too, then **Connect**, without a code. A number appears.
2. On the first phone, tap **Show**, compare the numbers and tap **Allow**.

Finally, wait on every phone until it says "Everything is synced". The entries made after the backup are then back on the NAS too.

**Locked-out devices** normally stay locked out. If the old database was missing or damaged, a lockout that is newer than the backup can be lost. The device still cannot get in by itself, but it can ask for access like a new one. In that case, tap **Refuse**.

### Moving to a new NAS

1. Follow chapters 3 to 5 on the new NAS, but do not connect any phones yet. Use the same Synology Account and the same name, so that the phones find it. Remove the name from the old NAS first.
2. Stop the project `eddy` on the new NAS.
3. Copy the newest backup into `docker/eddy/restore` on the new NAS.
4. Start the project and continue with step 5 above.

If you have to use a new name, first change the address on each phone under **Config > Server address**, then connect it again. Later, install the app again from the new address: wait until it says "Everything is synced", then delete the old one.

### Try it once

Do a restore once while everything is still fine, ideally before you log real entries. Then you know how it works when it matters.

## 11. Update

Eddy never updates itself. You decide when. In **Config > Version**, tap **Check for updates** now and then. Updates also fix security problems.

1. Tap **What is new?** and read what changes.
2. Tap **Back up now**. Eddy also makes its own backup during the update.
3. In **Container Manager > Project**, open `eddy` and stop it.
4. Open the **YAML Configurations** tab and change **only the version number** at the end of this line:

   ```yaml
   image: ghcr.io/abregado/eddy-app:1.0.0
   ```

   <img src="images/nas-yaml.png" width="800" alt="The YAML Configurations tab in Container Manager">

   The number in the picture is only an example.

5. Save, then build and start the project again. If you are not asked, choose **Action > Build** at the top right.
6. Open Eddy on every phone. "New version available" appears after a moment. Tap **Load**.
7. Check the new number under **Config > Version** and that your entries are there.

<img src="images/en-6-update.png" width="260" alt="Notice about a new version with the Load button">

Your data is in `docker/eddy`, outside the container. Neither **Build** nor **Clean** deletes it. **Never delete the folder `docker/eddy`.**

### If an update does not work

Your data is still there: Eddy only changes a copy and checks it before it switches over.

1. Open Eddy's address in a private browser window. The page tells you what is wrong.
2. Stop the project, change the version number back to the old one and start it again.
3. If Eddy now says that the data comes from a newer version, restore the newest backup with `before-update` in its name, as described in chapter 10.

## 12. When something goes wrong

Your phones keep all entries while the NAS cannot be reached. You have time to look for the cause.

### The address does not open

1. Is the phone in your home Wi-Fi, or is the VPN on?
2. Is the project `eddy` running in Container Manager?
3. Does the [name test](#test-the-name) work for `eddyapp.your-name.synology.me` too? If not, this longer name is probably missing from the exceptions in the router.
4. Does it only fail on an iPhone in your Wi-Fi? Open **Settings > Wi-Fi**, tap the **i** beside your network and turn off **Limit IP Address Tracking** as a test. iCloud Private Relay can get in the way of addresses at home.
5. Does the firewall of the NAS (**Control Panel > Security > Firewall**) allow port 443 from your home network?

### The NAS sign-in page appears

1. **Try a private tab first**, and type the whole address including `https://`. Browsers remember an earlier visit.
2. Compare the entry under **Login Portal > Advanced > Reverse Proxy** with the table in chapter 5. The source must be **HTTPS** with port **443**, and the hostname must have no `https://` and no slash.
3. Under **Login Portal > DSM**, the customized domain must not be `eddyapp.your-name.synology.me`.

### Certificate warning

- Check under **Control Panel > Security > Certificate** that the certificate has not expired and covers `*.your-name.synology.me`.
- Under **Settings** on the same page, assign it to `eddyapp.your-name.synology.me`.
- If it has expired, request it again as in chapter 3.

Do not ignore the warning. Eddy does not work offline with an invalid certificate.

### Eddy shows a page with an explanation

If the data is not in order, Eddy stops and explains why, instead of starting empty. An installed app only says "Server out of reach". So open the address in a **private browser window**.

<img src="images/en-8-problem.png" width="260" alt="Page explaining that the database is missing">

| The page says | What to do |
| --- | --- |
| The database is missing | If you renamed or moved `eddy.db`, stop the project, put it back and start again. Otherwise [restore](#10-restore) the newest backup. |
| The database is damaged | [Restore](#10-restore) the newest backup. |
| The data comes from a newer version | Set the newer version number again, or restore the `before-update` backup. |
| The update did not work | Set the previous version number again. |
| The file could not be restored | Put exactly one backup into `restore`, or empty the folder. Then restart the project. |
| Another container is using the folder | Stop the old Eddy container, then restart the project. |
| The server cannot write to the data folder | Check the permissions of `docker/eddy` and the free space on the NAS. |

### The setup code is not accepted

- Open `setup-code.txt` again. After every restart, there is a new code.
- After 10 wrong attempts, wait 10 minutes.
- If the file is not there, a device is already connected. It can allow others without a code.

### No connected phone is left

1. Create a **folder** named `new-setup-code` in `docker/eddy`.
2. Restart the project `eddy`.
3. A new `setup-code.txt` appears. On the phone, open **Config**, tap **I have a setup code** and enter it. This also works on a locked-out phone.
4. Lock out the lost phones under **Config > Devices**.

### Asking for help

In Container Manager, open the container `eddy` and look at its log. Remove the setup code before you send the log to anyone. Never send files ending in `.db`, because they contain all entries.

## 13. Security

- **Do not open ports for Eddy**, and do not set up port forwarding to the NAS for it. Use the VPN from outside.
- **Every device must be allowed.** Only allow a device if you are holding it in your hands and the number matches. The name alone proves nothing.
- **If a phone is lost:** on another phone, open **Config** and tap **Lock out** beside its name. The lost phone gets no new entries, but the ones already on it stay there. Delete it remotely with Apple's **Find My**, and remove its VPN access from the router.
- **Use a passcode on every phone.** Eddy has no password of its own.
- **Protect the NAS.** Anyone with an administrator login can read all entries. Use a strong password and two-factor authentication.
- **If the NAS is stolen**, the entries can be read unless the volume is encrypted. DSM offers this when a volume is created.
- **Keep everything up to date:** Eddy, DSM, the router and the phones.
- **PDF reports and spreadsheets** contain health data. Think about where you send or save them.
