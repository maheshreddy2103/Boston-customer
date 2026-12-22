# Boston Picks Customer Portal

Separate customer-facing React application. The admin and staff workspace remains in the `boston-picks` repository.

## Shared services
- Frontend: GitHub Pages
- API: the shared Boston Picks backend hosted on Render
- Database: the existing Neon PostgreSQL database

## GitHub Pages setup
1. In repository Settings → Pages, set **Source** to **GitHub Actions**.
2. In Settings → Secrets and variables → Actions → Variables, add:
   - `VITE_API_BASE_URL`: the HTTPS base URL of the shared Render API (no trailing slash).
3. Push to `main`; the workflow builds and deploys the site.

The frontend does not contain database credentials. All data access goes through the shared API.

## Backend requirements
The API must allow credentialed CORS requests from:
`https://maheshreddy2103.github.io`

For browser sessions across GitHub Pages and Render, authentication cookies must use `SameSite=None; Secure`, and the API must return `Access-Control-Allow-Credentials: true` with the exact allowed origin. Do not use wildcard CORS with credentials.
