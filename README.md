# Homefield

A calm, practical home athletic studio built with React, TypeScript, Vite, and Tailwind CSS. No accounts, no backend dependencies, and no childish gamification — just structured workouts, benchmark tests, interactive training tools, and field-tested conditioning guides stored locally in your browser.

## Features

- **Today (Personalized Plan)** — Generates daily home workouts adapted to your goal, experience level, time budget (10–45 min), available equipment, apartment quiet mode (zero jumping), and joint-friendly exclusions.
- **Studio (Interactive Training Tools)**
  - **Live Session Runner** — Step-by-step countdown timer with work/rest transitions, optional Web Audio cues, mid-session exercise swaps, and automatic history logging.
  - **Deck of Cards Workout** — Full 52, Half 26, or Quick 16 card conditioning game with customizable suit-to-exercise mappings and saved personal records.
  - **Interval Timer** — Custom Tabata, EMOM, HIIT, and Box Breathing timer with round tracking and acoustic cues.
  - **Session Roulette** — Precision SVG dial that builds a balanced micro-workout from your time limit, focus area, and quiet-mode preference.
- **Tests (Home Benchmarks)** — Six standardized assessments (2-min push-ups, forearm plank, wall sit, 1-min squats, floor mobility check, and 3-min step recovery test) with live stopwatches, a 96 BPM step cadence metronome, age/sex normative bands, history charts, and an SVG athletic balance chart.
- **Ideas (Workout Library)** — Searchable, filterable protocols for real-life scenarios (desk resets, silent apartment conditioning, hotel rooms, Sunday mobility) with bookmarking and one-click session launch.
- **Tips (Field Guides)** — Practical editorial guides on floor setup, bodyweight progressive overload, quiet conditioning, breathing mechanics, and habit consistency, plus an interactive progression estimator and JSON backup/restore.

## Local Development

```bash
npm install
npm run dev
```

Build and type-check:

```bash
npm run lint
npm run build
npm run preview
```

## Push to GitHub & Deploy to Vercel

No environment variables or database setup are required — Homefield runs 100% client-side with `localStorage` persistence and JSON export/import.

1. **Initialize and push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Homefield"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. **Deploy on Vercel**
   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
   - Vercel automatically detects **Vite** via `vercel.json`:
     - Build Command: `npm run build`
     - Output Directory: `dist`
     - Install Command: `npm install`
   - Click **Deploy**. Every subsequent `git push` to `main` automatically triggers a new production deployment.

## Project Structure

```text
src/
  assets/images/      # Editorial photography bundled directly by Vite
  components/         # Reusable UI modules (LiveSessionRunner, Studio tools, Tests, Ideas, Tips, ProfileModal)
  data/               # Exercises, workouts, fitness tests, field guides, and image registry
  lib/                # Storage/state helpers, workout generator, audio cues, normative scoring
  types.ts            # Shared TypeScript interfaces
  App.tsx             # Top-bar shell, navigation views, footer, and state persistence
```

## License

MIT
