# Boston Picks Customer Portal

Independent customer-facing React application. The staff and administrator website remains in the `boston-picks` repository. Both sites use the existing shared Boston Picks API and PostgreSQL database; this project does not include database credentials or a second backend.

## Run locally

```sh
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the existing shared Render API URL. Do not invent a URL or put credentials in this frontend. Customer sign-in, invitation activation, account updates, projects, milestones, updates and support tickets require the API to be available.

## GitHub Pages

The app is built at `/Boston-customer/` and deployed from `main` by `.github/workflows/pages.yml`.

In repository Settings → Secrets and variables → Actions → Variables, set `VITE_API_BASE_URL` to the existing shared API base URL (HTTPS, without a trailing slash). No API secrets belong in GitHub variables or frontend code.

## Shared service configuration

The existing Render API must:

- Allow credentialed CORS from `https://maheshreddy2103.github.io` (the staff and customer Pages apps share this origin).
- Set secure `SameSite=None` session cookies for production cross-site requests.
- Use the existing PostgreSQL `DATABASE_URL`.
- Set `CUSTOMER_APP_URL=https://maheshreddy2103.github.io/Boston-customer` for customer activation links.
- Configure SMTP to send invitations.

Accounts are invitation-only; public self-registration is disabled. A customer session returns only the account's own projects, milestones, project updates, support requests, and ticket conversations. Backend authentication and ownership checks, not browser storage, control access.
