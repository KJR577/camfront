# Campus360 – Frontend only

React + Vite + Tailwind frontend extracted from `campus360-v2`. **No backend is needed**: every API call is answered
by a small in-browser database (`src/mock`) that is saved in `localStorage`, so what you add or change survives a refresh.

## Run
```bash
npm install
npm run dev        # http://localhost:5173
```

## Default logins
| Role    | ID         | Password      | Notes |
|---------|------------|---------------|-------|
| Student | `24UCS501` | `Student@123` | B.Sc CS class A, semester 5, has one pending arrear (Data Structures) |
| Staff   | `T001`     | `Staff@123`   | Mentor of classes A and B, teaches several subjects |
| Admin   | `ADMIN001` | `Admin@123`   | Full administration |

Every other demo student (`24UCS502-512`, `24UCS601-606`, `25PCA101-104`) also uses `Student@123`; staff `T002`, `T003` use `Staff@123`.
Each login page shows these credentials with a "Fill these in" button and a **Reset demo data** link.
Passwords are stored in plain text in the demo data only. The real backend must hash them.

## Notes on the demo data
- Staff **Location-Based Attendance** needs the campus centre first: Admin > Campus Location Settings > pick a spot on the map > Save. (The check-in window is 00:00-23:59 in the demo.)
- CIA mark entry is open for B.Sc CS semester 5 so staff can try it; Admin > CIA Mark Entry Control can close it.
- Forgot Password sends no email in demo mode; the confirmation message shows the reset link instead.
- Uploaded files are kept only if small (about 350 KB); otherwise a generated placeholder PDF opens. Photos are shrunk to fit.
- AI question-paper analysis is a simple stand-in; the real one belongs to the backend.

## Folder map
```
src/
  pages/ dashboards/ components/ layouts/ routes/   the UI (unchanged from the project)
  services/api.js        axios instance. In demo mode it uses the mock adapter
  mock/                  the fake backend: seed.js (data + logins), routes/*.js (every endpoint), logic.js (grading, attendance, leave rules)
```

## Connecting your real backend later
1. Set `VITE_USE_MOCK=false` and `VITE_API_URL=https://your-api/api` in `.env`.
2. Build the endpoints listed in `src/mock/routes/*.js` (each `route('get', '/student/marks', ...)` line is one endpoint; the handler shows the exact JSON the pages expect).
3. `src/mock/logic.js` holds the rules (grading, SGPA/CGPA, arrears, leave-day counting) to copy into the server.
4. Re-enable sockets by keeping `socket.io-client` (it is skipped only in demo mode).
