# Testing checklist

## Automated testing
From project root after npm run setup:
- `npm test` runs backend API integration tests, frontend unit/DOM tests, and a React-to-Express integration test against a real HTTP server.
- `npm run build` verifies the production React build.

## Manual verification
1. Start the project, open http://localhost:5000, create a test account.
2. Content Studio: select Instagram and Facebook sandbox channels, enter a title/caption and media. Save draft; refresh; sign out; sign in from a private window. Expect the same record.
3. Change the title, save and check that the updated record remains after signing in again.
4. Upload a supported PNG/JPEG/video of up to 8 MB. Expect previews from a server URL. Try a renamed text file and expect a validation error.
5. Smart Calendar: schedule a sandbox post for two minutes from now. Close the browser but keep the server running. Sign in after the time; expect Published in the sandbox and one event from GET /api/publication-events. Disconnect a selected sandbox account before another scheduled post is due; expect Failed.
6. Create a campaign, link a draft or published sandbox post, set budget/spend/conversions/revenue, export PDF. Check progress and ROI.
7. Inbox: mark an example message read, save a sandbox reply, refresh.
8. Analytics: view labelled sample trends, Best Time heatmap and rule-based Copilot suggestions.
9. Toggle light/dark; resize to phone dimensions; check navigation.
10. Create a second user and confirm neither the first user's posts nor media are accessible. Attempt to access /api/posts without a session; expect HTTP 401.

## API testing in Postman
Import `backend/RovaWare-Sandbox.postman_collection.json`. Start the server and execute the collection in order. Postman maintains the session cookie automatically. Collection variables hold baseUrl and the created test post ID. The tests use generated example email addresses, never your personal password. Clear the test account data only in a disposable local environment.

## Database verification
Configure MongoDB in backend/.env, start the app, verify storage=mongodb from GET /api/health, register a test account, save a draft and restart server. Verify the record is still available after login. MongoDB-specific integration tests can be run on a separate, authorized database with TEST_MONGODB_URI configured; the included backend test uses a new test database. The local file persistence integration test and React-to-Express test are independent of MongoDB credentials.

## Honest submission status
The local API, persistence, and scheduling worker are real; the five external social services, team invitations, and analytics are simulated. Real platform OAuth and publishing have not been implemented/tested. A reviewer should view the sandbox label and not be told that posts have been sent to external services. The source is ready to upload; public deployment and GitHub URL are not included.

## Verification performed on the delivered source
- Backend HTTP integration with isolated persistent file storage passed, including restart, authenticated access control and sandbox scheduling.
- React-to-Express integration passed: register in the React UI, create a draft over HTTP, sign out, sign in in a fresh session and confirm the saved draft.
- A production Express start served the compiled React HTML and responded healthy at /api/health.
- MongoDB adapter is included, but local MongoDB could not start in the verification environment. Run the MongoDB-specific check on your own local or Atlas instance before claiming MongoDB verification.
- Full visual browser QA was unavailable in the verification environment; use the manual checklist on your laptop. Automated React DOM tests are included.
- Final root npm test: 25 tests passed (1 backend integration, 4 frontend unit, 20 Vitest including the real HTTP React integration). Final npm run build succeeded.
