# Wiki

A simple wiki application built with React, Express, TypeScript, and MongoDB.

## Prerequisites

- Node.js 20+
- MongoDB running locally (default: `mongodb://127.0.0.1:27017/wiki-devops`)

## Setup

```bash
npm install
cp .env.example .env
```

## Run Locally (Development)

Starts both the Express API server (port 3000) and the Vite dev server (port 5173) concurrently with hot-reload:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

> The Vite dev server proxies `/api/*` and `/uploads/*` requests to Express.

## Production Build

```bash
npm run build
npm start
```

The Express server serves both the API and the built frontend on port 3000.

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

## Environment Variables

| Variable           | Default                                          | Description                    |
| ------------------ | ------------------------------------------------ | ------------------------------ |
| `PORT`             | `3000`                                           | Express server port            |
| `MONGODB_URI`      | `mongodb://127.0.0.1:27017/wiki-devops`          | MongoDB connection string      |
| `EDITOR_PASSWORD`  | `admin123`                                       | Admin key for creating editors |
| `SESSION_SECRET`   | `dev-secret`                                     | Session encryption secret      |

## Usage

1. Open the app and browse published pages on the home page.
2. Click **Register** to create an editor account (requires `EDITOR_PASSWORD`).
3. Once authenticated, you can **create**, **edit**, **delete**, and **publish/unpublish** pages.
4. Unpublished pages are only visible to authenticated editors.
5. Use the Markdown editor toolbar to format content, add images, and preview.
6. Page history is automatically saved — view, compare, and restore previous versions.
