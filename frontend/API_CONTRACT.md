# Frontend ↔ Express backend: proposed integration contract

Set `VITE_API_BASE_URL` to the actual API base. The API adapter in `src/api.js` uses JSON, sends cookies (credentials included), accepts a raw JSON value or `{ "data": ... }`, and reports non-2xx responses. Use HTTPS, restrict CORS to the deployed frontend origin, and enable credentials only where appropriate. If the team uses Bearer auth, implement its approved authentication flow in the adapter without embedding secrets.

## Routes

| Method | Route | Expected result |
|---|---|---|
| GET | /accounts | Array of supported account/channel records |
| POST | /accounts/:id/connect | Object with authorizationUrl for server-generated OAuth or updated account |
| DELETE | /accounts/:id | Disconnect account |
| GET | /posts | Array of post records |
| POST | /posts | Created post; accept Post payload |
| PATCH | /posts/:id | Updated post; accept Post payload |
| DELETE | /posts/:id | Success or 204 |
| POST | /media | multipart/form-data field file; return uploaded media record |
| GET | /messages | Array of messages/comments |
| PATCH | /messages/:id/read | Mark record read |
| POST | /messages/:id/reply | Body {text}; return saved reply |
| GET | /analytics | Aggregate totals, engagement rate/trend and platform breakdown |

## Example models

Account:
```json
{"id":"instagram","name":"Instagram","handle":"@rovaware","connected":true,"followers":12480}
```

Post (timestamps use ISO-8601 UTC, browser displays local time):
```json
{"id":"post-1","title":"Product launch","caption":"A new release","platforms":["instagram","facebook"],"status":"Scheduled","scheduledAt":"2027-01-01T05:00:00.000Z","createdAt":"2026-12-30T08:00:00.000Z","media":[{"id":"media-1","name":"launch.jpg","type":"image/jpeg","url":"https://your-backend.example/media/launch.jpg"}],"likes":0,"comments":0,"shares":0,"views":0}
```

Message:
```json
{"id":"message-1","name":"Example Client","platform":"facebook","type":"Message","body":"Hello!","receivedAt":"2026-12-30T08:00:00.000Z","unread":true,"replies":[{"text":"Thanks!","at":"2026-12-30T08:10:00.000Z"}]}
```

Analytics:
```json
{"followers":2000,"likes":300,"comments":20,"shares":15,"views":900,"engagementRate":4.8,"trend":[30,45,40,75,65,92],"byPlatform":[{"id":"instagram","followers":2000,"likes":300,"comments":20,"shares":15,"views":900}]}
```

Backend must validate platform-specific post requirements, ownership, OAuth scopes and scheduling. Enforce content type and file size validation server side. Use background scheduling for future publication, actual publication status updates from APIs, and safe error reporting. WhatsApp Business messaging is permission/template dependent; it is not equivalent to publishing public feed posts. Only expose supported operations; the demo interface illustrates workflows and does not claim platform approval.

## Before connecting to live backend
- Share API base URL and auth strategy.
- Share actual routes and example responses; update adapter and models if needed.
- Decide account IDs for multiple accounts per platform, and map each post to actual connected account IDs.
- Ensure OAuth callback and redirect URI are configured on the backend.
- Test create/read/update/delete, media upload, schedule and reply end-to-end using authorized test accounts.
- Test CORS and deployed environment variables.

## Version 2: Campaign Manager endpoints

| Method | Route | Expected result |
|---|---|---|
| GET | /campaigns | Array of campaigns |
| POST | /campaigns | Created campaign |
| PATCH | /campaigns/:id | Updated campaign |
| DELETE | /campaigns/:id | Success or 204; does not delete posts |

```json
{"id":"campaign-1","name":"New Product Launch","startDate":"2026-12-30","endDate":"2027-01-07","audience":"Small business owners","platforms":["instagram","facebook"],"postIds":["post-1","post-2"]}
```

The frontend calculates campaign progress as published linked posts divided by all linked posts, and sums likes, comments, shares and views from published linked posts. It derives status from start/end dates (inclusive). The backend must validate ownership and post references. Campaign endpoints are optional for the original shared backend; if unavailable in live mode, the Campaign Manager displays an explicit API-not-connected message rather than pretending to save data.

Smart Calendar rescheduling calls PATCH /posts/:id with `{ "scheduledAt": "ISO UTC timestamp", "status": "Scheduled" }`. The backend must update its scheduled job safely and check future date and ownership. Performance Copilot consumes the existing analytics and post response fields; no external AI credentials or API calls are required.

## Version 3: publishing state and toolkit
For live Publish Now requests, the frontend sends `status: "Pending", publishIntent: "PublishNow"`, not `Published`. Agree with the backend team whether that request is a POST or PATCH or a separate job endpoint and map in src/api.js. Only a confirmed provider outcome should result in Published; a database write or accepted publication job is Pending. Report Failed with an actionable backend error when appropriate. Schedule acceptance is not actual publication. Demo mode can simulate a published record and labels it as demo.

Brand Kit, reusable media metadata, notifications dismissal and approval records are browser-local convenience state. Actual cross-user approvals require backend identity, authorized reviewers, server-side validation, and persistent audit trails. Local review controls are not authorization or access control for a real deployment. The media API should store real files and return secure, authorized URLs; no provider secret or access token should enter the frontend bundle.

## Version 4: advanced integration
Optional **POST /captions/generate** accepts `{topic,audience,tone,goal,platform,hashtags}` and returns `[{style,caption,platform}]` (or wrapped data). The browser must never hold an AI service secret. If the endpoint is missing or invalid, the UI explicitly falls back to local templates.

Optional **GET /analytics** field `timingSamples` is an array of `{platform,publishedAt,views,likes,comments,shares}` or individual platform-specific post records. Each timestamp is ISO UTC and converted to local time. The UI groups by local weekday/hour, divides summed interactions by summed views and only ranks slots with 2+ measured records. This is a descriptive heuristic, not a prediction or universal posting-time rule.

Team membership, actual invites, role and audit enforcement require backend-authenticated endpoints and server validation. The local team UI does not send invites or grant access. Campaign financials (currency, budget, spend, revenue, conversions) are local manual inputs. For real shared ROI tracking, validate and persist these values by campaign ID on the backend and define attribution and currency conventions.
