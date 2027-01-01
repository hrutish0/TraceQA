# TraceQA — React 19 + TypeScript + Vite

A standalone React single-page app. Open dist/index.html in Chrome or Edge to present the included offline build. Use synthetic data. It saves changes in browser storage, which may be restricted for local files. For a consistent origin, run the development server.

Use the moon or sun beside Export to switch themes. Your browser remembers your choice. Custom dropdowns support typing, arrow keys, Enter and Escape. See src/ThemeToggle.tsx and src/components/ui/Dropdown.tsx.

## Show the code

1. Start in src/main.tsx. React DOM mounts App using createRoot and StrictMode.
2. Open src/App.tsx. Show how useEffect loads the workspace and useState manages the active page, ticket editor and filters. Report a bug, enter “Checkout loses the saved address”, generate a template, mark it Critical and save.
3. Open src/Dashboard.tsx. Show how props supply the tickets and test counts while the selected period lives in component state. Change the date range.
4. Drag the new ticket to Resolved on the Kanban board. Open it to show its history, then return to the dashboard to see the counts change.
5. Record a regression result and inspect Release readiness. Export a report. Switch to the Developer role to demonstrate conditional rendering.

The browser demo uses local templates and simulated roles. Live Gemini requires a connected backend. The standalone HTML bundles the production assets, including the export libraries.

## Local demo

Use Node.js 22.12+ or 24 LTS. From this directory run

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Without Supabase configuration the app seeds sample data and persists edits to localStorage. Change the role in the sidebar to preview access. Demo roles are simulations. Use synthetic data only. Clear the trace1 localStorage entry to reset. AI buttons produce editable templates in demo mode.

## Connect a team

1. Create a fresh Supabase project. Run supabase.sql once in its SQL editor.
2. Create a confirmed email/password user in Supabase Authentication. Insert the matching lower-case email in the SQL editor, replacing the sample below.
   ```sql
   insert into public.members(email,role) values ('admin@example.com','Admin');
   ```
3. Copy .env.example to .env.local. Set both public Supabase values using the project URL and anon or publishable key. Keep GEMINI_API_KEY server-only. Choose a Gemini model available to your account with structured output and image input. Restart Vite. The local Vite dev server uses templates. Live generation requires a production build served alongside the Node function in api/generate.ts on Vercel.
4. Sign in. The connected workspace starts empty. Create confirmed users in Supabase, then add their emails and roles from Team. Keep at least one admin. Remove membership through the SQL editor. Refresh after external changes.
5. Admins manage members. Admins and testers manage bugs, use Gemini and run suites. Developers read, export and update ticket status. Database policies and a trigger enforce these boundaries. Check each role in a staging project before inviting users.

Generation sends the description and attached screenshot or feature requirements to Gemini. Review data handling and redact sensitive material first. Each ticket supports one replaceable screenshot up to 1 MB.

## Build and test

Run with Supabase variables unset for demo tests.

```sh
npm run build
npx playwright install chromium
npm test
```

For installed Edge on PowerShell use `$env:PW_CHANNEL="msedge"` before npm test instead of installing Chromium. Tests start the production server on port 3275.

## Vercel

Import this directory as a Vite project, set the four environment values, and deploy. Ensure both public variables are present at build time or the local demo will appear. Confirm sign-in, generation, and permissions in preview first.

## Scope

Release readiness covers the entire workspace and latest test outcomes. Blocked counts as executed. All cases must pass with no unresolved critical bugs. Resolution time uses creation through latest closure. Exports include ticket summaries and regression cases. PDF uses built-in fonts with limited Unicode coverage.

Designed for a small pilot. PostgreSQL stores a single versioned JSON document, including image data. Every save rewrites it. Concurrent edits require refreshing and reapplying changes. Local browser quotas may fill with a few images. For larger teams split out rows and private Storage objects, add pagination and AI quotas, and harden audit retention. No live sync, separate release cycles or historical suite runs.





