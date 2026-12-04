# Musée des réussites de l'Humanité (2006 → 2046)

Nuit de l'Info 2026, main subject.

- Site: https://nuit-musee-ruby.vercel.app
- API: https://nuit-musee.onrender.com (free tier: the first request after 15 min of inactivity takes ~50 s)

## Structure

```
apps/web    Next.js 16.5 (App Router, cacheComponents on, Tailwind 4)
apps/api    NestJS 11 + Prisma 6 + PostgreSQL (Neon)
content/    rooms, exhibits, tours (JSON). The seed reads from here.
```

## API

| Method | Route | Returns |
|---|---|---|
| GET | /rooms | all rooms, ordered |
| GET | /rooms/:slug | one room + its exhibits sorted by year |
| GET | /exhibits?q=&room=&year= | exhibits sorted by year, with their room. `q` searches title and summary |
| GET | /exhibits/:slug | one exhibit + its room |
| GET | /tours | all guided tours |
| GET | /tours/:slug | one tour + ordered steps, each with its exhibit and room |
| GET | /proposals | visitor proposals, newest first |
| POST | /proposals | create a proposal |

POST /proposals body:

```json
{ "title": "Le vaccin universel", "year": 2031, "description": "Une seule dose contre toutes les grippes." }
```

`title` 1–120 chars, `year` integer 2006–2046, `description` 1–1000 chars. Invalid input returns 400.

Room slugs: `climat-energie`, `sante-vivant`, `espace`, `ia-numerique`, `sport`, `archives-2046`.

## Défis: rules

Each défi has its **own repo** (that is what you submit) and is then **copied** into this repo to be integrated in the museum.

| Défi | Path in the museum | Route | Linked from |
|---|---|---|---|
| Cyber Escape | `apps/web/src/app/archives/escape/` | `/archives/escape`: the story, the file and the terminal app (https://5e1408579d0a7b507e9f72e5805c9a31.vercel.app/), flag submission | Archives 2046 room, red door in the 3D world |
| Decathlon | `apps/web/src/app/sport/` | `/sport`, `/sport/[productId]` | Sport room, Decathlon board in the 3D world |
| Casino (CGI) | `apps/web/src/components/casino/` | `/casino` and the Santé & Vivant room page | the Discovery Wheel in the 3D hall |
| MCP | own repo, calls the API above | `/ia` | IA & Numérique room, MCP board in the 3D world |

All four are listed at `/defis`, from `CHALLENGES` in `apps/web/src/lib/challenges.ts`. `/` opens the 3D world (static files in `apps/web/public/monde`, also served at `/monde`, see its README); the text museum starts at `/salles`.

1. Use the **same versions** as `apps/web`: copy its `package.json`, `next.config.ts` and `tsconfig.json` into your repo.
2. Put all your code **inside your folder**, at the exact path above. Data (JSON) and route handlers too. Never edit files outside it.
3. Read the API through `process.env.NEXT_PUBLIC_API_URL`, never a hardcoded URL.
4. `cacheComponents` is on: a page that fetches uncached data must be inside a `<Suspense>` boundary or have a `loading.tsx` next to it, otherwise the build fails.
5. Cyber Escape: check answers **server-side** in a route handler inside your folder (`archives/escape/api/check/route.ts`), comparing hashes. Never put flags in client code.
6. Tell the leader your final route so the room button can point to it.
7. After **03:00**, fixes go into your défi repo first, then get copied again. The submitted repo and the live site must stay identical.

## Run locally

```bash
cd apps/api
npm install
npx prisma migrate dev
npm run seed
npm run start:dev        # http://localhost:3001

cd apps/web
npm install
npm run dev              # http://localhost:3000
```

`apps/api/.env`: `DATABASE_URL`, `PORT`, `CORS_ORIGIN`
`apps/web/.env.local`: `NEXT_PUBLIC_API_URL`
