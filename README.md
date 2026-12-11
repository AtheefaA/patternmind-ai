<div align="center">

<img src="docs/assets/banner.svg" alt="PatternMind AI: explainable, evidence-ranked pattern discovery" width="100%"/>

<a href="https://github.com/AtheefaA/patternmind-ai">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&duration=3200&pause=900&color=8B5CF6&center=true&vCenter=true&width=720&lines=Upload+a+dataset.;Discover+hidden+patterns+automatically.;Rank+every+insight+by+evidence%2C+not+hype.;See+exactly+why+each+insight+was+surfaced." alt="Typing animation describing PatternMind AI"/>
</a>

<p>
  <a href="https://patternmind-ai.netlify.app">
    <img src="https://img.shields.io/badge/🚀_Live_demo-patternmind--ai.netlify.app-8B5CF6?style=for-the-badge&labelColor=0b1020" alt="Live demo: patternmind-ai.netlify.app"/>
  </a>
</p>

### An Explainable Multi-Dimensional Data Intelligence Framework<br/>for Automated Hidden Pattern Discovery and Predictive Decision Support

<p>
  <img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=0b1020" alt="React"/>
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL"/>
  <img src="https://img.shields.io/badge/Python_3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python 3.11+"/>
  <img src="https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white" alt="scikit-learn"/>
  <img src="https://img.shields.io/badge/SHAP-Explainable_AI-FF6F00?style=for-the-badge" alt="SHAP"/>
</p>
<p>
  <img src="https://img.shields.io/badge/status-final--year_project-8B5CF6?style=flat-square" alt="Status"/>
  <img src="https://img.shields.io/badge/license-MIT-22D3EE?style=flat-square" alt="License"/>
  <img src="https://img.shields.io/badge/PRs-welcome-10B981?style=flat-square" alt="PRs welcome"/>
  <img src="https://img.shields.io/github/stars/AtheefaA/patternmind-ai?style=flat-square&color=F472B6" alt="GitHub stars"/>
</p>

