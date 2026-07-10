# Wiki Devops

A simple wiki application built with React, Express, TypeScript, and MongoDB.

## Prerequisites

- Node.js 20+
- MongoDB running locally (default: `mongodb://127.0.0.1:27017/wiki-devops`)

## Setup

```bash
# Install all dependencies (server + client)
npm install

# Copy environment file and adjust if needed
cp .env.example .env
```

## Run Locally (Development)

Starts both the Express API server (port 3000) and the Vite dev server (port 5173) concurrently with hot-reload:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

> The Vite dev server proxies `/api/*` requests to Express, so all API calls work seamlessly.

## Environment Variables

| Variable           | Default                                          | Description                    |
| ------------------ | ------------------------------------------------ | ------------------------------ |
| `PORT`             | `3000`                                           | Express server port            |
| `MONGODB_URI`      | `mongodb://127.0.0.1:27017/wiki-devops`          | MongoDB connection string      |
| `EDITOR_PASSWORD`  | `admin123`                                       | Password to access the editor  |
| `SESSION_SECRET`   | `dev-secret`                                     | Session encryption secret      |

## Production Build

```bash
# Build the React frontend
npm run build

# Start the Express server (serves both API and built frontend)
npm start
```

## Deploy with Docker

```bash
# Start both the app and MongoDB
docker compose up -d

# Open http://localhost:3000
```

To stop:

```bash
docker compose down
```

To remove data as well:

```bash
docker compose down -v
```

## Usage

1. Open the app and browse published pages on the home page.
2. Click **Login** and enter the editor password (`EDITOR_PASSWORD` env var, default `admin123`).
3. Once authenticated, you can **create**, **edit**, **delete**, and **publish/unpublish** pages.
4. Unpublished pages are only visible to authenticated editors.
