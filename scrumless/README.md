## Scrumless — Async Standup (No-Meeting) App

Scrumless helps teams replace daily standup meetings with fast, asynchronous check-ins. It runs fully in the browser using localStorage — no server or database required.

### Features
- Create teams and add members
- Daily check-ins for the classic three questions: yesterday, today, blockers
- Mood indicator and optional comments
- Auto-generated daily summary (copyable in Markdown)
- Export/import data as JSON
- Lightweight history view

### Quick start
You can simply open `index.html` in a browser, or serve the folder locally:

```bash
cd /workspace/scrumless
python3 -m http.server 5173
# open http://localhost:5173 in your browser
```

### Why no backend?
This initial version is a portable prototype that runs anywhere with zero install and no credentials. It’s ideal to validate the async-standup workflow quickly.

### Roadmap
- Optional Slack webhook to post the daily summary
- Timeboxed windows and reminders
- Multi-user sync via simple backend (FastAPI + SQLite) or a serverless JSON store
- Rich attachments and threaded discussions on blockers
- Role-based permissions and SSO

### Data location
All data is stored in your browser’s `localStorage` under the key `scrumless:v1`.

### License
MIT

