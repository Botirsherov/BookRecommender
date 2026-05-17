# 📚 BookRec — AI Book Recommendation App

A full-stack web app that lets you build a library of books you've read, rate them, and get personalized AI recommendations powered by a local [Ollama](https://ollama.com/) model.

## Features

- **Search 20M+ books** via Open Library (real database, no signup needed)
- **5-star ratings** — higher ratings teach the AI your taste
- **AI recommendations** — Ollama analyzes your library and explains *why* each book suits you
- **Book covers** auto-fetched from Open Library
- **Library persists** in localStorage across sessions

---

## Setup

### 1. Install Ollama and pull a model

1. Install [Ollama](https://ollama.com/download) and start the Ollama app.
2. Pull the default model (or another model you prefer):

```bash
ollama pull qwen2.5:3b
```

### 2. Download & install dependencies

```bash
cd bookrec
npm run install:all
```

### 3. Configure environment (optional)

Copy the example env file:

```bash
cp .env.example .env
```

Edit `.env` if you need a different port, Ollama URL, or model:

```
PORT=3001
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5:3b
```

### 4. Run in development mode

```bash
npm run dev
```

This starts:
- **Backend** on http://localhost:3001
- **Frontend** on http://localhost:5173

Open http://localhost:5173 in your browser.

---

## Production deployment

### Build the frontend

```bash
npm run build
```

### Start the server (serves both API + built frontend)

```bash
npm start
```

Open http://localhost:3001

### Deploy to a VPS / cloud server

1. Upload the project folder (excluding `node_modules` and `client/dist`)
2. SSH into your server and run:
   ```bash
   npm run install:all
   npm run build
   npm start
   ```
3. Use **nginx** or **Caddy** as a reverse proxy to expose port 3001

### Deploy to Railway / Render (free tier)

1. Push to a GitHub repo
2. Connect repo to Railway or Render
3. Set environment variables: `OLLAMA_URL`, `OLLAMA_MODEL` (and run Ollama on the host or a linked service)
4. Build command: `npm run install:all && npm run build`
5. Start command: `npm start`

---

## Project structure

```
bookrec/
├── .env.example          # Copy to .env and adjust Ollama settings
├── package.json          # Root scripts
├── server/
│   └── index.js          # Express backend (search, covers, AI recommendations)
└── client/
    ├── vite.config.js    # Vite config (proxies /api → backend in dev)
    ├── index.html
    └── src/
        ├── App.jsx
        ├── components/
        │   ├── SearchBar.jsx
        │   ├── LibraryGrid.jsx
        │   ├── BookCard.jsx
        │   ├── RecommendationsList.jsx
        │   └── Toast.jsx
        └── index.css
```

## How it works

| Layer | Technology |
|---|---|
| Book search | Open Library API (free, no key needed) |
| Book covers | Open Library Cover API (proxied through backend) |
| AI recommendations | Ollama (local LLM, default `qwen2.5:3b`) |
| Frontend | React + Vite + CSS Modules |
| Backend | Node.js + Express |
| Data storage | localStorage (client-side) |
