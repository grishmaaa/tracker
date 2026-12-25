OIKOS — YOUR PERSONAL SPACE

OIKOS is a personal goals, earnings and activity PWA.

Deployment files:
- index.html — app interface and client-side logic
- manifest.webmanifest — OIKOS install name, theme and icon
- sw.js — offline app-shell cache
- oikos-mark.svg — OIKOS house-and-cat brand mark

Data compatibility:
- Existing goals remain in localStorage key earnGoals.
- Existing payment entries remain in localStorage key earnEntries.
- Work sessions are stored separately in earnSessions and earnActiveSession.
- Data stays in this browser; it is not uploaded to a server.
- Export payment and session CSVs from Settings before clearing browser site data.

GitHub Pages:
Keep the files in the repository root. Deploy from main / (root).
