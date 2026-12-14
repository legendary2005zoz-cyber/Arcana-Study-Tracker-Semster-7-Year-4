# Arcana 4th Year (Semester 7) Study Tracker — Update Guide (v3)

## 1. Updating Your Existing GitHub Pages Repo (Same Link, Zero Data Loss!)
1. Open your existing GitHub repository for the 4th Year Study Tracker.
2. Upload & replace `index.html`, `sw.js`, and the new `qbanks/` folder (`cardio.json`, `endo.json`, `neuro.json`).
3. Commit changes. Service Worker `arcana-y4-sem7-v3` automatically refreshes the app for every student on the **exact same URL** while preserving their existing `arcana_y4_s7_v1` progress!

## 2. Enabling Live Cross-Device Email Sync (Optional, 2 Minutes, Free)
1. Create a free project at https://supabase.com.
2. Open **SQL Editor**, paste `supabase_setup.sql`, and click **Run**.
3. Go to **Project Settings -> API** and copy your **Project URL** and **anon public key**.
4. Either paste them into `const DEFAULT_SYNC_CONFIG` near the top of `index.html` (so every student gets automatic cloud sync just by entering their email), or enter them inside the **Email Sync** modal's Cloud Setup section.
