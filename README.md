# RovaWare Social Studio — full-stack project

React 19 + Vite frontend, Node.js + Express backend, MongoDB persistence option. Includes all V4 frontend screens, a sign-in/register flow and a working authenticated API with durable storage.

## Quick start (Windows / VS Code)

1. Extract the ZIP into a **new** folder. Open the folder containing this README, package.json, frontend/ and backend/ in VS Code.
2. Install Node.js 22.12+ if it is missing. In VS Code select Terminal → New Terminal.
3. Run the two commands below, one at a time:

```powershell
npm run setup
npm start
```

4. Open **http://localhost:5000**. Create a new account using an email and password of at least 8 characters. This does not send an email; the credentials belong to your local sandbox. The app creates an isolated workspace with sample data.
5. Create a post in Content Studio, save, sign out, sign in again and see your persisted post. You may use a second browser to sign into the same workspace. Use a different account to see a separate sandbox.

The server starts with persistent file storage automatically if no MongoDB URI is configured, so the first run needs no database service or cloud account. Data is stored privately in backend/data/ (not tracked in Git). The backend will report its storage mode on startup, in the app, and at `/api/health`.

## MongoDB configuration (optional for local demo, recommended for the database assignment)

1. Start MongoDB Community locally or use an authorized MongoDB Atlas database. Create a database user with limited read/write access to your chosen database and configure database network access. Do not share the password in chat or commit a URI to Git.
2. Inside **backend/**, copy `.env.example` to a new file called `.env`.
3. Set the connection string and database name, for example for local MongoDB:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=rovaware
PORT=5000
```

For Atlas, substitute your actual MongoDB connection string. Restart the backend (Ctrl+C, then `npm start` from the project root). The app should report mongodb storage. Changing storage modes does not copy previously created demo records; register a new test account first. If the configured database is unavailable the server stops rather than silently falling back.

## Development

Use separate terminals from the root:
```powershell
npm run dev:backend
```
```powershell
npm run dev:frontend
```

Visit the Vite URL printed in the second terminal (usually `http://localhost:5173`). Vite proxies /api to port 5000. If using a different port, update vite.config.js. For serving the built site, stop the dev frontend, run `npm run build`, then `npm start` and open port 5000.

## What's working

- Account registration, password hashing, signed-in sessions with HttpOnly cookies and per-user workspace isolation.
- Authenticated post CRUD, backend media upload/read (up to 8 MB per file), campaign CRUD with linked post references, inbox read/reply persistence, account sandbox connection state.
- Scheduling worker runs on the backend every second, independently of whether a browser is open. It records sandbox publication or failure events and handles overdue jobs when restarted. No real social provider receives the post. The single-process worker should not run multiple replicas against the same database.
- Analytics, timing heatmap and Performance Copilot use labelled sample metrics. Caption endpoint uses server-side templates, not a generative AI model.
- V4 theme, brand kit, templates, content readiness, campaign progress, manually entered ROI, PDF report, alerts, notifications, review simulation, and team workspace demonstration. Toolkit preferences are saved per authenticated workspace; team invitations and approvals do not grant permissions or email real people.
- Sandbox account connection represents one test channel per supported social network. Real multiple accounts, provider OAuth, external publishing, metrics and inbound messages require authorized provider integrations and testing.

## Tests

```powershell
npm test
npm run build
```

The backend integration test starts an isolated server and tests registration, login, data validation, posts, upload, cross-user access, schedule execution and failure, campaign cleanup, inbox, analytics, captions, persisted toolkit, and server restart. Its default is temporary file storage. To run it on an authorized isolated MongoDB instance, set TEST_MONGODB_URI; it creates a fresh uniquely named test DB (do not use production). The included frontend tests cover the V4 workflows. For manual testing: create a draft, upload a PNG, schedule it for around two minutes in the future, close the dashboard (leave backend running), then sign in after it is due; check Published sandbox status and /api/publication-events in an authenticated session. Confirm the real external platform separately only once a provider adapter is implemented.

## Deployment

The Express server serves the built frontend on the same origin. A host that supports Node.js and a managed MongoDB service can run the project:
- Build from repo root: `npm run setup`
- Start: `npm start`
- Set backend environment variables PORT (assigned by host), HOST=0.0.0.0, MONGODB_URI, MONGODB_DB and SECURE_COOKIES=true for HTTPS. Use a trusted HTTPS reverse proxy and restrict origins to your frontend.
- Verify uptime for scheduled jobs; do not rely on a sleeping web process for on-time publication. Single process only until a distributed atomic job claim/queue is introduced.
- Configure a production session/access policy, signup abuse controls, database backups, log monitoring, published content provider integrations and privacy/retention policy before serving an actual business. The current deployment is a sandbox suitable for demonstration, not a real multi-tenant social provider service.
- Push the source to your own GitHub repository; don't commit backend/.env, backend/data, node_modules or credentials. No repository or hosted URL has been created by this ZIP.

## Main project files

```
frontend/
  src/App.jsx           Main dashboard and UI workflows
  src/AuthGate.jsx      Sign-in and registration
  src/api.js            Frontend fetch adapter
  src/styles.css        Responsive styling and themes
backend/
  src/server.js         Entry point, scheduler timer
  src/app.js            Express routes, validation and access checks
  src/storage.js        MongoDB and local JSON storage adapters
  src/auth.js           Password hashing and session token helpers
  src/workspace.js      Post/campaign validation, scheduler and analytics
  src/seed.js           Labelled example data
  src/captionLogic.js   Template-based suggestions
  tests/api.test.js     Integration test
  .env.example          Configuration example
```

See backend/README.md for route details. The frontend's earlier V4 documentation contains the proposed provider integration contract. This full-stack release replaces the standalone demo setup instructions above.
