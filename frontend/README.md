> **Integrated full-stack release:** use the root README and run npm run setup from the root. This frontend now has backend login and same-origin API configuration by default. The older V4 demo instructions below are historical. The backend persists workspace data and simulates social provider operations.

# RovaWare Social Studio — React frontend

A responsive frontend for RovaWare Technologies' all-in-one social media management assignment. **Frontend only**; the Express/MongoDB backend is developed by the rest of the team.

## Run locally (Windows / VS Code)

1. Extract the ZIP and open the folder that directly contains package.json in VS Code.
2. Install Node.js 20.19+ or 22.12+ (LTS recommended).
3. In Terminal → New Terminal, run:

```bash
npm install
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173).

```bash
npm run test
npm run build
npm run preview
```

The production output is `dist/`. Configure a static web host (e.g., Vercel / Netlify) with build command `npm run build` and output directory `dist`. If your team uses a monorepo, place this project under `frontend/` and set the deployment root to that directory. Do not publish `.env` or `node_modules/` to GitHub.

## Screens and demo functionality

- **Dashboard:** engagement totals, illustrative engagement trend, connected platforms, recent posts.
- **Posts:** create, edit, save drafts, schedule at a future time, mark as published, filter by status and platform, search, delete with confirmation.
- **Media:** image/video selection with local preview and removal; demo limit 2 MB per file because browser storage is finite.
- **Calendar:** month navigation, scheduled posts by day and date prefill.
- **Inbox:** read and reply to demo comments/messages, filter messages/comments, unread indicators.
- **Analytics:** followers, likes, comments, shares, views by platform and aggregate trend.
- **Accounts:** Instagram, Facebook, X, YouTube, WhatsApp demo connection state.
- **Settings:** local timezone, reset demo data.

The demo data persists in browser local storage. **No real posts, replies, OAuth connections, scheduled execution, or analytics retrieval occur in demo mode.** The schedule UI records future timestamps; backend workers must execute scheduled publication. All seeded metrics and contacts are illustrative. Account connection demo represents one channel per platform. Production multi-account OAuth, identity and permissions are backend responsibilities; agree with the backend team on individual account IDs/platform mapping for additional accounts.

## Backend integration

Copy `.env.example` to `.env.local` and set the backend base URL:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Restart Vite. For production, use the deployed backend HTTPS API base URL in the host environment settings **before building**. A blank value enables local demo mode. The frontend is designed to use `src/api.js` as its only API adapter; adjust it to match the backend team's real route names, data shapes and authentication.

See [API_CONTRACT.md](API_CONTRACT.md) for a proposed interface. This contract is **not a claim that these endpoints exist**. The production backend must implement or map to them and contact the official social platform APIs using its own server-side credentials, OAuth tokens, approved scopes and platform-specific capabilities. Never place secrets or tokens in Vite environment variables (they are public client build inputs).

## Folder structure

```
rovaware-frontend/
  src/
    App.jsx        React screens, components and interactions
    styles.css     Responsive visual styling
    api.js         API integration adapter
    store.js       Demo data and input validation helpers
    store.test.js  Unit tests
    main.jsx       React entry point
  index.html
  vite.config.js
  package.json
  package-lock.json
  .env.example
  .gitignore
  API_CONTRACT.md
  README.md
