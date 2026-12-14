# Portfolio

Personal portfolio website.

| Folder | What | Stack |
|---|---|---|
| [`frontend/`](frontend) | The website | Astro 7, TypeScript 6, React 19 (islands), Tailwind CSS 3 |
| [`backend/`](backend) | API for projects and the contact form | .NET 11 Minimal API, EF Core + SQLite, Resend |

The frontend is a static site: project pages are generated at build time from the API.
The contact form posts to the API from the browser.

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

## Configuration

API secrets are kept out of the repo (user-secrets locally, environment variables in production):

```bash
cd backend/PortfolioApi
dotnet user-secrets set Resend:ApiToken "<resend api key>"
dotnet user-secrets set Email:AdminTo "<where contact messages go>"
```

Production env vars: `Resend__ApiToken`, `Email__AdminTo`. Other settings are in
`backend/PortfolioApi/appsettings.json` (`Email:From` must be on a domain verified in Resend).

Frontend: `PUBLIC_API_URL` (see `frontend/.env.example`), defaults to `http://localhost:5080`.
Optional `BUILD_API_URL` overrides where the build fetches project data (used in CI).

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

The API must be running during the build.

## Deployment

| Part | Host | Deployed by | URL |
|---|---|---|---|
| Website (static) | Cloudflare Pages | [`deploy-frontend.yml`](.github/workflows/deploy-frontend.yml), on every push to `main` | `https://johnprokopos.com` |
| API | Fly.io (Docker) | [`deploy-api.yml`](.github/workflows/deploy-api.yml), on pushes to `main` that touch `backend/PortfolioApi/` | `https://api.johnprokopos.com` |

Both workflows can also be run by hand from the Actions tab.

**How the frontend build gets its data.** The workflow starts the API inside the GitHub runner
(from the same commit's `projects.seed.json`) and builds against it with `BUILD_API_URL=http://localhost:5080`.
`PublicBaseUrl` is set to the public API URL, so project image links point there, and
`PUBLIC_API_URL` is baked into the browser code for the contact form. The build does not depend on the live API.

**Static files.** Everything in `frontend/public/` is copied as is, so `frontend/public/words/<id>.jpg`
is served at `https://johnprokopos.com/words/<id>.jpg`. Pushing new word entries to `main` redeploys the site.

**SQLite.** The project data is read-only and comes from `projects.seed.json`, so the database lives
inside the container and is recreated from the seed on each start. No volume is needed.
To change projects, edit the seed and push.

**Cold starts.** The Fly machine stops when idle (`min_machines_running = 0`) and starts on the next request,
which takes a second or two. Project images on the site and the contact form go through the API.
To keep it always on (about $2/month), set `min_machines_running = 1` in `backend/PortfolioApi/fly.toml`.

### One-time setup

**Fly.io (API)**

1. Install `flyctl` and log in: `brew install flyctl && fly auth login`.
2. Create the app (the name must match `app` in `backend/PortfolioApi/fly.toml`; change both if it is taken):

   ```bash
   cd backend/PortfolioApi
   fly apps create johnprokopos-api
   fly secrets set Resend__ApiToken="<resend api key>" Email__AdminTo="<where contact messages go>"
   fly deploy
   ```

3. Custom domain: `fly certs add api.johnprokopos.com`, then add the DNS records it prints
   (a `CNAME` for `api` to `johnprokopos-api.fly.dev`).
4. Create a deploy token for GitHub: `fly tokens create deploy -x 999999h`.

**Cloudflare Pages (website)**

1. In the Cloudflare dashboard: Workers & Pages → Create → Pages → *Direct Upload*, name the project
   (e.g. `johnprokopos`) and set its production branch to `main`. Do not connect Git: GitHub Actions builds and uploads.
2. Custom domains → add `johnprokopos.com` (and `www.johnprokopos.com`). This is easiest when the domain's DNS is on Cloudflare.
3. Create an API token: My Profile → API Tokens → *Create Token* → template *Edit Cloudflare Workers*,
   or a custom token with **Account → Cloudflare Pages → Edit**. Note your Account ID (Workers & Pages overview).

**GitHub** (repo → Settings → Secrets and variables → Actions)

| Name | Kind | Value |
|---|---|---|
| `FLY_API_TOKEN` | Secret | the Fly deploy token |
| `CLOUDFLARE_API_TOKEN` | Secret | the Cloudflare API token |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | your Cloudflare account ID |
| `PUBLIC_API_URL` | Variable | `https://api.johnprokopos.com` |
| `CLOUDFLARE_PAGES_PROJECT` | Variable | the Pages project name |

Production settings that are not secret (CORS origins, `PublicBaseUrl`, forwarded headers) are in the
`[env]` section of `backend/PortfolioApi/fly.toml`. Secrets live only in Fly and GitHub, never in the repo.

### Order of the first deploy

1. Fly app, secrets and `fly deploy` (or run *Deploy API* after the secrets are in GitHub).
2. GitHub secrets and variables.
3. Run *Deploy frontend* from the Actions tab.
4. Point the domains and check `https://api.johnprokopos.com/api/projects` and the site.
