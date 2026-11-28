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
