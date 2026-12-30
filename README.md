# Portfolio

Personal portfolio website.

| Folder | What | Stack |
|---|---|---|
| [`frontend/`](frontend) | The website | Astro 7, TypeScript 6, React 19 (islands), Tailwind CSS 3 |
| [`backend/`](backend) | API for projects, words and the contact form | .NET 11 Minimal API, EF Core + SQLite, Resend |

The frontend is a static site: project pages are generated at build time from the API.
The contact form and the words page (`/articles/words`) call the API from the browser.

## Requirements

- [.NET 11 SDK](https://dotnet.microsoft.com/download/dotnet/11.0)
- Node.js 26 (see `frontend/.nvmrc`; with nvm: `nvm use`)

## Run locally

Start the API first (the frontend reads project data from it):

```bash
cd backend/PortfolioApi
dotnet run                     # http://localhost:5080
```

Then the website:

```bash
cd frontend
nvm use
npm install
npm run dev                    # http://localhost:4321
```

The SQLite database (`backend/PortfolioApi/Data/portfolio.db`) is created and seeded
from `Data/projects.seed.json` on first run.

Words are kept in their own database and images folder (`Data/words/`), which start empty. The `smarterByWords-v2`
script fills them through the API (`dotnet run publish.cs -- --sync`).

## Configuration

API secrets are kept out of the repo (user-secrets locally, environment variables in production):

```bash
cd backend/PortfolioApi
dotnet user-secrets set Resend:ApiToken "<resend api key>"
dotnet user-secrets set Email:AdminTo "<where contact messages go>"
dotnet user-secrets set Words:ApiKey "<key for publishing words>"
```

Production env vars: `Resend__ApiToken`, `Email__AdminTo`, `Words__ApiKey` (without it, publishing words is rejected). Other settings are in
`backend/PortfolioApi/appsettings.json` (`Email:From` must be on a domain verified in Resend).

Frontend: `PUBLIC_API_URL`, defaults to `http://localhost:5080` in dev. Production builds use the live API
(`frontend/.env.production`).

## API types

The API writes its OpenAPI spec to `backend/openapi/PortfolioApi.json` on every build.
After changing the API, regenerate the frontend types:

```bash
cd backend/PortfolioApi && dotnet build
cd ../../frontend && npm run api:types
```

## Build

```bash
cd frontend
npm run build                  # type-checks (astro check), then builds to dist/
```

The build reads the projects from the live API.

## Deployment

### Website

Cloudflare Pages builds and publishes the site on every push to `main` (root directory `frontend`,
build command `npm run build`, output `dist`). After deploying the API with changed projects, rebuild the site:
Cloudflare dashboard → the Pages project → *Deployments* → *Retry deployment*.

### API

The API runs in Docker on a Hetzner server, next to other apps: a shared Caddy (`/srv/platform`) handles
https and forwards `portfolio-api.giannisprokopos.com` to the container. The app lives in `/srv/apps/portfolio`.

One-time setup:

1. DNS: an `A` record `portfolio-api` pointing to the server's IP (in Cloudflare: *DNS only*).
2. On the server, create `/srv/apps/portfolio/.env` with the values of [`deploy/.env.example`](deploy/.env.example).
3. Locally, copy `deploy/deploy.env.example` to `deploy/deploy.env` and fill it in.

Then, to deploy the last commit:

```bash
deploy/deploy.sh
```

The projects database is recreated from `projects.seed.json` in every new container, so to change projects,
edit the seed, commit and deploy. Words live in the `words` Docker volume and survive deployments.
