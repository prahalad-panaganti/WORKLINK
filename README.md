# WorkLink — Java full-stack edition

**Angular 19** (frontend) + **Spring Boot 3 / Java 21** (backend) + **Spring Data JPA / Hibernate** + **H2 or MySQL**.

## Run it

```bash
# 1. Backend  (needs JDK 21 + Maven)            -> http://localhost:8080
cd backend
mvn spring-boot:run

# 2. Frontend (needs Node 20+)                  -> http://localhost:4200
cd frontend
npm install
npm start
```

Open http://localhost:4200. Demo providers are created on first start (password for all: `password123`).
With no email configured, the **6-digit login code is printed in the backend console**.

**One-server mode:** `cd frontend && npm run build` writes the app into `backend/src/main/resources/static`
(a pre-built copy is already there), then `mvn spring-boot:run` serves everything on http://localhost:8080.

Optional settings: see `.env.example` (`ADMIN_KEY` unlocks `/admin`).

## Project layout

```
backend/   pom.xml
  src/main/java/com/worklink/
    config/      SecurityConfig, WebConfig
    security/    JwtService, JwtAuthFilter, AdminGuard, AuthUser
    model/       JPA entities (User, Provider, Booking, Review, Complaint, ...)
    repo/        Spring Data repositories
    service/     business rules (Auth, Provider, Booking, Review, Complaint, Verification, QuizBank, QueryService)
    web/         REST controllers (same /api/... URLs as before)
    scheduler/   BookingScheduler  (auto-reject after 5 min)
    seed/        DemoDataSeeder
frontend/  Angular standalone components, router, guards, interceptor
```

## Install it on a phone (PWA)

WorkLink is an installable web app: the logo in `branding/` is used as the app icon.
Files involved: `frontend/public/manifest.webmanifest`, `frontend/public/sw.js`, `frontend/public/icons/*`.

1. Deploy it on an HTTPS host (see below) — phones only offer "Install" on HTTPS.
2. Open the live link on the phone:
   - **Android (Chrome):** menu ⋮ → **Install app** / **Add to Home screen**
   - **iPhone (Safari):** Share → **Add to Home Screen**
3. The WorkLink logo now appears on the home screen and opens the app full-screen.

## Deploy on Render

1. Push this folder to GitHub (the `Dockerfile` in the root builds Angular + Spring Boot together).
2. render.com → **New → Web Service** → pick the repo → **Language: Docker** → Free instance.
3. Environment variables: `JWT_SECRET` (any long random text), `ADMIN_KEY` (your admin password).
4. Deploy. Your live link is `https://<name>.onrender.com`.

Note: the free plan has no permanent disk, so the default H2 database resets when the service restarts
(60 demo providers are re-created automatically). For permanent data use a hosted MySQL and set
`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` plus `SPRING_PROFILES_ACTIVE=mysql`.

### Opening the app without Render's "waking up" page

Render's free plan puts a service to sleep after ~15 min without visitors; the next browser visit then shows Render's loading page.
This project avoids that in three layers:

1. **Keep-alive** - `KeepAliveScheduler` calls the app's own `/api/health` every 10 minutes (Render provides `RENDER_EXTERNAL_URL`
   automatically), so the service stays awake. Disable with `KEEP_ALIVE=false`.
2. **Instant open** - `frontend/public/sw.js` stores the whole app on the phone. Once the app has been opened (or installed) once,
   it starts straight from the phone and never waits on Render. A small "Connecting to server" banner shows only if the server is slow.
3. **Wake-up ping + retries** - the app calls `/api/health` the moment it opens and retries data requests while the server starts.

Best experience: open the live link once, then **Add to Home Screen / Install app**, and always launch it from that icon.
(For a guaranteed always-on server, switch the Render service to a paid instance type.)

## Send login codes by email (Brevo)

1. Create a free account at brevo.com, add and verify your sender email (Senders, Domains & Dedicated IPs → Senders).
2. SMTP & API → **API keys** → generate a key.
3. On Render → your service → **Environment**, add `BREVO_API_KEY` and `MAIL_FROM` (the verified sender email). Save; Render redeploys.
Free plan: 300 emails/day. Without these variables the code is printed in the server logs.
