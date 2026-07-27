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

## Infrastructure Setup (Ansible)

Ansible provisions and configures the GCP infrastructure this app deploys to. Ansible does **not** support Windows as a control node, so it must run from a Linux environment.

**Prerequisites (do these once, outside the terminal):**
- A GCP project with billing enabled and the Compute Engine API enabled.
- A GCP service account with the `Compute Admin` and `Service Account User` roles, with a JSON key downloaded.

### 1. Windows only: install WSL2 + Ubuntu

macOS/Linux users can skip to step 2.

```powershell
wsl --install -d Ubuntu
```

Restart if prompted, then open the Ubuntu app once to set a Unix username/password. From now on, run every command below from inside that Ubuntu shell (`wsl` from PowerShell, or the Ubuntu app).

### 2. Create a Python virtual environment

Create it inside your Linux home directory (`~/...`), **not** on a Windows-mounted drive (`/mnt/c/...`) — Python venvs rely on symlinks that Windows-mounted filesystems don't support reliably, and creation will fail with permission errors there.

```bash
python3 -m venv ~/.venvs/wiki-devops
source ~/.venvs/wiki-devops/bin/activate
```

### 3. Install Ansible and the GCP collection

```bash
./ansible/setup.sh
```

Installs Ansible, the `google.cloud` collection, and prints both versions to verify (fails fast if your virtualenv isn't active).

### 4. Generate an SSH keypair

Used by Ansible to access the provisioned VM. Run inside WSL/Linux, not Windows:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519
```

### 5. Store the GCP service account key

Place the downloaded JSON key in `.creds/` at the repo root (already covered by `.gitignore`) — never commit it.

### 6. Create the secrets vault

`configure.yml` reads the app's secrets from an encrypted Ansible Vault file, which isn't in the repo yet:

```bash
ansible-vault create ansible/group_vars/vault.yml
```

Enter:
```yaml
vault_editor_password: <a real password>
vault_session_secret: <a long random string>
```

Save the vault password itself somewhere durable outside the repo (a password manager, or a local file) — never in the project itself including  `.env` or git.

> WSL note: if the repo lives on a Windows-mounted drive (`/mnt/c/...`), `ansible-vault create`/`edit` fails writing back to it (a drvfs permissions limitation). Create/edit the file at a native path instead (e.g. `~/vault.yml`), then `cp` it into `ansible/group_vars/vault.yml`.

### Running the playbooks

Each session: activate the venv, then `cd` into wherever this repo is checked out (e.g. `/mnt/c/Users/<you>/.../wiki-devops` on Windows/WSL) before running Ansible commands. `provision.yml` and `configure.yml` must run together in one command — `configure.yml` targets the host `provision.yml` registers dynamically, which only exists for the duration of a single run.

```bash
source ~/.venvs/wiki-devops/bin/activate
cd <path-to-this-repo>
ansible-playbook ansible/provision.yml ansible/configure.yml --vault-password-file <path-to-your-vault-password-file>
```

### GitHub Secrets for CI/CD

Two separate pipeline jobs need different secrets (repo Settings → Secrets and variables → Actions). The deploy step connects over SSH and runs `docker compose pull && docker compose up -d` on the VM directly — it does not re-run Ansible.

| Secret              | Used by            | Notes                                                          |
| -------------------- | ------------------ | --------------------------------------------------------------- |
| `GCP_VM_IP`          | SSH deploy step     | Printed at the end of `provision.yml` — re-save after every teardown/recreate, or the deploy step breaks silently |
| `SSH_PRIVATE_KEY`    | SSH deploy step     | Matches the public key Ansible injects into the instance's metadata |
| `DOCKERHUB_USERNAME` | Build-and-push step | Separate job, never touches the VM                              |
| `DOCKERHUB_TOKEN`    | Build-and-push step | Separate job, never touches the VM                              |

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
