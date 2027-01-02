# Auto Content Agent — Agen AI Otonom untuk Operasional Media Sosial Enterprise

Sistem *multi-agent* AI otonom untuk operasional media sosial perusahaan: **Profil Enterprise → Riset Web → Strategi 7 Hari & Kampanye → Produksi Konten (Carousel / Single Image / Reels) → Pemeriksaan Kualitas Deterministik & Semantik → Persetujuan Manusia (*Human-in-the-Loop*) → Publikasi Instagram Idempoten / Simulasi *Sandbox* → Analitik & Umpan Balik Adaptif**.

Dikembangkan untuk **Tech League 2026 — Cabang *Software Development*** (*"Agentic Era: Human-AI Collaboration in the Digital Economy"*).

---

## Fitur Utama

- **Pipeline *Multi-Agent* Otonom**: *Research Agent* (pencarian web Tavily & ekstraksi fakta), *Strategy & Planner Agent* (kalender 7 hari & perencana kampanye), *Designer Agent* (*rendering* HTML5/CSS3 deterministik melalui *Headless Chromium*), *Reels Pipeline* (*Scriptwriter*, *voiceover* `edge-tts`, *B-roll* Pexels/Pixabay, komposisi MoviePy), pemeriksaan kualitas Semantik & DOM, serta *Publisher Agent*.
- **Gerbang Kendali Manusia (*Human-in-the-Loop*)**: Titik persetujuan eksplisit pada item strategi (termasuk penanda *guardrail* untuk topik sensitif seperti harga/promo/klaim), aset pose hasil AI, dan publikasi Instagram yang tercatat lengkap di *Audit Log*.
- **Mode Simulasi Publikasi (*Sandbox*) & Analitik Adaptif**: Ketika kredensial Instagram belum terhubung, sistem tetap dapat menjalankan siklus publikasi simulasi secara idempoten hingga mencatat metrik *sandbox* ke *Analytics*, lalu menampilkan adaptasi strategi berbasis *insight* analitik pada kalender berikutnya.
- **Manajemen Kampanye & Penjadwal Autopilot**: Pembuatan kampanye terarah, penyusunan ide konten otomatis, serta *scheduler* latar belakang dengan *idempotency* (`dedupe_key` + *atomic claim*).
- **Autentikasi Sesi Login**: Halaman login *web* menggunakan token sesi *Bearer* (HMAC-SHA256) sehingga pengguna dan juri dapat langsung masuk memakai akun demo tanpa perlu mengisi *header* `X-API-Key` secara manual.

---

## *Tech Stack*

- ***Backend***: Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0, Alembic, SQLite
- **AI & Riset**: Groq API (`openai/gpt-oss-120b` + cadangan `openai/gpt-oss-20b`), Tavily Search API
- **Produksi Visual & Video**: Playwright (*Headless Chromium*), template HTML5/CSS3 Jinja2, Pillow, `edge-tts`, MoviePy 2.2.1 + FFmpeg, stok video Pexels/Pixabay, *hosting* Cloudinary
- ***Frontend***: React 19, Vite, Tailwind CSS, Lucide Icons
- **Pengujian & CI/CD**: Pytest, Ruff, Oxlint, GitHub Actions

---

## Prasyarat Sistem

- **Python** 3.11 atau 3.12 (3.13 juga didukung untuk API inti & pengujian)
- **Node.js** 20+ dan `npm`
- **FFmpeg** (dibutuhkan oleh MoviePy untuk *rendering* video Reels)
- **Chromium** (dipasang melalui `playwright install chromium` untuk *render* HTML ke PNG & pemeriksaan DOM)

---

## Variabel *Environment*

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi kunci yang dibutuhkan:

