# Erasquest · Las Palmas

**A mobile web app that helps Erasmus and international students in Las Palmas de Gran Canaria find someone to go with**: a beach walk, a surf lesson, a night out, a day trip. Students post a plan, others join, and a private chat opens once they're confirmed.

Built in November and December 2026 as a university project (Digital Business, ULPGC) and run as a live pilot with real students in Las Palmas. Built with AI coding agents (Claude Code): the team set the requirements, tested the releases and reviewed and merged each change.

> Independent student project. Not affiliated with ESN, ULPGC or any other organisation. Example profiles and plans in the demo are fictional and labelled "Example".

<p>
  <img src="docs/screenshots/explore.jpg" width="200" alt="Explore: plans by students">
  <img src="docs/screenshots/plan.jpg" width="200" alt="A plan with join button and meeting area">
  <img src="docs/screenshots/chat.jpg" width="200" alt="Plan chat for confirmed participants">
  <img src="docs/screenshots/events.jpg" width="200" alt="Upcoming events with source and price">
</p>
<p>
  <img src="docs/screenshots/marketplace.jpg" width="200" alt="Student marketplace">
  <img src="docs/screenshots/tour.jpg" width="200" alt="Welcome tour">
  <img src="docs/screenshots/desktop.jpg" width="412" alt="Desktop layout">
</p>

## What it does

- **Plans by students**: create a plan in a few taps (exact time, part of the day or "to be agreed"), join directly or ask to join, group size enforced on the server.
- **Plan chat and meeting point**: only confirmed participants can read the chat and see the exact meeting point; everyone else sees the neighbourhood.
- **Events**: real events in Las Palmas with their source, the date they were checked and the price as published (unknown prices stay unknown), plus "looking for company" groups.
- **Buddies, Marketplace, City Guide**: connect with other students, sell or give away things (fair ticket resale: never above the price paid), ask questions, official links for settling in.
- **Installable app (PWA)**: add to the home screen on iPhone and Android, works like an app, sends push notifications.
- **English and Spanish** interface, mobile first, with a desktop layout.

## Automations

| What runs by itself | How |
| --- | --- |
| Push notifications | Web Push (VAPID) when someone joins, accepts, invites, changes or cancels a plan, or writes in a chat. Busy chats are throttled. Keys are generated on first start and stored in the database |
| Plan reminders | A background job checks every 5 minutes and sends each participant one reminder about an hour before a plan starts |
| Transactional email | Welcome email with confirmation link, password reset and optional news with a signed one-click unsubscribe link, sent through the Brevo HTTP API (the host blocks SMTP), Resend as an alternative |
| Event import | Events are kept as a curated data file with source and check date; an idempotent import runs at every start-up and updates only the event's own fields, never students' groups or chats |
| Team alerts | When a student reports content, the team gets an email (no names, no message text) pointing to the team inbox |
| Team inbox | Reports and feedback with review status, visitor and sign-up funnel numbers counted in our own database (no outside trackers, team accounts left out), one-click database backup download |
| Clean-up | Every 6 hours: expired guest accounts are erased, old sessions and reset tokens deleted |
| Example content | Example plans are re-created with fresh dates when they expire, so the demo never looks empty |
| Tests | 71 API tests against a real server and database (`npm test`) and Playwright browser journeys on phone and desktop sizes |

## Tech stack

Node.js 22 · Express · SQLite (built-in `node:sqlite`) · React 18 + Vite · Leaflet / OpenStreetMap · Web Push · Brevo API · Docker · Railway · Playwright

## Live demo

The pilot ran at https://erasquest.up.railway.app. It runs on a free hosting plan, so it may be asleep (first load takes a moment) or offline. The screenshots above and the steps below show the app without it.

## Run it locally

Requires Node.js 22.13 or newer (uses the built-in `node:sqlite` module).

```bash
npm install
npm run build      # builds the React frontend into dist/
npm start          # serves app + API on http://localhost:3000
```

