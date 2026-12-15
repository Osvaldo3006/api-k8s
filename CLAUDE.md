# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Learning and portfolio project: the Node.js/Express REST API from [`api-serverless`](https://github.com/Osvaldo3006/api-serverless) (users, products, product images on MySQL and S3), moved from AWS Lambda to Kubernetes. The goal is to practice secrets management, RBAC, a service mesh, ConfigMaps, Services, DaemonSets for monitoring, observability, and DevSecOps both in the cluster and in the pipelines, deployed with Helm and Argo CD.

- The working cluster is local: kind on Docker, inside WSL 2 (Ubuntu 24.04).
- EKS is written in Terraform and checked with `validate`, TFLint and Checkov only. It is never applied, for cost reasons.
- `api-serverless` is a separate repository and stays unchanged.

Work proceeds in phases, one branch and pull request per change. `app/` holds the API, imported from `api-serverless` (commit `f9c2906`) and adapted to run as a long-lived server in a container.

## Working agreements

- Everything in the repo (code, comments, docs, commit messages, branch names, PR descriptions) is in English.
- `main` is the default branch. Each change gets its own branch off `main` and uses Conventional Commits.
- Show the user the commit message and wait for approval before committing.
- Propose before changing anything. Each proposal covers one change: what changes, which files, and a short reason, a few lines at most. Wait for the user's approval before editing files or creating a branch, then do only what was approved. If the work turns out to need something the proposal didn't cover, stop and propose it.

## Environment

- Commands run inside WSL (`wsl -e bash -lc '...'` from Windows). The repository lives at `/home/osvaldo_dev/projects/api-k8s`.
- Node 24 comes from nvm, which non-interactive shells don't load: prefix Node commands with `. ~/.nvm/nvm.sh &&`.
- CLI tools are pinned and installed in `~/.local/bin`; versions are listed in `docs/tooling.md`. Update that file when a version changes.
- Never commit secrets: Vault unseal keys and root tokens stay outside the repository.
- The repository uses the SHA-256 object format, both locally and on GitHub. Some tools don't fully support it yet. Check each new tool that reads the repository (such as Argo CD, `actions/checkout`, Renovate and the scanners), and expect a failure there to come from the object format.

## App commands

Run from `app/`. Copy `.env.example` to `.env` for local runs.

```sh
npm ci --ignore-scripts
npm start                       # server on $PORT (3000); SIGTERM or SIGINT shuts it down cleanly
npm run migrate                 # apply pending migrations; exits 1 on failure
npm test                        # unit tests, no database needed
npm run test:integration        # needs MySQL; DB_USERNAME must be able to create users and grant privileges

npx jest tests/unit/server.test.js            # one file
```

For integration tests, a local MySQL in Docker is enough:

```sh
docker run -d --name api-mysql -p 127.0.0.1:3306:3306 -e MYSQL_ROOT_PASSWORD=<password> -e MYSQL_DATABASE=webapp mysql:8.4
```

Configuration is read from the environment only. `DB_USERNAME`/`DB_PASSWORD` are the credentials the process connects with: the API's data-only user for the server, an admin user for the migrator. When `APP_DB_USERNAME` and `APP_DB_PASSWORD` are both set, the migrator also creates or updates the API's user (`provisionAppUser`). `DB_TLS=true` turns on TLS verified against `certs/rds-global-bundle.pem`, for RDS.