| Variabel | Deskripsi | Wajib |
|---|---|---|
| `GROQ_API_KEY` | Kunci API Groq LLM untuk perencanaan, sintesis riset, dan naskah | Ya (untuk generasi konten) |
| `TAVILY_API_KEY` | Kunci API Tavily untuk riset web terverifikasi | Ya (untuk riset) |
| `GTNIC_API_KEY` | Kunci rahasia *server* untuk autentikasi API & penandatanganan token sesi | Ya (di *production*) |
| `AUTH_SECRET` | Kunci HMAC opsional khusus token sesi (otomatis memakai `GTNIC_API_KEY` jika kosong) | Tidak |
| `DEMO_LOGIN_ENABLED` | Mengaktifkan akun demo bawaan (`true` secara *default*) | Tidak |
| `CORS_ORIGINS` | Daftar *origin frontend* yang diizinkan, dipisah koma (*wildcard* `*` ditolak) | Ya (di *production*) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | *Hosting* media publik untuk *Instagram Graph API* | Untuk publikasi IG nyata |
| `IG_USER_ID`, `IG_ACCESS_TOKEN` | Kredensial akun *Instagram Graph API* | Untuk publikasi IG nyata |
| `PEXELS_API_KEY` / `PIXABAY_API_KEY` | Sumber video *B-roll* untuk Reels | Untuk produksi Reels |
| `SCHEDULER_ENABLED` | Isi `true` untuk mengaktifkan *scheduler* autopilot di latar belakang | Tidak (`false` *default*) |

---

## Panduan Menjalankan (*Getting Started*)

### 1. Menjalankan *Backend*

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

*Backend* berjalan di `http://localhost:8000` (dokumentasi API tersedia di `http://localhost:8000/docs`).

### 2. Menjalankan *Frontend*

```bash
cd frontend
npm ci
npm run dev
```

*Frontend* berjalan di `http://localhost:5173` (meneruskan `/api` ke `http://localhost:8000`).

---

## Contoh Penggunaan

1. Buka `http://localhost:5173` (atau URL *deployment* publik).
2. Pada halaman **Log In**, masuk menggunakan kredensial akun demo pada bagian di bawah (`demo` / `demo123`).
3. Lengkapi profil bisnis di menu **Brand & Aset** serta **Profil Enterprise**.
4. Buka **Kalender Strategi** untuk membuat kampanye atau menyusun kalender konten 7 hari, lalu klik **Setujui** (*Human-in-the-Loop*) pada ide yang ingin diproduksi.
5. Jalankan pembuatan konten (**Buat Konten** atau **Pusat Otomatisasi**), periksa hasil & pratinjau *slide*/video, lalu lakukan publikasi ke Instagram (atau **Simulasi Posting** dalam mode *sandbox*) dan lihat hasilnya di **Analitik**.

### Contoh Penggunaan API (Token Sesi)

```bash
# 1. Masuk untuk mendapatkan Bearer token sesi
TOKEN=$(curl -s -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"<PASSWORD_DEMO>"}' | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Mengakses endpoint terproteksi menggunakan Bearer token
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/api/v1/enterprise/profile
```

---

## Kredensial Akun Demo

Untuk keperluan evaluasi juri dan uji coba (*smoke test*) pada antarmuka *web*:

| Peran | *Username* | *Password* | Hak Akses |
|---|---|---|---|
| **Admin (Akun Demo Juri)** | `demo` | `demo123` | Akses penuh (Brand, Strategi, Kampanye, Produksi, Persetujuan, Publikasi, Otomatisasi) |

---

## Lisensi & Ucapan Terima Kasih

- **Tim**: Ka, ayo melok lomba (SMK Telkom Sidoarjo) — Raka Satriyo Mukti, Rangga Joshua Maindra, Joshua Maximillian Wijaya, Kaka Nadhif Ahnaf Zano.
- **Lisensi**: Hak Milik Tim / Karya Kompetisi (Tech League 2026 — GDGoC IPB University).
- **Ucapan Terima Kasih**: Dibangun menggunakan FastAPI, React, Tailwind CSS, SQLAlchemy, Playwright, MoviePy, `edge-tts`, Groq, Tavily, Pexels, dan Cloudinary.
