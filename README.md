# DevPrep — Code. Compete. Build. Together.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-Neon%20PostgreSQL%20%2F%20SQLite-4169E1?logo=postgresql&logoColor=white)
![OAuth](https://img.shields.io/badge/Auth-Google%20%26%20GitHub%20OAuth%202.0-4285F4)
![AI](https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=google&logoColor=white)

**DevPrep** is a full-stack student developer platform built with **React 19 + Vite 8** on the frontend and **Node.js + Neon PostgreSQL (with local SQLite fallback)** on the backend. It combines AI-guided learning roadmaps, AI mock interviews, DSA practice, cross-platform question revision tracking, contest tracking, an isolated multi-language coding playground, live hackathons/jobs, and hackathon team formation in one workspace.

---

## Table of Contents

- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Endpoints](#api-endpoints)
- [Getting Started](#getting-started)
- [Deployment (Vercel + Neon)](#deployment-vercel--neon)
- [Environment Variables](#environment-variables)
- [Security Highlights](#security-highlights)

---

## Core Features

### 1. Authentication, Profiles & Workspace
- **Email/Password Auth** with salted `crypto.scryptSync` password hashing and database-backed bearer sessions.
- **Google & GitHub OAuth 2.0** (server-side 3-legged authorization code flow, one-time CSRF `state` verification, automatic profile/avatar linking).
- **Clean Per-User Workspace**: Update bio, track, skills, social/portfolio links, coding platform handles, password, and Light/Dark theme.
- **Global Command Search (`⌘K` / `Ctrl+K`)**: Instant search across all 100 Coding Arena problems, live hackathons, jobs/internships, TeamForge squads, and AI Mock Interview, with autofill protection across all search bars.
- **PWA Ready**: Installable manifest (`public/manifest.webmanifest`), icons, and network-first service worker (`public/sw.js`).

### 2. SkillPath AI
- **Roadmap Builder (`/skillpath`)**:
  - Bilingual (**English & Hinglish**) conversational AI mentor powered by **Google Gemini** (with built-in fallback if no API key is configured).
  - Generates custom week-by-week learning roadmaps based on level, timeline, and goals.
  - Supports manual custom roadmap creation, adding modules, toggling completion, and deleting modules.
- **AI Mock Interview Studio (`/skillpath/ai-interview`)**:
  - Company-oriented practice hubs (unofficial practice patterns).
  - Supports **Technical, HR/Behavioral (STAR feedback), DSA Coding, System Design**, and **Resume-Based Interviews** (PDF upload with skills & project extraction and themed file picker).
  - **Text + Voice Mode** via browser `Web Speech API` (`SpeechRecognition` & `SpeechSynthesis`), evidence-based evaluation reports with printable PDF view, interactive prep plans, and performance history trend graph.
  - Legacy URL `/coding-arena/ai-interview` automatically redirects to `/skillpath/ai-interview`.

### 3. Coding Arena
- **Practice Problems (`/coding-arena/practice`)**:
  - 100 curated DSA problems with topic, difficulty, status filters, search, pagination, Daily Coding Challenge calendar, and Session Progress donut ring.
  - Split-screen IDE (Light & Dark mode) with live **JavaScript** (`node:vm` timeout sandbox) and **Python** (Paiza/Wandbox sandbox) test-case grading, saved per-problem **Notes**, **Submissions history**, and inline **Ask AI** tutor.
- **Cross-Platform Question Revision Tracker**:
  - Track problems across **LeetCode, GeeksforGeeks, Codeforces, CodeChef, HackerRank, InterviewBit, AtCoder**, or **Other**, with links, difficulty, tags, notes, and **`Need Revision`** / **`Revised`** filtering.
- **Contests (`/coding-arena/contests`)**:
  - **Upcoming, Live, and Past** contest dashboards (deterministic official schedule + optional CLIST API integration), join-click tracking, self-reported result logging, KPIs, and rating progression chart.
- **Coding Playground (`/coding-arena/playground`)**:
  - Multi-file code editor with Light/Dark theme synced to global theme (toggleable independently).
  - Isolated execution for **C, C++, Java, Python, and JavaScript** via **Paiza.io** / **Wandbox** sandboxes with custom `stdin`, Compile vs Runtime error separation, saved programs, version history/restore, Daily Challenges, and collapsible AI Assistant.

### 4. Opportunities & TeamForge
- **Opportunities (`/opportunities`)**: **Hackathons** and **Jobs & Internships** tabs synced from live feeds (**Unstop**, **Remotive**, **Arbeitnow**, **Jobicy**) with search, category filters, bookmarks, details modal, and **Post Custom Opportunity**.
- **TeamForge (`/teamforge`)**:
  - **Team Listings** (discover open squads), **Your Teams** (create, edit, manage squads), and **Team Invites** (send/accept/decline invites and opt-in recommendations).
  - Full join-request workflow: request to join -> owner accepts/rejects -> live notifications and squad slot updates.

### 5. Analytics, Bookmarks & Notifications
- **My Progress (`/progress`)**: Timestamp-driven active streak, 7-day activity chart, topic mastery bars, team/interview stats, and SkillPath summary.
- **Saved (`/saved`) & Notifications (`/notifications`)**: Unified bookmarks and notifications (`Mark Read`, `Delete`, `Clear All`). Sidebar count badges automatically hide when zero.

---

## Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | **React 19**, **React Router 7**, **Vite 8** (Rolldown bundler, lazy-loaded routes & datasets), Responsive CSS3 (Light & Dark mode) |
| **Fonts & APIs** | Google Fonts (`Inter`, `Plus Jakarta Sans`), Web Speech API (`SpeechRecognition` / `SpeechSynthesis`), `localStorage`, Fetch API |
| **Backend Runtime** | **Node.js `>=22.0.0`** (`node:http`, `node:crypto`, `node:vm`, `node:fs`, `node:path`, `node:zlib`, native `fetch`) |
| **Database** | **Neon PostgreSQL** (`pg`) when `DATABASE_URL` is set; local **SQLite** (`node:sqlite`) fallback when unset |
| **AI & Auth** | Google Gemini REST API (`v1beta`), Google OAuth 2.0, GitHub OAuth 2.0 |
| **Code Execution** | Isolated JS `node:vm` sandbox + **Paiza.io** & **Wandbox** external execution sandboxes |
| **Live Data Feeds** | Unstop (Hackathons & Internships), Remotive, Arbeitnow, Jobicy, CLIST API (optional) |
| **Hosting** | **Vercel** (`vite` static output in `dist/` + serverless Node API in `api/index.js`) |

---

## Project Structure

```text
├── server.js               # HTTP server, REST APIs, OAuth handlers, AI proxy, live feed sync, sandbox runner
├── db.js                   # Dual-mode DB wrapper (Neon PostgreSQL when DATABASE_URL is set, SQLite fallback locally)
├── db-postgres.js          # Pooled pg adapter for Neon PostgreSQL
├── interview-service.js    # Mock interview engine, PDF resume parser, evaluation, reports & prep plan service
├── api/index.js            # Vercel serverless function entrypoint
├── index.html              # Vite SPA entry HTML
├── vite.config.mjs         # Vite 8 config (virtual dataset modules, React plugin, dev proxy, code splitting)
├── src/                    # React 19 frontend
│   ├── App.jsx             # Routes (lazy-loaded views) & protected shell
│   ├── main.jsx            # Entry point & service worker registration
│   ├── components/         # Shared UI (sidebar, topbar, modals, search input, AI bubble, loading screen)
│   ├── context/            # AppContext (auth, bootstrap, theme, workspace state, lazy dataset loaders)
│   ├── lib/                # API client, constants, routes, formatters, AI client, dataset loaders
│   ├── styles/styles.css   # Complete light/dark & responsive stylesheet
│   └── views/              # Page views (Home, Login, Dashboard, SkillPath, Arena, Opportunities, TeamForge, etc.)
├── public/                 # Static PWA assets copied verbatim to dist/ (favicon, icons, manifest, sw.js)
├── arena-problems.js       # 100 curated DSA problems dataset (single source of truth for Vite & Node)
├── opportunities-data.js   # Offline fallback dataset for opportunities
├── schema.postgres.sql     # PostgreSQL schema for Neon (30 tables)
├── scripts/
│   └── export-sqlite-to-postgres.js
├── vercel.json             # Vercel Vite build, rewrites & security headers
├── .env.example            # Environment variable template
├── .gitignore              # Keeps .env, dist/, SQLite DB files & uploaded resumes private
├── DEPLOY_VERCEL_NEON.md   # Vercel + Neon PostgreSQL deployment guide
└── README.md               # Project documentation
```

---

## Database Schema

DevPrep initializes its schema automatically (`schema.postgres.sql` with **30 tables** on PostgreSQL, and matching migrations in `db.js` for local SQLite):

- **Auth & User Profile:** `users`, `sessions`, `notifications`
- **Coding Arena & Tracker:** `arena_submissions`, `arena_stars`, `arena_notes`, `custom_problems`
- **Roadmaps & Bookmarks:** `skillpath_roadmaps`, `saved_opportunities`, `custom_opportunities`
- **TeamForge:** `teamforge_listings`, `teamforge_requests`, `teamforge_invites`
- **Contests:** `contests`, `user_contest_tracking`, `user_contest_results`, `contest_rating_history`
- **Coding Playground:** `playground_programs`, `playground_versions`, `playground_challenge_progress`
- **AI Mock Interview:** `resume_documents`, `interview_configs`, `interview_sessions`, `interview_questions`, `interview_answers`, `interview_evaluations`, `interview_reports`, `preparation_plans`, `user_interview_progress`

---

## API Endpoints

<details>
<summary><strong>Click to expand REST API reference</strong></summary>

| Group | Endpoints |
| :--- | :--- |
| **Health & Bootstrap** | `GET /api/health`, `GET /api/bootstrap` |
| **Authentication & OAuth** | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `POST /api/auth/change-password`, `POST /api/account/reset`, `GET /api/auth/providers`, `GET /api/auth/google`, `GET /api/auth/google/callback`, `GET /api/auth/github`, `GET /api/auth/github/callback` |
| **Profile & Settings** | `PUT /api/profile`, `PUT /api/settings` |
| **AI Mentor & SkillPath** | `POST /api/devprep-ai`, `PUT /api/skillpath` |
| **Coding Arena & Tracker** | `POST /api/arena/submit`, `POST /api/arena/star`, `PUT /api/arena/notes`, `POST /api/arena/tracker`, `PUT /api/arena/tracker/:id`, `DELETE /api/arena/tracker/:id` |
| **Contests** | `GET /api/contests`, `POST /api/contests/sync`, `POST /api/contests/custom`, `POST /api/contests/join`, `POST /api/contests/results`, `DELETE /api/contests/results/:id` |
| **Coding Playground** | `GET /api/playground/workspace`, `POST /api/playground/execute`, `POST /api/playground/run-tests`, `POST /api/playground/programs`, `PUT /api/playground/programs/:id`, `DELETE /api/playground/programs/:id`, `GET /api/playground/programs/:id/versions` |
| **AI Mock Interview** | `GET /api/interview/dashboard`, `PUT /api/interview/company/progress`, `PUT /api/interview/preferences`, `PUT /api/interview/prep-plan`, `POST /api/interview/resumes`, `DELETE /api/interview/resumes/:id`, `POST /api/interview/sessions`, `/api/interview/sessions/:id/...` |
| **Opportunities & Saved** | `GET /api/opportunities/live`, `POST /api/opportunities/custom`, `DELETE /api/opportunities/custom/:id`, `POST /api/saved/toggle` |
| **TeamForge** | `POST /api/teamforge`, `PUT /api/teamforge/:id`, `DELETE /api/teamforge/:id`, `POST /api/teamforge/:id/apply`, `POST /api/teamforge/:id/requests/:reqId/decision`, `GET /api/teamforge/invites`, `POST /api/teamforge/invites/:id/respond` |
| **Notifications** | `POST /api/notifications/read-all`, `PATCH /api/notifications/:id/read`, `DELETE /api/notifications/:id`, `DELETE /api/notifications` |

</details>

---

## Getting Started

### Prerequisites
- **Node.js `v22.0.0` or higher** (Node `v22.5+` / `v24` recommended if using local SQLite fallback via `node:sqlite`).

### Install & Build

```bash
npm install
npm run build
```

### Run Locally

1. **Create `.env` from template (optional for SQLite; required for Neon, Gemini AI, and OAuth)**
   ```bash
   cp .env.example .env
   ```

2. **Production preview (serves `dist/` + `/api/*` from one Node server on port `4173`)**
   ```bash
   npm run build
   npm start
   ```
   Open `http://localhost:4173`.

3. **Development mode with Vite HMR (two terminals)**
   ```bash
   # Terminal 1 — Backend API (port 4173)
   npm run dev:server

   # Terminal 2 — Vite dev server (port 5173, proxies /api -> 4173)
   npm run dev
   ```
   Open `http://localhost:5173`.

### Useful Scripts

| Script | Description |
| :--- | :--- |
| `npm run build` | Syntax-checks all backend `.js` files and builds the React bundle into `dist/` |
| `npm start` | Starts the Node.js server (`server.js`), serving `dist/` and `/api/*` |
| `npm run dev` | Starts Vite dev server with HMR and `/api` proxy |
| `npm run dev:server` | Starts the Node.js API server for local Vite development |
| `npm run preview` | Previews the built `dist/` bundle via Vite |
| `npm run db:init:postgres` | Initializes the schema on the configured `DATABASE_URL` |
| `npm run db:export:postgres` | Exports local `devprep.db` SQLite data to `neon-data-import.sql` |

---

## Deployment (Vercel + Neon)

See [DEPLOY_VERCEL_NEON.md](DEPLOY_VERCEL_NEON.md) for the complete step-by-step guide. `vercel.json` is preconfigured to:
- Build the Vite frontend into `dist/` (`npm run build`)
- Rewrite all SPA routes (including `/skillpath/*` and `/coding-arena/*`) to `/index.html`
- Forward `/api/*` to the serverless handler at `api/index.js`
- Apply security headers (CSP, `X-Frame-Options: DENY`, `HSTS`, `Permissions-Policy`) and immutable caching on `/assets/*`

---

## Environment Variables

See `.env.example` for the full template:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | Server port (defaults to `4173`) |
| `DATABASE_URL` | Optional (Recommended for Prod) | Pooled Neon PostgreSQL connection string; falls back to local `devprep.db` SQLite when unset |
| `GEMINI_API_KEY` | Optional | Enables live Google Gemini AI responses across SkillPath AI, Mentor, Playground Assistant & Mock Interviews |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Enables Google OAuth 2.0 sign-in (Callback: `<origin>/api/auth/google/callback`) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Optional | Enables GitHub OAuth 2.0 sign-in (Callback: `<origin>/api/auth/github/callback`) |
| `APP_BASE_URL` | Optional | Base origin override when running behind HTTPS or a custom domain |
| `CLIST_USERNAME` / `CLIST_API_KEY` | Optional | Optional live contest sync enhancement from CLIST API |
| `PAIZA_API_KEY` | Optional | Optional Paiza sandbox API key (defaults to `guest` with Wandbox fallback) |

---

## Security Highlights

- **Password Security**: Salted `crypto.scryptSync` derivation with `crypto.timingSafeEqual` verification.
- **Secret Isolation**: Database credentials, OAuth client secrets, and AI API keys stay strictly on the backend (`.env` is gitignored).
- **CSRF Protection**: OAuth flows verify single-use 24-byte random `state` tokens with a 10-minute expiry.
- **Authorization**: Protected endpoints authenticate bearer tokens via DB-backed `sessions` and scope records strictly by `user_id`.
- **Sandboxed Code Execution**: Multi-language user code executes inside isolated third-party sandboxes (**Paiza.io** / **Wandbox**) and bounded `node:vm` timeouts — never directly on the host shell.
- **Upload Validation**: PDF resume uploads validate PDF magic bytes (`%PDF-`) and enforce a 5 MB file limit.
- **Security Headers & CSP**: Strict Content Security Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `HSTS` configured in `vercel.json`.
