# Web Tracking Sera

Unified tracking backend + dashboard for `personal-portfolio-main` and future apps (food app, todo app).

## Features

- `POST /api/track/visit` records a visit and sends one email alert per new session
- `POST /api/track/event` records user interaction events
- `GET /api/stats/overview` provides summary stats and recent sessions
- `GET /api/stats/session/:sessionId` provides event timeline for one session
- `/` dashboard shows unique visitors, top events, and recent sessions
- `/session/:sessionId` shows what that visitor viewed/clicked

## Setup

1. Copy `.env.example` to `.env.local`
2. Fill Atlas and Resend credentials
3. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## API payloads

### Track visit

`POST /api/track/visit`

```json
{
  "appId": "personal-portfolio-main",
  "sessionId": "s_abc123",
  "visitorId": "v_abc123",
  "path": "/",
  "referrer": "",
  "timezone": "Asia/Kolkata",
  "screen": "1920x1080",
  "eventAt": "2026-04-16T10:00:00.000Z"
}
```

### Track event

`POST /api/track/event`

```json
{
  "appId": "personal-portfolio-main",
  "sessionId": "s_abc123",
  "visitorId": "v_abc123",
  "eventName": "resume_click",
  "path": "/",
  "metadata": {
    "source": "header"
  },
  "eventAt": "2026-04-16T10:05:00.000Z"
}
```

## Vercel deploy

1. Push this project to GitHub.
2. Import to Vercel.
3. Add all `.env.example` keys in Vercel Project Settings -> Environment Variables.
4. Deploy.
5. Set `VITE_TRACKING_API_BASE_URL` in the portfolio app to your deployed Vercel URL.
