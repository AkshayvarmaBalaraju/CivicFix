# CivicFix

CivicFix is a team project for reporting local problems and tracking who is responsible for resolving them. Residents, administrators and local authorities each have a separate dashboard.

## Follow a report

1. A resident reports a damaged road, attaches a photo and tracks the complaint in their dashboard.
2. An administrator assigns the complaint to an authority.
3. The assigned authority reviews the report and marks it resolved. The resident can check the updated status.

## Run locally

Install Node.js with npm and start a local MongoDB instance. From the repository root, run:

```sh
npm ci
npm start
```

Open [localhost:3000](http://localhost:3000). Register a resident account to try the reporting flow. The server seeds demonstration accounts on startup.

| Setting | Default |
| --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/civicfix` |
| `PORT` | `3000` |

Use sample data for local demonstrations. The seeded accounts and development session settings need to be replaced before public deployment.

## Explore the code

| Component | Implementation |
| --- | --- |
| [Server](server.js) | Express, session handling, MongoDB connection and static files |
| [Dashboards](public/) | HTML, CSS and browser JavaScript |
| [Routes](routes/) | Authentication, issue reporting, assignment and status updates |
| [Models](models/) | Mongoose schemas for users and issues |
| [Access checks](middleware/authMiddleware.js) | Role checks for protected routes |

Uploaded images are stored on local disk. MongoDB stores user and issue records.