For development with hot reload: `npm run dev` (frontend on http://localhost:5173, API on 3000).

## Test it

```bash
npm test                 # 71 API tests with separate accounts against a real server + database
npm start & npm run test:browser   # 3 browser users on phone-sized screens, full journey
npm run check:i18n       # lists any interface sentence that has no Spanish translation
```

### How to demo with two people

1. Open the app in two different browsers (or one normal + one private window).
2. Window 1: create an account, create a plan (e.g. Museum visit, group size 2).
3. Window 2: create a second account, find the plan in Explore, tap **Ask to join**.
4. Window 1: open the plan, **Accept**. Window 2 updates within about 10 seconds to **Confirmed**.
5. Both: **Open chat**, agree on the meeting point. Messages appear within about 3 seconds.

You can also log in as a fictional sample persona from the welcome screen (e.g. accept requests as "Lena").

## How it works

| Part | Choice | Why |
| --- | --- | --- |
| Frontend | React (Vite), mobile-first, hash routing | Works in any phone browser from one link |
| Backend | Node.js + Express | All rules (capacity, who may chat, who may manage) are checked here, not only hidden in the UI |
| Database | SQLite file (`DB_PATH`) | Real persistence with zero setup; can move to Postgres later |
| Login | Optional. Visitors open straight into the app as a guest (their own temporary account, hidden from other students, erased after `GUEST_DAYS`, default 7). "Save my account" adds email + password (scrypt hash) and keeps everything. Session = http-only cookie, 30 days | Anyone (e.g. a lecturer) can try everything from one link; permissions stay per person; no secrets in the browser |
| First visit | Four-step welcome tour (what it is for, benefits, how to use it), reopen with "How it works" | Explains the app from a new student's point of view |
| Email | Welcome email with confirm link, password reset, optional news with one-click unsubscribe, sent over HTTPS through Brevo or Resend | The badge says "Email confirmed" and explains it only proves the person received the email, not that they are a student |
| Notifications | Stored on the server as the kind of event (request, accept, cancel, change...) and written out in each person's language | Updates show in My Plans with unread badges; unread chat messages show on each plan |
| Languages | English and Spanish; `t('key')` for short labels, `tx('English sentence')` for longer text, Spanish in `src/i18n.es.js` | Switch in Welcome and Profile. The Spanish text was drafted with AI and still needs review by a native speaker |
| Live updates | The screen asks the server for changes every 3 s (chat) to 30 s (lists) | Simple and reliable; no extra service |
| Capacity | Every accept runs in a database transaction that recounts places | Two accepts at the same moment cannot overfill a group |
| Time | Stored in UTC, shown in the city time zone (`Atlantic/Canary`) | Correct for every visitor and across daylight-saving changes |
| Cities | `cities` table with time zone and approximate areas | Adding a city is data, not a rewrite |
| Matching | Plain rules: same city + same activity type + overlapping time slots + compatible budget; shared languages mentioned | Explainable; no scores, no "AI" claims |
| Marketplace | Sell, give away, "looking for" and event tickets; one private conversation per seller and interested person | No payments in the app; safety notes on every listing; sold items leave the list |
| Ticket resale | Seller states the price they paid; the asking price can't be higher | Our own fair-resale rule. The app tells buyers to check the organiser allows passing tickets on |
| Feedback | Feedback box in Profile and the City Guide; read with `GET /api/admin/feedback` and the `x-admin-token` header (`ADMIN_TOKEN`) | Goes to the project team only |
| Interns | "Intern / trainee (not studying here)" role with company instead of university | For people on internships in Las Palmas |
| Joining | Organiser picks "people ask, you accept" or "anyone can join directly" | Open plans skip the wait; the organiser can still remove someone |
| Map | Leaflet with OpenStreetMap tiles (no API key); Google Maps embed and links on plan and event pages; list or map view in Explore | Pins sit at the neighbourhood centre, never the exact meeting point |
| Calendar | My Plans can show a week strip and a day timetable | Plans and events you joined, side by side when they overlap |
| Tips | Students post recommendations, like and save them (City Guide) | Saves are private; blocked people's tips are hidden |
| Event chat | Group chat for everyone who joins an event's group | Leaving the group removes access |
| Pictures | Profile and listing photos are cropped and resized in the browser and only shown to logged-in users | Sample personas use drawn CC0 avatars (DiceBear "Notionists"), never photos of real people. City photos come from Wikimedia Commons with credits in the app |

### Important rules the server enforces

- The organiser counts towards the group size (a size of 2 = one buddy).
- A person cannot request the same activity twice, or request their own.
- Accepting can never exceed capacity, including simultaneous accepts.
- Only the organiser can accept, decline, remove, edit or cancel.
- Only the organiser and accepted participants can read or post in the chat; leaving or being removed ends access.
- The exact meeting point is visible only to confirmed participants.
- Invitations are only possible to people who opted in (same wish, or "looking for company" for that event), and they must accept. Nobody is enrolled automatically.
- Event registration is never handled in the app. Joining a "going together" group is clearly not a booking.
- Blocking hides both people from each other everywhere. Reports are stored (`GET /api/admin/reports` with header `x-admin-token: $ADMIN_TOKEN`).
- Account deletion removes profile, wishes, requests and messages, and cancels activities the person organised.
- Nearby discovery is off by default; when switched on, the phone works out the nearest neighbourhood locally and only the neighbourhood name is sent.

## Host it (needed for a shareable link)

Any host that runs a Node server and has a **persistent disk** works. Without a disk the database is lost on restart, so don't present such a deployment as persistent.

- **Render**: connect the GitHub repo, use `render.yaml` (Starter plan + 1 GB disk at `/var/data`).
- **Railway**: new project from the repo, add a Volume mounted at `/data`, set `DB_PATH=/data/sidequest.db`, build `npm ci && npm run build`, start `npm start`.
- **Fly.io / any Docker host**: use the `Dockerfile` and mount a volume at `/data`.

Environment variables: `APP_NAME`, `PORT`, `DB_PATH`, `DEMO_MODE` (`on` switches on guest access without an account; off by default in production), `ADMIN_TOKEN`, `NODE_ENV=production` (secure cookies, requires HTTPS), `AUTH_RATE_LIMIT` (sign-in attempts per IP per 10 min, default 100), `GUEST_DAYS` (days before a guest account is erased, default 7), `GUEST_RATE_LIMIT` (new guests per IP per hour, default 60). Guest access is part of demo mode: set `DEMO_MODE=on` on the host to keep it. `SECURITY_CONTACT` (mailto: or https: link for /.well-known/security.txt).

Email (optional): `BREVO_API_KEY` or `RESEND_API_KEY`, plus `EMAIL_FROM` and `PUBLIC_URL`. Brevo is used when both are set; it works with a single confirmed sender address, so no own domain is needed. `TEAM_ALERT_EMAIL` (comma-separated) gets an alert when a report comes in. Without an email provider the app works normally and emails are only written to the server log.

Push notifications: nothing to set up. The server creates its own VAPID key pair once and keeps it in the database; `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` can pin fixed keys instead.

### Railway, step by step

1. New Project, Deploy from GitHub repo, pick this repo. Railway finds the `Dockerfile`.
2. Right-click the service, Attach Volume, mount path `/data`.
3. Settings, Networking, Generate Domain. That URL is the shareable link.
4. Optional: add the email variables above under Variables.

## Data and demo content

- On first start the server creates the Las Palmas city record, the city guide and (if `DEMO_MODE` is not `off`) 13 example students (fictional, drawn avatars), example plans, three example events, marketplace listings and student tips. Example plans are re-created with fresh dates when they expire.
- Example content carries one small "Example" tag; the welcome tour and Profile > About say once that it is made up for the preview. Example events also say on their page that they are not real listings.
- Sample content is flagged `is_sample`/`is_demo` in the database and labelled in the UI. Users can hide it in Profile.
- `npm run seed -- --force` refreshes the city guide and sample content.

## City guide sources

Guide entries link to official pages instead of copying timetables, prices or medical guidance. Links were opened on 2026-11-06. Two could not be verified and are shown as placeholders or flagged: the interurban bus operator's website (did not load), and the content of ULPGC's "Becas y alojamiento" page (link found on the ULPGC homepage, page did not load). Student recommendations are an empty placeholder: none have been collected.

## Comparing with the WhatsApp process (protocol, no results yet)

Give each participant the same task, e.g. *"Find one person to visit a museum with on Thursday afternoon and agree where to meet."* Run it once in a WhatsApp group and once in the app (alternate the order between participants). Record:

| Measure | How |
| --- | --- |
| Completion time | Stopwatch from start to agreed meeting point |
| Steps | Count taps/messages needed |
| Successful coordination | Did they end with a person, time and public meeting point? (yes/no) |
| Willingness to use again | 1–5 rating after each method |

Report the real numbers, including where WhatsApp does better.

## Known limitations

- Student status is never verified. "Email confirmed" only means the person clicked the link.
- Live updates use polling (every 3 to 30 seconds), fine for a pilot, not for thousands of users.
- Single server process with SQLite. Scaling up would mean Postgres.
- The Spanish translation was drafted with AI. Text written by users is not translated.

## Project structure

```
server/   index.js  config.js  db.js (schema)  api.js (endpoints, rules, background jobs)  auth.js
          email.js (Brevo/Resend)  push.js (Web Push)  events-import.js  images.js  seed.js  time.js
shared/   catalog.js (categories, templates, languages, report reasons), photos.js (credits)
src/      App.jsx  components.jsx  i18n.js  i18n.es.js  util.js  styles.css  screens/*.jsx
test/     api.test.js (server)  *.browser.cjs (Playwright journeys)
scripts/  check-i18n.mjs  import-events.mjs
```
