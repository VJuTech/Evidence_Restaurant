# Evidence Restaurant

Evidence Restaurant is a responsive MVC commerce and logistics web application built with Node.js, Express.js, EJS, pnpm and PostgreSQL.

## Run locally

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

When DATABASE_URL is not configured, the app uses an in-memory development store with seeded food and clothing products.

## Production

1. Copy `.env.example` to `.env`.
2. Configure `DATABASE_URL`, `JWT_SECRET` and service credentials.
3. Run `pnpm migrate`.
4. Run `pnpm start`.

## Test accounts

- Email: `admin@evidence.com`
- Password: `Admin123!`
- Login: `/admin-login`
- Dashboard: `/dashboard`

## Database rebuild

Run only against a disposable database: `psql "$DATABASE_URL" -f src/database/rebuild.sql`

## Main routes

- `/` Landing page
- `/menu` Food catalogue
- `/clothing` Clothing catalogue
- `/login` Customer login
- `/register` Customer registration
- `/cart` Shopping cart
- `/checkout` Checkout
- `/dashboard` Customer or management dashboard
- `/health` Health check

## Deployment

`render.yaml` provides the Render Web Service configuration. Configure PostgreSQL with `DATABASE_URL` and run migrations as a release step.
