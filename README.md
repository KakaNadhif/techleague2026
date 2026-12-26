# SOCIALFLOW AI — Enterprise Social Media Operations Agent

Autonomous multi-agent AI system for enterprise social media operations: **Enterprise Profile → Web Research → 7-Day Strategy & Campaigns → Content Production (Carousel / Single Image / Reels) → Deterministic & Semantic QC → Human-in-the-Loop Approval → Idempotent Instagram Publishing → Analytics & Feedback Loop**.

Built for **Tech League 2026 — Software Development Competition** (*"Agentic Era: Human-AI Collaboration in the Digital Economy"*).

---

## Key Features

- **Autonomous Multi-Agent Pipeline**: Research Agent (Tavily web search + fact extraction), Strategy & Planner Agent (7-day calendar & campaign planner), Designer Agent (deterministic HTML5/CSS3 rendering via Headless Chromium), Reels Pipeline (Scriptwriter, `edge-tts` voiceover, Pexels/Pixabay B-roll, MoviePy composition), Semantic & DOM QC, and Publisher Agent.
- **Human-in-the-Loop Approval Gates**: Explicit approval checkpoints for content strategy items, generated talent poses, and scheduled Instagram publications with role-based session tracking (`admin`, `approver`, `editor`) and full `AuditLog` traceability.
- **Campaign & Strategy Management**: Create targeted campaigns with date ranges/objectives, generate calendar items, and track campaign performance breakdown.
- **Autopilot Scheduler**: Background scheduler for daily research, weekly strategy generation, automated production of approved items, scheduled publishing with idempotency (`dedupe_key` + atomic claim), and periodic Instagram metrics ingestion.
- **Session Login & 1-Click Demo Access**: Built-in login page with stateless HMAC-SHA256 Bearer session tokens and 1-click demo login so reviewers/judges can test all features without manually configuring `X-API-Key`.

---

## Tech Stack

- **Backend**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Alembic, SQLite
- **AI & Search**: Groq API (`openai/gpt-oss-120b` + fallback `openai/gpt-oss-20b`), Tavily Search API
- **Visual & Video Production**: Playwright (Headless Chromium), Jinja2 HTML5/CSS3 templates, Pillow, `edge-tts`, MoviePy 2.2.1 + FFmpeg, Pexels/Pixabay B-roll, Cloudinary hosting
- **Frontend**: React 19, Vite, Tailwind CSS, Lucide Icons
- **CI/CD & Testing**: Pytest, Ruff, Oxlint, GitHub Actions

---

## System Prerequisites

- **Python** 3.11 or 3.12 (3.13 also supported for core API/tests)
- **Node.js** 20+ and `npm`
- **FFmpeg** (required by MoviePy for Reels video rendering)
- **Chromium** (installed via `playwright install chromium` for Carousel/Single Image HTML-to-PNG rendering & DOM QC)

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and configure the required keys:

| Variable | Description | Required |
|---|---|---|
| `GROQ_API_KEY` | Groq LLM API key for planning, research synthesis, and scripts | Yes (for generation) |
| `TAVILY_API_KEY` | Tavily API key for verified web research | Yes (for research) |
| `GTNIC_API_KEY` | Server secret for API key auth & session token signing (required in `production`) | Yes (in production) |
| `AUTH_SECRET` | Optional dedicated HMAC secret for signing session tokens (falls back to `GTNIC_API_KEY`) | No |
| `DEMO_LOGIN_ENABLED` | Enable 1-click demo login & built-in demo accounts (`true` by default) | No |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins (wildcard `*` rejected) | Yes (in production) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Public media hosting for Instagram Graph API | For publishing |
| `IG_USER_ID`, `IG_ACCESS_TOKEN` | Instagram Graph API credentials | For publishing |
| `PEXELS_API_KEY` / `PIXABAY_API_KEY` | Stock B-roll video sources for Reels | For Reels |
| `SCHEDULER_ENABLED` | Set `true` to enable background autopilot scheduler | No (`false` default) |

---

## Getting Started

### 1. Backend Setup

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
# source .venv/bin/activate

python -m pip install -r requirements.txt
playwright install chromium
cp .env.example .env
uvicorn src.api:app --reload
```

Backend runs at `http://localhost:8000` (API docs at `http://localhost:8000/docs`).

### 2. Frontend Setup

```bash
cd frontend
npm ci
npm run dev
```

Frontend runs at `http://localhost:5173` (proxying `/api` to `http://localhost:8000`).

---

## Usage Example

1. Open `http://localhost:5173` (or the live deployment URL).
2. On the **Login** screen, click **"Masuk sebagai Akun Demo (admin)"** (or sign in with `demo` / `demo123`).
3. Configure your business profile in **Brand & Aset** and **Profil Enterprise**.
4. Go to **Kalender Strategi** to create a campaign or generate a 7-day content plan, then approve items (**Human-in-the-Loop**).
5. Trigger content production (**Buat Konten** or **Pusat Otomatisasi**), inspect QC & preview slides/video, and approve for scheduled or immediate Instagram publishing.

### API Usage Example (Programmatic / Session Token)

```bash
# 1. Obtain a demo session token
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/demo \
  -H "Content-Type: application/json" \
  -d '{"role":"admin"}' | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Fetch enterprise profile using Bearer token
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/enterprise/profile
```

---

## Demo Credentials

For jury evaluation and smoke testing on the web UI:

| Role | Username | Password | Capabilities |
|---|---|---|---|
| **Admin** | `demo` | `demo123` | Full access (Brand, Strategy, Production, Approval, Publish, Automation) |
| **Approver** | `approver` | `approver123` | Review & Human-in-the-Loop approval workflow |
| **Editor** | `editor` | `editor123` | Strategy, content generation, and asset management |

A **1-click Demo Login** button is also available directly on the Login page.

---

## License & Acknowledgments

- **Team**: Ketangguhan (SMK Telkom Sidoarjo) — Raka Satriyo Mukti, Rangga Joshua Maindra, Joshua Maximillian Wijaya.
- **License**: Proprietary / Competition Submission (Tech League 2026 — GDGoC IPB University).
- **Acknowledgments**: Built with FastAPI, React, Tailwind CSS, SQLAlchemy, Playwright, MoviePy, `edge-tts`, Groq, Tavily, Pexels, and Cloudinary.
