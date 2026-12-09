<div align="center">

# 🧠 PatternMind AI

### An Explainable Multi-Dimensional Data Intelligence Framework for Automated Hidden Pattern Discovery and Predictive Decision Support

Upload a dataset. PatternMind cleans it, mines it for hidden patterns, and ranks every insight by **how much you should trust it**, with the evidence shown.

![React](https://img.shields.io/badge/Frontend-React-61DAFB?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![SHAP](https://img.shields.io/badge/Explainability-SHAP-ff6f00)
![Status](https://img.shields.io/badge/Status-Final--year%20project-blueviolet)

[Features](#-features) · [Architecture](#-architecture) · [Insight ranking](#-explainable-insight-ranking) · [Getting started](#-getting-started) · [API](#-api-reference) · [Deployment](#-deployment) · [Roadmap](#-roadmap)

</div>

---

## 📖 Table of contents

1. [About the project](#-about-the-project)
2. [Features](#-features)
3. [Architecture](#-architecture)
4. [Explainable insight ranking](#-explainable-insight-ranking)
5. [Tech stack](#-tech-stack)
6. [Project structure](#-project-structure)
7. [Getting started](#-getting-started)
8. [Environment variables](#-environment-variables)
9. [API reference](#-api-reference)
10. [Frontend highlights](#-frontend-highlights)
11. [Deployment](#-deployment)
12. [Testing](#-testing)
13. [Roadmap](#-roadmap)
14. [Limitations](#-limitations)
15. [Contributing](#-contributing)
16. [License](#-license)
17. [Author](#-author)
18. [Acknowledgements](#-acknowledgements)

---

## 🎯 About the project

Most analytics tools hand you a pile of charts and leave you to decide which ones matter. Most "AI" tools hand you a prediction and no reason to believe it.

**PatternMind AI** addresses both problems. It is a web application that takes a raw tabular dataset (CSV or Excel), automatically cleans and profiles it, runs a suite of pattern-discovery and predictive techniques, and then **ranks the discovered insights using explicit, inspectable evidence**: statistical significance, consistency, confidence and practical impact. Every insight comes with an explanation of *why* it was surfaced and *how strongly* the data supports it.

It was built as a final-year B.E. Computer Science & Engineering project.

### Who is it for?

| Role | What they get |
| --- | --- |
| 🎓 Students | A guided way to explore datasets for coursework and projects |
| 📊 Data analysts | Fast first-pass EDA with evidence-ranked findings and exportable reports |
| 🔬 Researchers | Reproducible, explainable analysis runs that can be compared side by side |
| 💼 Business users | Plain-language insights and dashboards without writing code |

### Research contribution

> **Evidence-based insight ranking.** Instead of ordering findings by raw metric size (for example, the biggest correlation), PatternMind combines **statistical significance, consistency, confidence and practical impact** into a single transparent score, so a flashy but fragile pattern ranks below a modest but robust one.

---

## ✨ Features

### Accounts and access
- 🔐 Register and log in with secure, hashed passwords
- 🛡️ Role-based access where required (Student, Data analyst, Researcher, Business user)
- 👤 Profile page: edit details, change password, view activity and upload milestones

### Data management
- 📤 CSV and Excel (`.csv`, `.xlsx`, `.xls`) upload with validation
- 🗂️ Dataset library with metadata (rows, columns, size, upload time)
- 🕘 Dataset history and per-user activity timeline

### Automated analysis
- 🧹 Automated cleaning: type inference, missing-value handling, duplicate removal, outlier flagging
- 🔎 Profiling: distributions, correlations, cardinality, data-quality score
- 🧩 Clustering to find natural groupings
- 🚨 Anomaly detection to flag unusual records
- 🎯 Classification and predictive modelling, where the dataset suits it
- 🕸️ Relationship graphs between features (NetworkX)
- 💡 **SHAP explanations** for model-driven findings

### Insight ranking (the core idea)
- ⚖️ Every insight is scored on significance, consistency, confidence and impact
- 🔍 Each score is decomposable, so users can see exactly what drove the rank
- 🎚️ Weights are configurable per analysis

### Dashboards and reports
- 📈 Interactive dashboards (Plotly and Recharts)
- 🔥 Correlation heatmap with filtering, sorting, pinning and CSV export
- 🔀 Compare two analysis runs side by side
- 📄 Export results as **PDF** and **CSV** reports

### Experience
- 🌗 Light and dark themes with selectable accent colours
- ⌨️ Keyboard shortcuts and accessible components
- 🎞️ Motion that respects `prefers-reduced-motion`

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U[User] --> FE[React frontend<br/>Vercel]
    FE -- REST + JWT --> API[FastAPI backend<br/>Render]
    API --> DB[(PostgreSQL<br/>Neon)]
    API --> FS[(Uploaded files<br/>storage)]
    API --> PIPE

    subgraph PIPE[Analysis pipeline]
        direction TB
        C[1. Clean and profile] --> M[2. Mine patterns<br/>clustering · anomalies · models]
        M --> X[3. Explain<br/>SHAP · statistics]
        X --> R[4. Rank insights<br/>significance · consistency · confidence · impact]
    end

    PIPE --> API
    API --> REP[PDF / CSV reports]
```

### Request flow

1. The user uploads a file. The backend validates it, stores it and records metadata.
2. The user starts an analysis. The pipeline runs in the background and reports progress.
3. Results (insights, scores, charts data, explanations) are saved against the analysis run.
4. The dashboard fetches the run and renders insights ordered by evidence score.
5. The user can compare runs or export a report.

---

## ⚖️ Explainable insight ranking

Every candidate insight (a correlation, a cluster, an anomaly group, a feature driver) receives four sub-scores, each normalised to `[0, 1]`:

| Component | Question it answers | Typical measurement |
| --- | --- | --- |
| **Significance (S)** | Could this be chance? | `1 − p` after multiple-testing correction (Benjamini-Hochberg) |
| **Consistency (C)** | Does it hold across the data? | Stability across bootstrap resamples or cross-validation folds |
| **Confidence (Q)** | How sure is the estimate? | Lower bound of a confidence interval, or model confidence |
| **Impact (I)** | Does it matter in practice? | Normalised effect size, or SHAP contribution share |

The final **evidence score** is a weighted combination:

```text
EvidenceScore = w_s·S + w_c·C + w_q·Q + w_i·I        with  Σ w = 1
```

Default weights (configurable per analysis):

| `w_s` | `w_c` | `w_q` | `w_i` |
| --- | --- | --- | --- |
| 0.30 | 0.25 | 0.20 | 0.25 |

### Why not just sort by effect size?

A strong correlation found in 30 rows, which disappears when you resample, should not outrank a modest one that holds in 30,000 rows. The four-part score makes that trade-off explicit, and the UI shows the breakdown so users can disagree with the ranking and see why it was made.

### Example output

```json
{
  "id": "ins_0142",
  "type": "feature_driver",
  "title": "Tool wear is the strongest driver of failure risk",
  "scores": { "significance": 0.99, "consistency": 0.91, "confidence": 0.84, "impact": 0.88 },
  "evidence_score": 0.91,
  "explanation": "Higher tool wear raises predicted failure probability in 93% of resamples (SHAP share 31%)."
}
```

---

## 🧰 Tech stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React.js, JavaScript, HTML, CSS, Plotly, Recharts |
| **Backend** | Python, FastAPI, Uvicorn |
| **Database** | PostgreSQL |
| **Data and ML** | Pandas, NumPy, Scikit-learn |
| **Explainability** | SHAP |
| **Graph analysis** | NetworkX |
| **Hosting (free tier)** | Vercel (frontend), Render (backend), Neon (PostgreSQL) |

---

## 📁 Project structure

> Adjust folder names to match your repository. The frontend layout below reflects the imports used in the UI code.

```text
patternmind-ai/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI app, CORS, router registration
│   │   ├── core/                   # config, security (JWT, hashing), settings
│   │   ├── db/                     # session, models, migrations
│   │   ├── routers/                # auth, users, datasets, analyses, reports
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── services/
│   │   │   ├── ingestion.py        # file validation and parsing
│   │   │   ├── cleaning.py         # type inference, missing values, outliers
│   │   │   ├── profiling.py        # distributions, correlations, quality score
│   │   │   ├── mining.py           # clustering, anomalies, classification
│   │   │   ├── explain.py          # SHAP, statistical tests
│   │   │   ├── ranking.py          # evidence-score computation
│   │   │   └── reports.py          # PDF and CSV generation
│   │   └── tests/
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UserProfile.jsx     # header profile widget and quick menu
│   │   │   ├── Heatmap.jsx         # interactive correlation matrix
│   │   │   └── ...
│   │   ├── pages/
│   │   │   ├── ProfilePage.jsx     # details, security, activity
│   │   │   └── ...
│   │   ├── services/
│   │   │   └── api.js              # getMe, updateMe, changePassword, ...
│   │   └── styles/
│   │       ├── ProfilePage.css
│   │       ├── userprofile.css
│   │       └── Heatmap.css
│   ├── package.json
│   └── .env.example
│
├── docs/                           # screenshots, diagrams, report
└── README.md
```

---

## 🚀 Getting started

### Prerequisites

- **Node.js** 18 or newer
- **Python** 3.11 or newer
- **PostgreSQL** 14 or newer (local install, Docker, or a free [Neon](https://neon.tech) database)
- **Git**

### 1. Clone the repository

```bash
git clone https://github.com/AtheefaA/patternmind-ai.git
cd https://github.com/AtheefaA/patternmind-ai
```

### 2. Set up the database

Using a local PostgreSQL instance:

```sql
CREATE DATABASE patternmind;
CREATE USER patternmind_user WITH PASSWORD 'change_me';
GRANT ALL PRIVILEGES ON DATABASE patternmind TO patternmind_user;
```

Or run one with Docker:

```bash
docker run --name patternmind-db -e POSTGRES_PASSWORD=change_me \
  -e POSTGRES_DB=patternmind -p 5432:5432 -d postgres:16
```

### 3. Run the backend

```bash
cd backend
python -m venv .venv

# macOS / Linux
source .venv/bin/activate
# Windows (PowerShell)
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
cp .env.example .env            # then edit the values (see below)

# apply database migrations (if you use Alembic)
alembic upgrade head

uvicorn app.main:app --reload --port 8000
```

The API is now at `http://localhost:8000`, and interactive docs are at `http://localhost:8000/docs`.

### 4. Run the frontend

```bash
cd frontend
npm install
cp .env.example .env            # set the API URL
npm run dev
```

Open the URL printed in the terminal (for Vite this is usually `http://localhost:5173`).

### 5. Try it

1. Register an account and log in.
2. Upload a CSV (any tabular dataset works; the [UCI repository](https://archive.ics.uci.edu) has good ones).
3. Start an analysis and open the dashboard.
4. Explore ranked insights, open the correlation heatmap, then export a PDF report.

---

## 🔧 Environment variables

### `backend/.env`

```ini
# Database
DATABASE_URL=postgresql://patternmind_user:change_me@localhost:5432/patternmind

# Security
SECRET_KEY=replace-with-a-long-random-string
ACCESS_TOKEN_EXPIRE_MINUTES=60
ALGORITHM=HS256

# CORS (comma separated)
ALLOWED_ORIGINS=http://localhost:5173

# Uploads
MAX_UPLOAD_MB=25
UPLOAD_DIR=./uploads

# Analysis defaults
RANK_WEIGHTS=0.30,0.25,0.20,0.25
RANDOM_SEED=42
```

Generate a strong secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

### `frontend/.env`

```ini
VITE_API_URL=http://localhost:8000
```

> Never commit real `.env` files. Commit only `.env.example`.

---

## 📡 API reference

> This is the reference design for the REST API. Adjust paths to match your routers. All routes except register and login require `Authorization: Bearer <token>`.

### Auth and account

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Log in and receive a token |
| `GET` | `/api/me` | Current user (name, email, organisation, role, dataset count, last login, recent uploads) |
| `PATCH` | `/api/me` | Update name, organisation and role |
| `POST` | `/api/me/password` | Change password (`current`, `new`) |

### Datasets

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/datasets` | Upload a CSV or Excel file |
| `GET` | `/api/datasets` | List your datasets |
| `GET` | `/api/datasets/{id}` | Dataset metadata and preview |
| `DELETE` | `/api/datasets/{id}` | Delete a dataset |

### Analyses

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/datasets/{id}/analyze` | Start an analysis run |
| `GET` | `/api/analyses/{id}` | Status and results |
| `GET` | `/api/analyses/{id}/insights` | Ranked insights with score breakdown |
| `GET` | `/api/analyses/compare?a={id}&b={id}` | Compare two runs |
| `GET` | `/api/analyses/{id}/report?format=pdf` | Download a PDF report |
| `GET` | `/api/analyses/{id}/report?format=csv` | Download a CSV report |

### Example: the `/api/me` response used by the profile UI

```json
{
  "id": 12,
  "name": "Atheefa A",
  "email": "user@example.com",
  "organisation": "Francis Xavier Engineering College",
  "occupation": "Student",
  "datasetCount": 7,
  "lastLogin": "Today, 10:42",
  "joined": "Jul 2026",
  "recent": [
    { "id": 31, "name": "ai4i2020.csv", "uploadedAt": "2026-12-04T09:15:00Z" }
  ]
}
```

---

## 🎨 Frontend highlights

| Component | What it does |
| --- | --- |
| **Heatmap** | Interactive correlation matrix: hover crosshair, click to pin, threshold slider, sort by strength, lower-triangle view, three palettes, ranked top pairs, CSV export, keyboard navigation |
| **UserProfile** | Header pill with live status dot, quick-menu popover, level and profile completeness, copy member ID, auto-refresh on tab focus |
| **ProfilePage** | Holographic ID card with photo upload, details editor with unsaved-changes protection, password generator and live rule checks, 12-week upload heatmap, accent themes, profile export |

**Keyboard shortcuts**

| Shortcut | Action |
| --- | --- |
| `Alt` + `P` | Open the profile page |
| `Alt` + `1` / `2` / `3` | Switch profile tabs |
| `Ctrl` / `Cmd` + `S` | Save profile details |
| `Esc` | Dismiss toast or close menu |
| Arrow keys | Move through heatmap cells and tabs |

**Accessibility:** semantic roles and labels, visible focus rings, keyboard-operable controls, and reduced-motion support throughout.

---

## ☁️ Deployment

Designed to run entirely within free-tier limits.

| Part | Service | Notes |
| --- | --- | --- |
| Frontend | **Vercel** | Set `VITE_API_URL` to your Render URL |
| Backend | **Render** (Web Service) | Build: `pip install -r requirements.txt`. Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Database | **Neon** | Copy the connection string into `DATABASE_URL` (include `sslmode=require`) |

### Steps

1. **Neon:** create a project and copy the connection string.
2. **Render:** create a Web Service from the `backend/` folder, add the environment variables from the table above, and deploy.
3. **Vercel:** import the repo, set the root directory to `frontend/`, add `VITE_API_URL`, and deploy.
4. Add your Vercel URL to `ALLOWED_ORIGINS` on Render and redeploy the backend.

### Free-tier notes

- Render free services **sleep after inactivity**, so the first request may take about a minute. Consider a health-check ping or showing a "waking up" message.
- Free tiers have limited memory and storage. Keep `MAX_UPLOAD_MB` modest and sample very large datasets before heavy modelling.
- Uploaded files on free hosting may not persist across restarts. Store files in object storage if you need durability.

---

## 🧪 Testing

```bash
# Backend
cd backend
pytest -q

# Frontend
cd frontend
npm test
```

Suggested checks:

- Unit tests for `cleaning.py`, `ranking.py` and the statistical helpers
- A fixed `RANDOM_SEED` so analysis runs are reproducible
- API tests for auth, upload validation and report generation

---

## 🗺️ Roadmap

- [x] Authentication and profile management
- [x] Interactive correlation heatmap and profile UI
- [ ] CSV and Excel ingestion with validation
- [ ] Automated cleaning and profiling
- [ ] Clustering, anomaly detection, classification
- [ ] SHAP explanations
- [ ] Evidence-score ranking engine
- [ ] Analysis history and side-by-side comparison
- [ ] PDF and CSV report export
- [ ] Deployment to Vercel, Render and Neon
- [ ] Time-series support
- [ ] Natural-language questions over a dataset
- [ ] Shared workspaces for teams

> Update the checkboxes to match your actual progress before publishing.

---

## ⚠️ Limitations

- Insights are **statistical evidence, not proof of causation**. A highly ranked correlation can still be spurious or confounded.
- Automated cleaning makes assumptions (for example, how to treat missing values). Review the cleaning report before trusting results.
- Model quality depends on dataset size and quality. Very small or heavily imbalanced datasets produce low-confidence insights, which the ranking will reflect.
- Free-tier hosting limits file size, memory and compute time.

---

## 🤝 Contributing

Contributions, issues and ideas are welcome.

1. Fork the repository
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit with a clear message: `git commit -m "Add: your feature"`
4. Push and open a pull request

Please keep code formatted (`black` and `ruff` for Python, `prettier` for JavaScript) and add tests for new behaviour.

---



## 👩‍💻 Author

**Atheefa A**

- GitHub: [@AtheefaA](https://github.com/AtheefaA)

---

## 🙏 Acknowledgements

- Project guide and faculty of the Department of Computer Science & Engineering, Francis Xavier Engineering College
- The open-source communities behind [FastAPI](https://fastapi.tiangolo.com), [React](https://react.dev), [Scikit-learn](https://scikit-learn.org), [SHAP](https://github.com/shap/shap), [NetworkX](https://networkx.org), [Plotly](https://plotly.com) and [Recharts](https://recharts.org)
- Public datasets from the [UCI Machine Learning Repository](https://archive.ics.uci.edu)

---

<div align="center">

**If this project helped you, consider giving it a ⭐**

</div>
