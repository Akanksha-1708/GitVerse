# GitVerse 2.0 🌌

[![CI/CD Pipeline](https://github.com/Akanksha-1708/GitVerse/actions/workflows/deploy.yml/badge.svg)](https://github.com/Akanksha-1708/GitVerse/actions)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?logo=google)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://www.docker.com/)

**AI-powered GitHub developer analytics and portfolio platform.**

**Live Demo:** [https://git-verse-kappa.vercel.app](https://git-verse-kappa.vercel.app) · **API Docs:** [https://gitverse-jtm5.onrender.com/docs](https://gitverse-jtm5.onrender.com/docs)

*(Note: The free Render backend spins down after 15 minutes of inactivity, so the first request may take 30–50 seconds to wake up.)*

Enter a GitHub username to see its profile metrics and top repositories, then use Gemini to draft resume bullets, review a project, chat about the developer's work, or practise interview questions. Every profile also gets a shareable portfolio page that can be saved as a PDF.

## Screenshots

### Analytics Dashboard
![GitVerse 2.0 Analytics Dashboard](docs/screenshots/dashboard.png)

### Shareable Developer Portfolio (`/p/[username]`)
![GitVerse 2.0 Public Portfolio Page](docs/screenshots/portfolio.png)

## Features

| Feature | What it does |
|---|---|
| **Overview** | Repositories, stars, forks, followers, language breakdown and the top 6 repositories by stars |
| **Developer Persona** | An archetype, a key strength, growth suggestions and Mermaid diagram source |
| **Resume Bullets** | Drafts 3 STAR-style bullets for a chosen repository |
| **Repo Audit** | A health score, checklist, suggested improvements and a README template |
| **Ask My GitHub** | Chat about the developer's top repositories, using the last 10 messages as context |
| **Interview Simulator** | Project-specific questions, with a score and feedback on your answers |
| **Portfolio page** | A page at `/p/<username>` with link sharing and print-to-PDF |

> **About the AI output:** Gemini sees repository metadata (names, descriptions, languages, stars, forks), not source code. Treat audit results as suggestions, not a security scan. Check every resume bullet and replace any metric you cannot prove.
>
> Without a `GEMINI_API_KEY`, or if a Gemini call fails, the AI features return fixed placeholder text.

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide icons
- **Backend:** Python 3.11, FastAPI, HTTPX, Pydantic
- **AI:** Google Gemini 2.5 Flash
- **Caching:** In-memory, with optional Redis
- **DevOps:** Docker Compose, GitHub Actions, Terraform (AWS)

## Architecture

```mermaid
graph LR
    B[Browser] --> W[Next.js web :3000]
    B --> A[FastAPI :8000]
    W -->|portfolio page| A
    A --> G[GitHub REST API]
    A --> AI[Gemini API]
    A --> C[(Memory / Redis cache)]
```

## How It Works

1. You enter a username on the dashboard.
2. The API fetches the profile and up to 100 owned repositories from GitHub in parallel.
3. It totals stars and forks, counts primary languages and picks the top 6 repositories by stars.
4. Results are cached in memory and, when available, Redis.
5. The dashboard shows the analytics and requests the persona, resume bullets, audit and interview questions.
6. Gemini receives repository metadata and returns text or JSON, which the UI displays.

The API adds an `X-Response-Time-Ms` header to responses.

## Project Structure

```text
gitverse/
├── apps/
│   ├── api/                  # FastAPI backend
│   │   ├── main.py           # Routes
│   │   ├── config/           # Environment settings
│   │   └── services/         # GitHub, Gemini and cache logic
│   └── web/                  # Next.js frontend
│       └── src/
│           ├── app/          # Dashboard and /p/[username]
│           ├── components/
│           └── types/
├── docs/screenshots/           # README screenshots
├── infra/main.tf               # AWS resource definitions
├── legacy/                   # Original HTML/CSS/JS version
├── .github/workflows/        # CI pipeline
└── docker-compose.yml
```

## Getting Started

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `GITHUB_TOKEN` | Recommended | Raises GitHub API rate limits |
| `GEMINI_API_KEY` | For AI features | Get one from Google AI Studio |
| `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` | No | Defaults to `localhost:6379` |

If you copy `.env.example`, **replace or empty the placeholder `GITHUB_TOKEN`**. Leaving it in sends an invalid token to GitHub and profile lookups fail.

### Option 1: Docker Compose

```bash
git clone https://github.com/Akanksha-1708/GitVerse.git
cd GitVerse
cp .env.example .env        # Windows cmd: copy .env.example .env
# add your keys to .env
docker compose up --build
```

Open http://localhost:3000.

### Option 2: Run locally

You need Python 3.11+ and Node.js 22. Redis is optional.

**Backend**

```bash
cd apps/api
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp ../../.env.example .env  # Windows cmd: copy ..\..\.env.example .env
# add your keys to .env
uvicorn main:app --reload --port 8000
```

**Frontend** (in a second terminal)

```bash
cd apps/web
npm ci
npm run dev
```

Open http://localhost:3000. API docs are at http://localhost:8000/docs.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/developer/{username}` | Profile analytics |
| GET | `/api/ai/persona/{username}` | Developer persona |
| POST | `/api/ai/resume-bullets` | Resume bullets |
| POST | `/api/ai/repo-audit` | Repository review |
| POST | `/api/ai/chat` | Chat about a developer |
| GET, POST | `/api/ai/interview-prep` | Interview questions (GET takes `/{username}`) |
| POST | `/api/ai/evaluate-answer` | Score an answer |

### Example requests

```bash
curl http://localhost:8000/api/developer/Akanksha-1708
```

```bash
curl -X POST http://localhost:8000/api/ai/chat \
  -H "Content-Type: application/json" \
  -d '{"username": "Akanksha-1708", "query": "Summarize the top projects", "history": []}'
```

| Endpoint | JSON body |
|---|---|
| `resume-bullets` | `repo_name`, `description`, `language` |
| `repo-audit` | `repo_name`, `description`, `language`, `stars`, `forks` |
| `chat` | `username`, `query`, `history` |
| `interview-prep` (POST) | `username`, `repo_name` (optional), `exclude_questions` |
| `evaluate-answer` | `question`, `user_answer`, `project` |

## Troubleshooting

| Problem | What to check |
|---|---|
| Profile lookup fails | Remove the placeholder `GITHUB_TOKEN`, or check you have not hit GitHub's rate limit |
| AI answers look generic or repeat | `GEMINI_API_KEY` is missing or the Gemini call failed; check the API logs |
| Dashboard cannot reach the API | The backend must be running on port 8000 |

## CI and Infrastructure

GitHub Actions runs on pushes and pull requests to `main`: it checks the API health endpoint, type-checks and builds the frontend, and builds both Docker images on `main`. It does not push images or deploy.

`infra/main.tf` is a starting point defining ECR repositories, an ECS cluster, an S3 bucket and a CloudFront distribution. It does not yet define ECS services or the access policy CloudFront needs for S3, so it is not a complete deployment.

## Known Limitations

- Analytics cover at most 100 repositories per user.
- Language counts use each repository's primary language, not lines of code.
- Cached bullets and audits are keyed by repository name only, so users with same-named repositories can get each other's results.
- The in-memory cache does not expire until the API restarts.
- The API has no authentication or rate limiting and allows all origins. Do not expose it publicly as is.
- There are no automated tests yet.

## Roadmap

| Phase | Built | Planned |
|---|---|---|
| **0. Monorepo** | `apps/web`, `apps/api`, Docker Compose with Redis | Shared package, workspaces, PostgreSQL |
| **1. Backend** | Async GitHub client, caching | Retries, rate limiter, byte-level language stats, commit and PR data, OAuth, background jobs |
| **2. Dashboard** | Tabbed dashboard, repository cards | Charts, commit heatmap, developer comparison, TanStack Query |
| **3. AI suite** | All 5 features, based on repository metadata | Analysis of READMEs, commits and code; embeddings-based RAG with citations; generated architecture diagrams from code |
| **4. Portfolio** | `/p/<username>`, browser print-to-PDF | Server-side PDF rendering, social preview images |
| **5. DevOps** | Dockerfiles, CI build checks, partial Terraform | Linting and tests in CI, image push to ECR, ECS or App Runner deployment, networking |
| **6. Polish** | Documentation, live demo (Vercel + Render) | End-to-end tests, benchmarks |

## Author

**Akanksha Dwivedi**, B.Tech Computer Science and Engineering student

GitHub: [@Akanksha-1708](https://github.com/Akanksha-1708)