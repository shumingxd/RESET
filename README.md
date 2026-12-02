# RESET — Before the Bet

An installable web app (PWA) for NTU students: a 90-second pause before the bet, daily stress check-ins, a stress forecast built from your timetable, a virtual pet that grows with healthy choices, savings goals, and quick access to support lines.

- No account, no server, no tracking. Everything is stored in the browser on the user's own device.
- Works offline once opened.
- Can be added to the home screen on iPhone and Android, where it opens full screen like an app.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole app |
| `manifest.webmanifest` | App name, icons and colours used when installing |
| `sw.js` | Service worker that caches the app for offline use |
| `icons/` | Home-screen and browser icons |
| `demo/casino.html` | **Presentation only.** A made-up betting site that pops RESET up after a second, to show how interception could work. Not linked from the app. |

## Put it online (GitHub Pages, free)

A PWA must be served over HTTPS. GitHub Pages does this for you.

1. Push these files to the root of a GitHub repository.
2. On GitHub, open the repository → **Settings** → **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick the branch (e.g. `main`) and folder `/ (root)`, then **Save**.
4. After a minute the app is live at `https://<your-username>.github.io/<repo-name>/`.
   The presentation demo is at `.../demo/casino.html`.

## Install on a phone

- **iPhone (Safari):** open the link → tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** open the link → tap **Install app** when prompted, or menu **⋮** → **Add to Home screen**.

The app also shows these steps under **Settings → Add RESET to your home screen**.

## Updating the app

When you change any file, also change `VERSION` at the top of `sw.js` (e.g. `reset-v1.0.1`). Installed copies pick up the new version the next time they open with an internet connection.

## Test it locally

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Offline caching only runs on `https://` or `localhost`.

## What it can and can't do

- It **can't** see other apps or websites. Users open RESET when they feel an urge. The casino demo only shows the idea.
- It **doesn't** send push notifications. Instead, Home shows a nudge during the user's chosen risk window.
- Data lives in one browser on one device. Users can **Download a backup** and **Restore from a backup** in Settings.
- On iPhone, Safari can clear a website's saved data after 7 days of Safari use without visiting it. Adding RESET to the home screen avoids this.

## Support lines shown in the app

- NTU University Counselling Centre: 6790 4462
- National Problem Gambling Helpline (NCPG): 1800-6-668-668
- Samaritans of Singapore (SOS), 24 hours: 1767
- Emergency: 995

Check these numbers before each release.
