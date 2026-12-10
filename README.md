# Clinic Document Analyzer

Clinic Document Analyzer is a full-stack React and Express application for clinician authentication, patient consultation records, document uploads, and AI-assisted document review.

> [!WARNING]
> This project is a software prototype, not a certified medical device. It must not be used for diagnosis, treatment decisions, prescription, emergency triage, or as the sole source of medical information. A qualified clinician must review all AI output. Never add real patient-identifying information or sensitive health data to this public repository.

## Features

- Doctor registration and login
- JWT-protected API routes
- Password reset by email
- Patient consultation records
- Document and image uploads
- Patient and consultation detail views
- Ollama or OpenAI-compatible AI integration
- Bounded conversation history stored in MySQL
- Configurable server-owned system prompt
- Docker support for a local Ollama service

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | MySQL |
| Authentication | JSON Web Tokens, bcrypt |
| AI providers | Ollama or OpenAI-compatible API |
| Containers | Docker Compose |

## Repository requirements

- Node.js 18 or later
- npm
- MySQL 8 or later
- Docker Desktop or Docker Engine (optional, for Ollama)
- Gmail app password (optional, for password-reset email)
- Ollama with a vision model (optional)

## Quick start

### 1. Configure MySQL

Create the database and tables:

```sh
mysql -u root -p < database.sql
```

The SQL script creates the schema only. You must create or provision an application database user for production use.

### 2. Configure environment variables

Backend:

```sh
copy backend\.env.example backend\.env
```

On macOS/Linux:

```sh
cp backend/.env.example backend/.env
```

Edit `backend/.env`. At minimum, configure:

- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_KEY`
- `EMAIL_SECRET`
- `AI_PROVIDER`

Frontend:

```sh
copy frontend\.env.example frontend\.env
```

On macOS/Linux:

```sh
cp frontend/.env.example frontend/.env
```

The frontend defaults to `http://localhost:3000`. Change `VITE_API_URL` when the API is hosted elsewhere.

### 3. Install dependencies

```sh
npm --prefix backend install
npm --prefix frontend install
```

### 4. Start the application

Start the backend:

```sh
npm run backend
```

Start the frontend in a separate terminal:

```sh
npm run frontend
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Health check: `http://localhost:3000/health`

## Environment reference

### Database

| Variable | Description | Example |
|---|---|---|
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USER` | Database user | `clinic_app` |
| `DB_PASSWORD` | Database password | Secret |
| `DB_NAME` | Database name | `clinic_doc_analyzer` |

### Authentication

| Variable | Description |
|---|---|
| `JWT_KEY` | Secret used to sign login tokens |
| `EMAIL_SECRET` | Secret used to sign password-reset tokens |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `FRONTEND_URL` | Frontend URL used in reset-password emails |

### Email

| Variable | Description |
|---|---|
| `EMAIL_USER` | SMTP/Gmail sender account |
| `EMAIL_PASS` | SMTP password or Gmail app password |

### AI

| Variable | Description | Default |
|---|---|---|
| `AI_PROVIDER` | `ollama` or `openai` | `ollama` |
| `AI_SYSTEM_PROMPT` | Server-owned safety and role prompt | Built-in clinical prompt |
| `AI_TEMPERATURE` | Response randomness | `0.2` |
| `AI_CONTEXT_TOKENS` | Ollama context window or OpenAI max output setting | `4096` |
| `OLLAMA_URL` | Ollama API URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Ollama model name | `llava` |
| `OPENAI_API_KEY` | OpenAI API key | Empty |
| `OPENAI_MODEL` | OpenAI-compatible model name | `gpt-4o-mini` |
| `OPENAI_BASE_URL` | Optional OpenAI-compatible base URL | Empty |

## Run Ollama with Docker

Start Ollama and download the default vision model:

```sh
docker compose up -d ollama ollama-model
docker compose logs -f ollama-model
```

Use a custom model:

```sh
OLLAMA_MODEL=llama3.2-vision docker compose up -d ollama ollama-model
```

Configure `backend/.env`:

```dotenv
AI_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llava
```

Verify Ollama:

```sh
curl http://localhost:11434/api/tags
```

Stop containers while retaining downloaded models:

```sh
docker compose stop ollama ollama-model
```

Remove containers and the Ollama model volume:

```sh
docker compose down -v
```

Docker model downloads can require several GB of disk space and substantial memory. GPU support is host-dependent.

## Run with OpenAI

Set `backend/.env`:

```dotenv
AI_PROVIDER=openai
OPENAI_API_KEY=your-secret-api-key
OPENAI_MODEL=gpt-4o-mini
```

For an OpenAI-compatible provider, also set `OPENAI_BASE_URL`.

Never commit API keys or put them in `VITE_*` frontend variables. Vite exposes `VITE_*` values to browser code.

## AI API

`POST /ask-ai` is authenticated with a bearer token. It accepts JSON or multipart data:

| Field | Required | Description |
|---|---:|---|
| `question` | No* | Question sent to the AI |
| `file` | No* | One image attachment, maximum 10 MB |
| `patientId` | No | Consultation/patient context |
| `conversationId` | No | Existing conversation identifier |

\* A question or file is required.

Example:

```sh
curl -X POST http://localhost:3000/ask-ai ^
  -H "Authorization: Bearer YOUR_JWT" ^
  -F "question=Summarize items needing clinician review" ^
  -F "patientId=123"
```

Conversation endpoints:

- `GET /ask-ai/conversations/:conversationId`
- `DELETE /ask-ai/conversations/:conversationId`

The API limits saved history to the latest 12 messages and binds conversations to the authenticated doctor.

## Public repository checklist

Before publishing:

- Remove `backend/.env` and `frontend/.env`; both should remain untracked.
- Search the repository for API keys, passwords, tokens, and private URLs.
- Do not commit databases, uploaded documents, medical records, or BLOB exports.
- Use sample or synthetic patient data only.
- Replace placeholder secrets with strong, randomly generated values.
- Configure HTTPS and restricted CORS origins for deployment.
- Use a dedicated least-privilege MySQL account.
- Apply lifecycle, backup, retention, and deletion policies for clinical records.
- Run dependency and secret scans before each release.
- Add a license before advertising reuse; no license is included yet.

## Security

- JWT values are environment-configured and should use strong random secrets.
- Password-reset email is not required for local development.
- Uploaded content can contain sensitive health information.
- Ollama is network-accessible on port `11434`; expose it only to trusted networks.
- OpenAI and OpenAI-compatible providers may receive patient context and documents; use them only when an appropriate data-processing agreement and privacy review are in place.

If you discover a security issue, do not post sensitive details publicly. Create a private security report through GitHub or contact the repository owner directly.

## Development checks

Frontend:

```sh
npm --prefix frontend run lint
npm --prefix frontend run build
```

Backend:

```sh
npm --prefix backend run check
```

Docker:

```sh
docker compose config --quiet
```

## Known production gaps

This repository is suitable for local development and evaluation, not production clinical use until at least:

- A database migration system is added.
- Refresh-token/logout and account-lockout policies are implemented.
- Password-reset tokens are one-time and invalidated after use.
- Upload allowlists, malware scanning, encryption, and retention controls are added.
- Backend tests and CI/CD are configured.
- Audit logging, access controls, monitoring, and backup/restore procedures are implemented.
- The AI workflow receives legal, clinical-safety, privacy, and regulatory review.

