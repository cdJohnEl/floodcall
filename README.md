# FloodCall

Flood warnings exist. FloodCall makes sure they reach the family by the river, in their language, with a plan, in time.

FloodCall phones riverside households before a flood, tells each one what to do in Hausa, Yoruba, Igbo, Pidgin or English, and shows officials who got the warning and who still needs help leaving. Built for GenHacks 2026, Healthcare & Environmental track.

**This is a demo.** Households are fictional, translations need review by native speakers, and it cannot place real phone calls.

## Run it

You need Node 22 or newer. No keys are required.

```bash
npm install
npm run dev
```

Open http://localhost:3000, press **Play 2022**, and answer the phone when it rings.

| Command | What it does |
|---|---|
| `npm test` | Alert rules, plan checks, Claude fallback, database schema and seed |
| `npm run typecheck` | TypeScript check |
| `npm run build` then `npm start` | Production build |

The map background needs internet. Everything else in the replay ships with the code.

## Put it online

1. Create an empty public GitHub repo, then from this folder:
   ```bash
   git init && git add . && git commit -m "FloodCall"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/floodcall.git
   git push -u origin main
   ```
2. On vercel.com choose **Add New > Project**, pick the repo and press **Deploy**. No settings are needed.

## Optional extras

Copy `.env.example` to `.env.local`, or add the same names in Vercel under **Settings > Environment Variables**. Never commit real keys.

**Live Claude plans.** Set `ANTHROPIC_API_KEY`. "Rewrite with Claude" on the Enrol page then works. It is limited to 5 plans an hour per visitor and 60 a day. The limit is counted in memory on each server instance, so also set a spend limit in the Claude Console.

**Database.** Create a Supabase project, run `supabase/schema.sql` in its SQL editor, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then run `npm run seed`. Key presses, enrolled households, new plans and flood outcomes are then saved per visitor. Without it they stay in the visitor's browser. The app reads its map data from the files in `data/`, not from the database.

## How it works

1. **River.** `jobs/build_river.py` finds the nearest model cell that carries the main river, downloads daily flow from 1997 to 2022, and fits 2, 5 and 20-year levels (Gumbel, L-moments) on 1997 to 2021. The year 2022 is kept out as a test.
2. **Alerts.** `lib/alerts.ts` turns flow into Watch, Warning or Danger. Levels rise at once and fall after 3 calm days. Only Warning and Danger start calls.
3. **Certainty.** The replay shows how many of 1,000 refitted thresholds the flow is above. Live view counts how many of 50 forecasts cross the level.
4. **High ground.** `jobs/build_communities.py` searches terrain data for the nearest ground at least 15 m higher, on the same side of the river and farther from it.
5. **Plans.** Claude writes with tokens such as `{{SAFE_POINT}}`. `lib/plan.ts` checks the plan, then code fills in places, distances and deadlines. Two failures mean a fixed template is used.
6. **Calls.** The on-screen phone plays the clip and takes 1 or 2. Those answers feed the help list and the one-page report.

The five featured calls (Loko, Lokoja twice, Atani, Sagbama) have plans written by Claude during the build and AI voices made ahead of time. The other households use the fixed template and show text.

## Folders

```
app/          pages and server routes
components/   map, river curve, phone, dashboard
lib/          alert rules, plan checks, languages, data
data/         river history, communities, households, plans
jobs/         scripts that made the data (run once, results saved)
supabase/     database schema
tests/        automated tests
docs/         Devpost text and video script
```

## Rebuild the data

Not needed to run the app. With Python 3 and `pip install -r jobs/requirements.txt`, in this order: `jobs/fetch_places.py`, `jobs/fetch_osm.py`, `jobs/build_river.py`, `jobs/build_communities.py`. The history download uses most of Open-Meteo's free daily allowance. Raw downloads go in `data/raw`, which is not included. The voice steps are at the top of `jobs/make_audio.py`.

## Limits

- The replay uses flows modelled by GloFAS after the event. They are not gauge readings and not the forecast available in 2022, so this is not a proven lead time.
- The flow service returned nothing before 1997, so the 20-year level leans on 25 years.
- In the delta the model carries the whole Niger in one channel, and tree cover can look like high ground.
- High ground is not an official shelter. Nobody has walked the routes.

## Data and licences

River flow: Copernicus GloFAS via Open-Meteo (non-commercial use). Places and rivers: © OpenStreetMap contributors, ODbL. Map tiles: OpenFreeMap, OpenMapTiles. Terrain: AWS Terrain Tiles. Voices: see `docs/DEVPOST.md`. Fonts: Encode Sans and Andika, SIL Open Font License.
