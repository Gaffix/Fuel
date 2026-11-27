<p align="center">
  <img src="logo.svg" alt="Fuel logo" width="96" height="96" />
</p>

<h1 align="center">Fuel</h1>

<p align="center">
  <strong>Train. Track. Level up.</strong><br/>
  A gamified fitness companion built as an installable Progressive Web App (PWA) and native Android mobile app via Capacitor.
</p>

---

## Features

- **Weekly Training Split & Daily Cardio** — 4 structured strength days (`Full body A/B`), active recovery, conditioning, and daily 20-minute cardio challenges.
- **Interactive Workout Session & Rest Timer** — Exercise checklist modal with an integrated `01:30` rest timer (`Start/Pause`, `+15s`, `Reset`).
- **Protein & Recovery Tracking** — Personalized daily protein target based on body weight (`1.6 g/kg` baseline) with quick `+20g` logging.
- **Gamification** — XP, levels, ranks (`Rookie` → `Regular` → `Trailblazer` → `Night Runner`), streaks, weekly quests, activity log, and celebration confetti.
- **5 Built-in Color Themes** — Green, Red, Purple, Blue, and All Black — dynamically synced across UI, SVG logo, browser `theme-color`, and Android StatusBar.
- **Mobile-First & Offline-Ready** — Bottom tab navigation, swipe gestures, pull-to-refresh, splash screen, native haptics, local notifications, and Service Worker offline caching.

## Project Structure

```text
├── index.html             # App shell & views
├── styles.css             # Core layout & color themes
├── polish.css             # Animations, micro-interactions & mobile UI
├── app.js                 # Core workout, protein, quest & XP logic
├── mobile.js              # Mobile gestures, PWA install, rest timer & Capacitor bridge
├── logo.svg / favicon.svg # Brand mark & favicon
├── manifest.json / sw.js  # PWA manifest & offline service worker
├── capacitor.config.json  # Capacitor native configuration
├── scripts/build-www.mjs  # Syncs static web assets into www/
└── android/               # Native Android Capacitor project
```

## Web / PWA Deployment

The root directory is a zero-build static web app. Deploy it directly to **GitHub Pages**, **Vercel**, **Netlify**, or **Cloudflare Pages**, or preview locally:

```bash
npx serve .
```

## Native Android App (Capacitor)

Requires **Node.js 18+**, **JDK 17 or 21**, and the **Android SDK**.

```bash
# 1. Install dependencies
npm install

# 2. Sync web assets into www/ and android/
npm run cap:sync

# 3. Build a debug APK
npm run android:build
```

The debug APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`, or open the project in Android Studio with:

```bash
npm run android:open
```
