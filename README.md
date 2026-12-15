# StoryCraft Creatives

Jobs, bills and payments for a videography studio. One app page (`src/index.html`) is built into two separate products:

| | Mac app | iPhone / iPad web app |
|---|---|---|
| Install | DMG from the [Releases page](https://github.com/Anandu-r-krishnan/storycraft-creatives/releases) | <https://anandu-r-krishnan.github.io/storycraft-creatives/> → Share → **Add to Home Screen** |
| Data | Google Drive for desktop folder `My Drive/StoryCraft Creatives` + offline copy in `~/Library/Application Support/StoryCraft Creatives` | The same Drive folder through the Google Drive API (`drive.file`) + an offline copy on the device |
| Updates | Signed (Ed25519) web bundle from the latest release; backup first; roll back from the menu | Every release republishes the site |
| Lock | The app's own PIN | Passkey (Face ID / Touch ID) and the app's PIN |

No bank details, keys or personal details are in this repo: business details live in `shoots.json` in your Drive, and the update signing key lives only in the Keychain of the Mac that makes releases.

## Folder layout

```
src/index.html          the app page (shared by both products)
mac/main.swift          the native Mac window, file access and updater
mac/platform.js         gives the page its "desktop" calls on the Mac
web/platform.js         the same calls on iPhone/iPad: Google Drive + on-device storage, sign-in, passkey lock
web/config.js           Google sign-in IDs for the web app (public values)
web/sw.js               offline cache for the web app
keys/update-public-key.txt   public half of the update signing key (built into the Mac app)
build.sh                builds everything
notes/<version>.txt     release notes shown in the Mac update prompt
.github/workflows/pages.yml  publishes the web app when a release is published
```

## Install the Mac app

1. Download `StoryCraft-Creatives-<version>.dmg` from the Releases page, open it and drag **StoryCraft Creatives** onto **Applications**.
2. The app is not signed with a paid Apple developer account, so the first time only:
   - Open **Applications**, **right-click** (or Control-click) **StoryCraft Creatives** → **Open** → **Open**.
   - If macOS only offers **Done** / **Move to Bin**: click **Done**, open **System Settings → Privacy & Security**, scroll down to *“StoryCraft Creatives” was blocked…* and click **Open Anyway**, then **Open Anyway** again and enter your Mac password.
   After that it opens normally with a double-click.
3. Google Drive for desktop is optional. With it, every change is saved in Google Drive with automatic online backups. Without it, choose **Keep data on this Mac only** on the first screen; you can move the data to Google Drive later in **Settings → Where your data is kept**.

To move everything to another Mac or Google account: **Settings → Export and import → Export everything** makes one zip in Downloads; open the app there and use **Import an export or backup file**.

Both Macs that share the Drive folder should use this app (not the older Claude version): it saves `shoots.json` in place, which keeps the same file in Google Drive so the phone app keeps access to it.

## Install on iPhone / iPad

1. In **Safari**, open <https://anandu-r-krishnan.github.io/storycraft-creatives/>, tap **Share → Add to Home Screen**, and open it from the home screen.
2. **Sign in with Google** (the account with the StoryCraft Creatives folder).
3. Google asks you to pick what the app may use (the `drive.file` permission only covers what you pick):
   - Step 1: pick the **StoryCraft Creatives** folder.
   - Step 2: inside it, select **everything** (shoots.json, logo.png and all folders) and tap Select.
   Doing this once on any device is enough for that Google account.
4. Name the device and turn on the **passkey lock** (Face ID).

Works offline: changes are saved on the device and sent to Drive when you are back online. Expense photos: the attach button offers **Take Photo**. Sign-in to Google lasts about an hour at a time; after that the app quietly renews it when it opens, or shows **Sign in to Google Drive to sync** (nothing is lost meanwhile).

Limits of `drive.file`: bill PDFs and photos made on the Mac after you picked the folder are not readable from the phone (the app recreates bills from their saved details when you view them). Anything the phone makes is visible everywhere.

## Google Cloud setup (one time, free)

1. Go to <https://console.cloud.google.com/>, sign in with the StoryCraft Google account and **create a project** called `StoryCraft Creatives`.
2. **APIs & Services → Library**: enable **Google Drive API** and **Google Picker API**.
3. **Google Auth Platform → Get started**: app name `StoryCraft Creatives`, your support email, Audience **External**, contact email → **Create**.
4. **Audience → Test users → Add users**: your Google account (and your brother's if he will use the phone app).
5. **Data access → Add or remove scopes**: tick `.../auth/drive.file` → **Update → Save**.
6. **Clients → Create client** → type **Web application**:
   - Authorized JavaScript origins: `https://anandu-r-krishnan.github.io`
   - Authorized redirect URIs: `https://anandu-r-krishnan.github.io/storycraft-creatives/`
   - Create, and copy the **Client ID**.
7. **APIs & Services → Credentials → Create credentials → API key**. Edit it: *Application restrictions* **Websites** → `https://anandu-r-krishnan.github.io/*`; *API restrictions* → **Google Picker API**. Save and copy the key.
8. **Project settings** (the ⋮ menu by your profile, or the Dashboard): copy the **Project number** (digits).
9. Put the three values into `web/config.js`, commit, and publish a release (or run the *Publish web app* workflow from the Actions tab).

These three values are public identifiers, not passwords: they only work from this site's address.

## Release an update

One time on the Mac that makes releases: `./build.sh keygen` (already done). It stores the signing key in the Keychain as *StoryCraft Creatives release key*. **Back it up**: Keychain Access → search for it → copy the password into your password manager. If it is lost, make a new key and give everyone a new DMG.

For each release:

```bash
echo 1.0.1 > VERSION                       # new version number
echo "What changed" > notes/1.0.1.txt      # shown in the Mac update prompt
./build.sh                                 # builds dist/release-1.0.1/
git add -A && git commit -m "Release 1.0.1" && git tag v1.0.1 && git push && git push --tags
```

Then on GitHub: **Releases → Draft a new release** → tag `v1.0.1` → drag in all four files from `dist/release-1.0.1/` (`StoryCraft-Creatives-1.0.1.dmg`, `mac-web-bundle.zip`, `update.json`, `update.json.sig`) → **Publish release**.

- The web app updates within a few minutes (Actions tab shows *Publish web app*). Phones get it the next time the app is opened online.
- `mac/SHELL_VERSION` is the native app's version (2 since 1.0.2, which added deleting files to the Bin). `mac/MIN_SHELL` is the oldest native app a web update still runs on; keep it at 1 unless the page truly needs the newer app, so older Macs still get updates.
- Macs ask *Update to version 1.0.1?* a few seconds after the app opens, and again every 4 hours while it stays open and after the Mac wakes from sleep (or at any time: **StoryCraft Creatives → Check for Updates…**). To change the 4 hours: `defaults write com.storycraft.creatives SCCheckHours -float 2`. Before installing, the app checks the Ed25519 signature and the file's SHA-256, and copies the Mac's data (and the Drive `shoots.json`) to `~/Library/Application Support/StoryCraft Creatives/Backups/Before updates/`.
- **Roll back**: **StoryCraft Creatives → Roll Back to an Earlier Version…** The app stays on that version until you choose Check for Updates. Data is not changed by a rollback.
- If `mac/main.swift` changed, also raise the number in `mac/SHELL_VERSION`: older Mac apps then tell the user to download the new DMG instead of updating themselves.

Quick local builds: `./build.sh mac` (just the app, in `dist/mac`) and `./build.sh web` (just the web app, in `dist/web`).

### Testing an update without GitHub

```bash
defaults write com.storycraft.creatives SCUpdateFeed file:///path/to/dist/release-1.0.1/
# …open the app, check for updates…
defaults delete com.storycraft.creatives SCUpdateFeed
```