**[Live demo](https://patternmind-ai.netlify.app) · [Features](#-features) · [Architecture](#%EF%B8%8F-architecture) · [Insight ranking](#%EF%B8%8F-explainable-insight-ranking) · [Getting started](#-getting-started) · [API](#-api-reference) · [Deployment](#%EF%B8%8F-deployment) · [Roadmap](#%EF%B8%8F-roadmap)**

</div>

<br/>

> **Upload a dataset. PatternMind cleans it, mines it for hidden patterns, and ranks every insight by how much you should trust it, with the evidence shown.**
>
> 🌐 **Try it now:** [patternmind-ai.netlify.app](https://patternmind-ai.netlify.app)

---

## 📖 Table of contents

<details>
<summary><b>Expand</b></summary>

1. [About the project](#-about-the-project)
2. [Features](#-features)
3. [Architecture](#%EF%B8%8F-architecture)
4. [Explainable insight ranking](#%EF%B8%8F-explainable-insight-ranking)
5. [Tech stack](#-tech-stack)
6. [Project structure](#-project-structure)
7. [Getting started](#-getting-started)
8. [Environment variables](#-environment-variables)
9. [API reference](#-api-reference)
10. [Frontend highlights](#-frontend-highlights)
11. [Deployment](#%EF%B8%8F-deployment)
12. [Testing](#-testing)
13. [Roadmap](#%EF%B8%8F-roadmap)
14. [Limitations](#%EF%B8%8F-limitations)
15. [Contributing](#-contributing)
16. [License](#-license)
17. [Author](#-author)
18. [Acknowledgements](#-acknowledgements)

</details>

---

## 🎯 About the project

Most analytics tools hand you a pile of charts and leave you to decide which ones matter. Most "AI" tools hand you a prediction and no reason to believe it.

**PatternMind AI** addresses both problems. It is a web application that takes a raw tabular dataset (CSV or Excel), automatically cleans and profiles it, runs a suite of pattern-discovery and predictive techniques, and then **ranks the discovered insights using explicit, inspectable evidence**: statistical significance, consistency, confidence and practical impact. Every insight comes with an explanation of *why* it was surfaced and *how strongly* the data supports it.

It was built as a final-year **B.E. Computer Science & Engineering** project.

### 👥 Who is it for?

| Role | What they get |
| :-- | :-- |
| 🎓 **Students** | A guided way to explore datasets for coursework and projects |
| 📊 **Data analysts** | Fast first-pass EDA with evidence-ranked findings and exportable reports |
| 🔬 **Researchers** | Reproducible, explainable analysis runs that can be compared side by side |
| 💼 **Business users** | Plain-language insights and dashboards without writing code |

### 🧪 Research contribution

> [!IMPORTANT]
> **Evidence-based insight ranking.** Instead of ordering findings by raw metric size (for example, the biggest correlation), PatternMind combines **statistical significance, consistency, confidence and practical impact** into a single transparent score, so a flashy but fragile pattern ranks below a modest but robust one.

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

#### 🔐 Accounts and access
- Register and log in with securely hashed passwords
- Role-based access (Student, Data analyst, Researcher, Business user)
- Profile page: edit details, change password, view activity and upload milestones

#### 📤 Data management
- CSV and Excel (`.csv`, `.xlsx`, `.xls`) upload with validation
- Dataset library with metadata (rows, columns, size, upload time)
- Dataset history and per-user activity timeline

#### 📈 Dashboards and reports
- Interactive dashboards (Plotly and Recharts)
- Correlation heatmap with filtering, sorting, pinning and CSV export
- Compare two analysis runs side by side
- Export results as **PDF** and **CSV** reports

</td>
<td width="50%" valign="top">

#### 🧠 Automated analysis
- 🧹 Cleaning: type inference, missing values, duplicates, outlier flagging
- 🔎 Profiling: distributions, correlations, cardinality, data-quality score
- 🧩 Clustering to find natural groupings
- 🚨 Anomaly detection to flag unusual records
- 🎯 Classification and predictive modelling, where the dataset suits it
- 🕸️ Feature relationship graphs (NetworkX)
- 💡 **SHAP explanations** for model-driven findings

#### ⚖️ Insight ranking (the core idea)
- Every insight scored on significance, consistency, confidence and impact
- Each score is decomposable, so users see exactly what drove the rank
- Weights are configurable per analysis

#### 🌗 Experience
- Light and dark themes with selectable accent colours
- Keyboard shortcuts and accessible components
- Motion that respects `prefers-reduced-motion`

</td>
</tr>
</table>

---

## 🏗️ Architecture

<p align="center">
  <img src="docs/assets/pipeline.svg" alt="Animated analysis pipeline: clean and profile, mine patterns, explain, rank insights" width="100%"/>
</p>

```mermaid
flowchart LR
    U([👤 User]) --> FE[⚛️ React frontend<br/>Netlify]
    FE -- REST + JWT --> API[⚡ FastAPI backend<br/>Render]
    API --> DB[(🐘 PostgreSQL<br/>Neon)]
    API --> FS[(📁 Uploaded files)]
    API --> PIPE

    subgraph PIPE[🧠 Analysis pipeline]
        direction TB
        C[1 · Clean and profile] --> M[2 · Mine patterns<br/>clustering · anomalies · models]
        M --> X[3 · Explain<br/>SHAP · statistics]
        X --> R[4 · Rank insights<br/>significance · consistency · confidence · impact]
    end

    PIPE --> API
    API --> REP[📄 PDF / CSV reports]

    classDef fe fill:#0e7490,stroke:#22d3ee,color:#fff;
    classDef be fill:#5b21b6,stroke:#a78bfa,color:#fff;
    classDef st fill:#1e293b,stroke:#64748b,color:#e2e8f0;
    classDef rk fill:#9d174d,stroke:#f472b6,color:#fff;
    class FE fe;
    class API be;
    class DB,FS,REP st;
    class R rk;
```

### 🔄 Request flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as React UI
    participant API as FastAPI
    participant P as Pipeline
    participant DB as PostgreSQL

    User->>UI: Upload CSV / Excel
    UI->>API: POST /api/datasets
    API->>DB: Store metadata
    User->>UI: Start analysis
    UI->>API: POST /api/datasets/{id}/analyze
    API-)P: Run in background
    P-->>API: Progress updates
    P->>DB: Save insights, scores, explanations
    UI->>API: GET /api/analyses/{id}/insights
    API-->>UI: Insights ordered by evidence score
    User->>UI: Compare runs or export report
```

---

## ⚖️ Explainable insight ranking

Every candidate insight (a correlation, a cluster, an anomaly group, a feature driver) receives four sub-scores, each normalised to `[0, 1]`:

| Component | Question it answers | Typical measurement |
| :-- | :-- | :-- |
| 🔵 **Significance (S)** | Could this be chance? | `1 − p` after multiple-testing correction (Benjamini-Hochberg) |
| 🟣 **Consistency (C)** | Does it hold across the data? | Stability across bootstrap resamples or cross-validation folds |
| 🟢 **Confidence (Q)** | How sure is the estimate? | Lower bound of a confidence interval, or model confidence |
| 🩷 **Impact (I)** | Does it matter in practice? | Normalised effect size, or SHAP contribution share |

The final **evidence score** is a weighted combination:

$$
\text{EvidenceScore} = w_s \cdot S + w_c \cdot C + w_q \cdot Q + w_i \cdot I \qquad \text{where} \quad \sum w = 1
$$

<div align="center">

| `w_s` | `w_c` | `w_q` | `w_i` |
| :-: | :-: | :-: | :-: |
| **0.30** | **0.25** | **0.20** | **0.25** |

<sub>Default weights, configurable per analysis.</sub>

</div>

<p align="center">
  <img src="docs/assets/evidence-score.svg" alt="Animated chart: evidence score breakdown for an example insight, totalling 0.91" width="100%"/>
</p>

### 🤔 Why not just sort by effect size?

A strong correlation found in 30 rows, which disappears when you resample, should not outrank a modest one that holds in 30,000 rows. The four-part score makes that trade-off explicit, and the UI shows the breakdown so users can disagree with the ranking and see why it was made.

<p align="center">
  <img src="docs/assets/ranking.svg" alt="Animated chart: the same four insights reordered from raw effect size to evidence score" width="100%"/>
</p>

<sub>The values in the chart above are illustrative.</sub>

### 📦 Example output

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

<details>
<summary><b>🧮 Show the arithmetic</b></summary>

| Component | Score | Weight | Contribution |
| :-- | --: | --: | --: |
| Significance | 0.99 | 0.30 | 0.297 |
| Consistency | 0.91 | 0.25 | 0.228 |
| Confidence | 0.84 | 0.20 | 0.168 |
| Impact | 0.88 | 0.25 | 0.220 |
| **Evidence score** | | | **0.913 ≈ 0.91** |

</details>

---

## 🧰 Tech stack

<div align="center">

<img src="https://skillicons.dev/icons?i=react,js,html,css,python,fastapi,postgres,sklearn,netlify&theme=dark" alt="Tech stack icons"/>

</div>

| Layer | Technology |
| :-- | :-- |
| **Frontend** | React.js, JavaScript, HTML, CSS, Plotly, Recharts |
| **Backend** | Python, FastAPI, Uvicorn |
| **Database** | PostgreSQL |
| **Data and ML** | Pandas, NumPy, Scikit-learn |
| **Explainability** | SHAP |
| **Graph analysis** | NetworkX |
| **Hosting (free tier)** | Netlify (frontend), Render (backend), Neon (PostgreSQL) |

---

## 📁 Project structure

> [!NOTE]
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
├── docs/
│   └── assets/                     # animated SVGs used in this README
└── README.md
```

---

## 🚀 Getting started

### ✅ Prerequisites

| Tool | Version |
| :-- | :-- |
| Node.js | 18 or newer |
| Python | 3.11 or newer |
| PostgreSQL | 14 or newer (local, Docker, or a free [Neon](https://neon.tech) database) |
| Git | any recent version |

### 1️⃣ Clone the repository

```bash
git clone https://github.com/AtheefaA/patternmind-ai.git
cd patternmind-ai
```

### 2️⃣ Set up the database

<details open>
<summary><b>Option A: local PostgreSQL</b></summary>

```sql
CREATE DATABASE patternmind;
CREATE USER patternmind_user WITH PASSWORD 'change_me';
GRANT ALL PRIVILEGES ON DATABASE patternmind TO patternmind_user;
```

</details>

<details>
<summary><b>Option B: Docker</b></summary>

```bash
docker run --name patternmind-db -e POSTGRES_PASSWORD=change_me \
  -e POSTGRES_DB=patternmind -p 5432:5432 -d postgres:16
```

</details>

### 3️⃣ Run the backend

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

The API is now at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`.

### 4️⃣ Run the frontend

```bash
cd frontend
npm install
cp .env.example .env            # set the API URL
npm run dev
```

Open the URL printed in the terminal (for Vite this is usually `http://localhost:5173`).

### 5️⃣ Try it

> Don't want to install anything? Use the hosted version at **[patternmind-ai.netlify.app](https://patternmind-ai.netlify.app)**.

1. Register an account and log in.
2. Upload a CSV (any tabular dataset works; the [UCI repository](https://archive.ics.uci.edu) has good ones).
3. Start an analysis and open the dashboard.
4. Explore ranked insights, open the correlation heatmap, then export a PDF report.

---

## 🔧 Environment variables

<details open>
<summary><b><code>backend/.env</code></b></summary>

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

</details>

<details open>
<summary><b><code>frontend/.env</code></b></summary>

```ini
VITE_API_URL=http://localhost:8000
```

</details>

> [!WARNING]
> Never commit real `.env` files. Commit only `.env.example`.

---

## 📡 API reference

> [!NOTE]
> This is the reference design for the REST API. Adjust paths to match your routers. All routes except register and login require `Authorization: Bearer <token>`.

#### 🔑 Auth and account

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| ![POST](https://img.shields.io/badge/POST-10B981?style=flat-square) | `/api/auth/register` | Create an account |
| ![POST](https://img.shields.io/badge/POST-10B981?style=flat-square) | `/api/auth/login` | Log in and receive a token |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/me` | Current user (name, email, organisation, role, dataset count, last login, recent uploads) |
| ![PATCH](https://img.shields.io/badge/PATCH-F59E0B?style=flat-square) | `/api/me` | Update name, organisation and role |
| ![POST](https://img.shields.io/badge/POST-10B981?style=flat-square) | `/api/me/password` | Change password (`current`, `new`) |

#### 🗂️ Datasets

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| ![POST](https://img.shields.io/badge/POST-10B981?style=flat-square) | `/api/datasets` | Upload a CSV or Excel file |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/datasets` | List your datasets |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/datasets/{id}` | Dataset metadata and preview |
| ![DELETE](https://img.shields.io/badge/DELETE-EF4444?style=flat-square) | `/api/datasets/{id}` | Delete a dataset |

#### 🧠 Analyses

| Method | Endpoint | Description |
| :-- | :-- | :-- |
| ![POST](https://img.shields.io/badge/POST-10B981?style=flat-square) | `/api/datasets/{id}/analyze` | Start an analysis run |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/analyses/{id}` | Status and results |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/analyses/{id}/insights` | Ranked insights with score breakdown |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/analyses/compare?a={id}&b={id}` | Compare two runs |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/analyses/{id}/report?format=pdf` | Download a PDF report |
| ![GET](https://img.shields.io/badge/GET-3B82F6?style=flat-square) | `/api/analyses/{id}/report?format=csv` | Download a CSV report |

<details>
<summary><b>Example: the <code>/api/me</code> response used by the profile UI</b></summary>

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

</details>

---

## 🎨 Frontend highlights

<p align="center">
  <img src="docs/assets/heatmap.svg" alt="Animated correlation heatmap with a scanning crosshair and ranked top pairs" width="100%"/>
</p>

| Component | What it does |
| :-- | :-- |
| 🔥 **Heatmap** | Interactive correlation matrix: hover crosshair, click to pin, threshold slider, sort by strength, lower-triangle view, three palettes, ranked top pairs, CSV export, keyboard navigation |
| 👤 **UserProfile** | Header pill with live status dot, quick-menu popover, level and profile completeness, copy member ID, auto-refresh on tab focus |
| 🪪 **ProfilePage** | Holographic ID card with photo upload, details editor with unsaved-changes protection, password generator and live rule checks, 12-week upload heatmap, accent themes, profile export |

#### ⌨️ Keyboard shortcuts

| Shortcut | Action |
| :-- | :-- |
| <kbd>Alt</kbd> + <kbd>P</kbd> | Open the profile page |
| <kbd>Alt</kbd> + <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> | Switch profile tabs |
| <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>S</kbd> | Save profile details |
| <kbd>Esc</kbd> | Dismiss toast or close menu |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> | Move through heatmap cells and tabs |

**♿ Accessibility:** semantic roles and labels, visible focus rings, keyboard-operable controls, and reduced-motion support throughout.

---

## ☁️ Deployment

Designed to run entirely within free-tier limits.

| Part | Service | Notes |
| :-- | :-- | :-- |
| Frontend | ![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white) | Live at [patternmind-ai.netlify.app](https://patternmind-ai.netlify.app). Set `VITE_API_URL` to your Render URL |
| Backend | ![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=0b1020) | Build: `pip install -r requirements.txt` · Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Database | ![Neon](https://img.shields.io/badge/Neon-00E599?style=flat-square&logoColor=0b1020) | Copy the connection string into `DATABASE_URL` (include `sslmode=require`) |

### 🪜 Steps

1. **Neon:** create a project and copy the connection string.
2. **Render:** create a Web Service from the `backend/` folder, add the environment variables listed above, and deploy.
3. **Netlify:** import the repo and set base directory `frontend`, build command `npm run build`, publish directory `frontend/dist`. Add `VITE_API_URL` under environment variables and deploy.
4. Add `https://patternmind-ai.netlify.app` to `ALLOWED_ORIGINS` on Render and redeploy the backend.

> [!NOTE]
> If you use React Router, add a file `frontend/public/_redirects` containing `/*  /index.html  200` so refreshing a page like `/profile` on Netlify doesn't return a 404.

> [!TIP]
> **Free-tier notes**
> - Render free services sleep after inactivity, so the first request may take about a minute. Consider a health-check ping or a "waking up" message in the UI.
> - Free tiers have limited memory and storage. Keep `MAX_UPLOAD_MB` modest and sample very large datasets before heavy modelling.
> - Uploaded files on free hosting may not persist across restarts. Use object storage if you need durability.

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

**Suggested checks**

- [ ] Unit tests for `cleaning.py`, `ranking.py` and the statistical helpers
- [ ] A fixed `RANDOM_SEED` so analysis runs are reproducible
- [ ] API tests for auth, upload validation and report generation

---

## 🗺️ Roadmap

- [x] Upload, cleaning and profiling pipeline
- [x] Evidence-based insight ranking with score breakdown
- [x] Interactive heatmap, profile page and PDF/CSV reports
- [ ] Time-series pattern detection (trend, seasonality, change points)
- [ ] Natural-language questions over a dataset ("Why did failures rise in March?")
- [ ] Object storage for uploads (S3-compatible)
- [ ] Shareable read-only analysis links
- [ ] Docker Compose for one-command local setup

> Update the checkboxes to reflect what is finished in your repository.

---

## ⚠️ Limitations

- **Correlation is not causation.** A high evidence score means a pattern is statistically robust, not that one variable causes another.
- **Tabular data only.** Images, free text and nested JSON are not analysed.
- **Free-tier resources.** Very large files should be sampled before modelling; heavy SHAP computation can be slow on small instances.
- **Weights are a judgement call.** The default weights are a sensible starting point, not a universal truth, which is why they are configurable and shown in the UI.

---

## 🤝 Contributing

Contributions, issues and feature requests are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-idea`
3. Commit your changes: `git commit -m "feat: add amazing idea"`
4. Push the branch: `git push origin feature/amazing-idea`
5. Open a pull request

Please keep pull requests focused and include tests for changes to the pipeline or ranking logic.

---

## 📜 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

## 👩‍💻 Author

<div align="center">

**Atheefa A**

B.E. Computer Science & Engineering

[![GitHub](https://img.shields.io/badge/GitHub-AtheefaA-181717?style=for-the-badge&logo=github)](https://github.com/AtheefaA)

</div>

---

## 🙏 Acknowledgements

- [UCI Machine Learning Repository](https://archive.ics.uci.edu), including the AI4I 2020 Predictive Maintenance dataset used in examples
- [SHAP](https://github.com/shap/shap) for model explanations
- [scikit-learn](https://scikit-learn.org), [pandas](https://pandas.pydata.org), [NumPy](https://numpy.org) and [NetworkX](https://networkx.org)
- [FastAPI](https://fastapi.tiangolo.com), [React](https://react.dev), [Plotly](https://plotly.com) and [Recharts](https://recharts.org)
- Faculty mentors and reviewers who guided this project

<div align="center">

<br/>

**If PatternMind AI helped you, consider giving it a ⭐**

<img src="docs/assets/footer.svg" alt="" width="100%"/>

</div>
