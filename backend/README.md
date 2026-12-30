# Backend API
The default URL is http://localhost:5000/api. JSON responses use {data: ...}; errors use {message: ...}. Authenticate via POST /auth/register or POST /auth/login; keep the returned HttpOnly session cookie. Requests from the same origin do not need CORS. Other allowed browser origins must be explicitly listed in FRONTEND_ORIGIN.
| Method | Route | Purpose |
|---|---|---|
| GET | /health | Storage mode and sandbox status (public) |
| POST | /auth/register | {name,email,password}; create isolated workspace |
| POST | /auth/login | {email,password} |
| GET | /auth/session | Signed-in user |
| POST | /auth/logout | Revoke session |
| GET | /accounts | Five simulated provider channels |
| POST | /accounts/:id/connect | Simulated connection |
| DELETE | /accounts/:id | Disconnect simulated channel |
| GET, POST | /posts | List/create |
| PATCH, DELETE | /posts/:id | Edit/remove |
| GET, POST | /campaigns | List/create |
| PATCH, DELETE | /campaigns/:id | Edit/remove; posts retained |
| GET | /messages | Seeded inbound examples |
| PATCH | /messages/:id/read | Mark read |
| POST | /messages/:id/reply | {text}; save simulated reply |
| GET | /analytics | Labelled example analytics |
| GET, POST | /media | List and upload (multipart field file) |
| GET | /media/:id | Owner-only media bytes |
| POST | /captions/generate | Server templates |
| GET, PUT | /toolkit | Per-workspace UI settings |
| GET | /publication-events | Server-side sandbox scheduler outcomes |

All endpoints except health/register/login require an authenticated session. A post create example:
```json
{"title":"New Year launch","caption":"Discover the launch!","platforms":["instagram","facebook"],"status":"Draft","media":[]}
```
To schedule, PATCH a post with {"status":"Scheduled","scheduledAt":"2027-01-01T05:00:00.000Z"} using a future ISO UTC instant. To queue an immediate sandbox publication, use {"status":"Pending","publishIntent":"PublishNow"}. The timer changes status to Published only within the clearly labelled social sandbox; it is not a provider receipt. Disconnecting a selected account before execution causes Failed. No real platform secrets are included, and live provider operations have not been implemented.