```

## Version 2 — Signature business features

- **Content Studio:** choose multiple connected channels; see simultaneous platform-specific Instagram, Facebook, X, YouTube, and WhatsApp illustrative previews. Caption and first selected media update in each preview immediately. Switch to one preview for closer review.
- **Smart Calendar:** month/week switching, platform filters, select a day, create a new scheduled post, open an existing post to edit, or drag a scheduled event to another day to preserve its local clock time. Past rescheduling is rejected. Actual scheduled execution still requires backend.
- **Performance Copilot:** rule-based recommendations computed from the supplied analytics and post records, including interaction rate comparisons, strongest channel, content reuse, and upcoming calendar coverage. The action buttons open the relevant workspace or prefill a draft. These are transparent heuristics, not an AI model or predicted performance.
- **Campaign Manager:** create and edit a campaign, choose name/date range/target audience/platforms, select associated existing posts, compare publishing progress and results. Campaign totals include only published posts; deleting a campaign keeps its posts. Demo campaigns persist locally. For live mode, implement the optional campaign API endpoints below.

### Suggested 3-minute evaluator demonstration

1. Dashboard → Start creating. Select Instagram and Facebook; enter one caption, see both previews update, select an image, save as draft.
2. Open Content Studio, edit the draft, choose a future date and schedule it. Open Smart Calendar, switch to week/month, and move the event to another date or edit its time.
3. Open Performance Copilot. Explain the calculated interaction rate and use a recommendation to open a draft.
4. Open Campaign Manager, choose New Product Launch, enter dates and audience, select channels and linked posts, save. Show progress and aggregate published metrics.
5. Explain clearly that the standalone demo uses local data; the real deployment requires backend OAuth, API routes, database persistence and scheduler.

Run `npm test` for unit and DOM workflow tests. Full cross-browser visual QA and real backend/social API testing are still required.

## Version 3 — Business toolkit and light/dark mode

This version combines every earlier feature and the later theme update in one package.

1. **Content Quality Score:** transparent 100-point readiness checklist (caption, channel selection, media readiness, CTA and unfinished placeholders). It is a heuristic, not an AI prediction or authoritative platform-compliance check.
2. **Brand Kit (Settings):** save logo, name, tone, colors and reusable hashtags locally, with a preview. Open Brand Kit in the composer to apply hashtags or demo logo.
3. **Media Library:** reusable image/video uploads, filter/search, insert into a post. Local demo files are capped at 1 MB each and about 2.2 MB of encoded media data; browser storage is shared with drafts. Live media uploads use /media.
4. **Content Templates:** five editable starting points, with placeholders that the readiness checker flags.
5. **Approval Workflow:** draft, pending approval, approved and changes requested, optional reviewer notes and a scheduling shortcut. Demo-only local review records do not implement multi-user permissions. Pending/rejected drafts cannot be scheduled or published; changed approved content must be reviewed again.
6. **Smart Scheduling Alerts:** detects planned posts on the same channel less than one hour apart, and gaps in scheduled days over the next week.
7. **Notification Center:** unread messages, upcoming scheduled posts, reported publishing failures, campaign end dates, pending reviews and scheduling alerts. In-app and derived from current records, not background push notifications.
8. **Interactive Analytics Explorer:** compares reported channel interaction rates, filters published posts by date/platform, and ranks by views, likes or interaction rate. Cross-platform post totals are combined; platform comparisons use supplied analytics records.
9. **PDF Campaign Report:** directly downloads a PDF generated from campaign metadata, published metrics, progress, linked posts and rule-based suggestions. Demo reports explicitly state that data is illustrative.
10. **Light/Dark themes:** top-bar theme button and Settings appearance control; the preference is retained on the device.

### Run
Extract this V3 ZIP. It has package.json at the top level, so open the extracted folder directly in VS Code.
```powershell
npm install
npm run dev
```
Check that package.json is visible in VS Code Explorer. The added PDF library requires npm install when upgrading. For quick preview, open DEMO.html directly from the extracted folder. The normal Vite build output is dist/.

### Evaluation sequence
Dashboard → Content Studio (template + library + quality score) → Preview Instagram/Facebook → Save draft → Approval Workflow → Approve → Smart Calendar → Schedule → Campaign Manager (linked posts and PDF report) → Performance Copilot and interactive analytics. Toggle Light/Dark at any time.

### Future backend integration ideas
Shared team workspaces and role-based approval, cross-device media storage and brand settings, real OAuth account permissions, scheduler job states and retry, actual per-post analytics snapshots, email/push notification delivery, and audit history. These are not implemented as production backend services by this frontend.

## Version 4 — Advanced product UI

- **Caption Assistant:** open the assistant inside the composer; enter a topic, audience, tone, campaign goal and platform. Generate and select one of three editable variants, then check its quality score. Demo suggestions are deterministic templates, NOT generated by a real AI model. Live mode can call an optional caption API and explicitly falls back to local templates if unavailable.
- **Best Time to Post:** open Smart Calendar or Performance Copilot. Explore ranked weekday/hour slots, a heatmap, and platform filters. Selecting a slot pre-fills the next upcoming local date/time. The demo uses labeled synthetic historical data. Live mode requires at least two measured records for each candidate slot; it will not invent recommendations when evidence is missing.
- **Team Workspace:** local workspace name, member invitations, role selection, simulated acceptance, removal and activity history. The UI sends no email and does not implement real authentication or authorization. The backend should implement real invitation delivery, membership and role enforcement.
- **Campaign ROI:** enter campaign budget, spend, attributed revenue and conversions in each campaign card. Calculations include budget utilization, ROI, cost per engagement and cost per conversion. Blank or zero denominators display not available. Financial inputs are manual device-local records and included in PDF campaign reporting.
- **Content quality:** includes a hashtag-strategy check; the score is an advisory readiness checklist.

All modules remain frontend-only. Run `npm test` for the automated workflow/logic tests. Actual API authentication, provider permissions, deployment, and visual cross-browser QA remain to be completed.
