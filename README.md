# Workout Tracker

A phone web app for logging push, pull, legs and recovery days, with a rest timer, searchable history, goals and progress charts.
Built with React, TypeScript, Vite, Tailwind and shadcn/ui.

## Run it
    npm install
    npm run dev

- `npm test` runs the unit tests.
- `npm run test:e2e` clicks through the built app in Chrome, against a fake database.
- `npm run build` checks types and builds into `dist/`.
- `npm run preview` serves the built app, including offline support.

## Data
Workouts are stored in the browser on each device (localStorage) and sync when signed in. Goals and settings stay on the device.
Use Settings > Download backup to keep a copy.

## Publishing
Every push to `main` runs all the tests, then publishes to GitHub Pages.

## Sign-in and sync (Supabase)
1. Create a new Supabase project.
2. Run `supabase-setup.sql` in its SQL Editor.
3. Authentication: add your one user, and turn off new sign-ups.
4. Put the project URL and publishable key in `src/lib/config.ts`. Never a secret key.
