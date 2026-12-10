# Clinic Document Analyzer Web

This directory contains the React 18 frontend for Clinic Document Analyzer.

## Requirements

- Node.js 18 or later
- npm
- Clinic Document Analyzer API running at `http://localhost:3000`

## Setup

```sh
cp .env.example .env
npm install
npm run dev
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

The development site runs at `http://localhost:5173`.

Set `VITE_API_URL` in `.env` when the API uses a different origin:

```dotenv
VITE_API_URL=http://localhost:3000
```

## Commands

```sh
npm run dev
npm run build
npm run lint
npm run preview
```

## Configuration

- Vite configuration: `vite.config.js`
- Tailwind CSS: `tailwind.config.js`
- ESLint: `eslint.config.js`
- API client: `src/utils/api.js`

## Features

- Doctor registration and login
- Password reset
- Patient consultation listing and details
- Document/image viewing
- Doctor notes
- Authenticated AI assistant for Ollama or OpenAI

Never place secrets or API keys in `VITE_*` variables. Browser-exposed variables must not contain credentials.
