# ReloParity / Country-Compare

ReloParity is a Next.js App Router MVP for comparing salary equivalence, purchasing power, taxes, lifestyle costs, and relocation friction across countries and states/provinces.

## Run locally

```bash
npm install
cp .env.example .env
npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

The app includes a shareable route such as `/compare/harare-to-toronto-on` and a `POST /api/sync` stub for daily FX, monthly PPP/cost, annual tax, and monthly job-market refreshes.

## Structure

```text
app/
  api/sync/route.ts        # scheduled data refresh stub
  compare/[route]/page.tsx # SEO-friendly origin-to-target pages
  components/              # interactive comparison dashboard
  globals.css
lib/
  calculator.ts            # tax, PPP, FX, net pay, savings math
  data.ts                  # 12-location MVP seed dataset
prisma/
  schema.prisma            # locations, tax/cost profiles, jobs, hidden costs, snapshots
  seed.ts
```

Estimates are illustrative planning numbers, not tax advice. Replace seed data with sourced production data before launch.

