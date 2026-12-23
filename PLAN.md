# FloodCall: build plan

Status: approved and built on 23 Dec 2026. This is the original plan. Where the build differs, README.md is right: safe points are high ground from terrain data (OpenStreetMap had almost no schools there), and the voices are Meta MMS and YarnGPT2. Submissions close Sat 26 Dec, 5 PM Eastern (11 PM Lagos).

## 1. What the data test showed

I ran the threshold method on the live Open-Meteo Flood API before writing this plan.

**2022 at Lokoja, just below the confluence (cell 7.675, 6.725)**

| Level | Return period | Threshold (m³/s) | First crossed in 2022 |
|---|---|---|---|
| Watch | 2-year | 19,991 | 5 Sep |
| Warning | 5-year | 23,602 | 14 Sep |
| Danger | 20-year | 28,287 | 24 Sep |
| Peak | | 30,268 | 29 Sep |

2022 is not in the data used to fit the thresholds, so this is a fair test. In the 25 fitted years, Watch was reached in 15, Warning in 4 (1998, 1999, 2008, 2012) and Danger in 2 (1999, 2012).

**Changes to the brief**

1. **History starts in 1997, not 1984.** The docs say 1984, but the API returns empty values for 1984 to 1996 (tested at 9 points, and on both model versions at Lokoja). We fit 25 years, 1997 to 2021, and say so.
2. **Snapping must look for the main river.** Plain town coordinates failed. Idah, Onitsha and Yenagoa landed on creeks with median flows of 0 to 6 m³/s. Coordinates in Lokoja town landed on the Niger before the Benue joins, where 2022 never reached Danger.
3. **The flows are modelled, not recorded.** GloFAS reconstructs river flow with a model; these are not gauge readings. UI wording: "modelled river flows (GloFAS), not gauge readings, and not the forecast available at the time".
4. **The replay has no forecast ensemble.** The 50 members exist only for live forecasts. The replay shows a different, clearly labelled certainty (section 4).
5. **The delta is weaker.** The model shows about the same flow at Sagbama (14,881) as at Onitsha (14,751), so it seems not to split the Niger into its delta branches. Bayelsa communities carry a "lower confidence" tag.
6. **Live view will be quiet.** December is dry season. The demo opens on the 2022 replay, with live view one tap away.

## 2. Stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js App Router, TypeScript, Tailwind, on Vercel | As briefed |
| Map | MapLibre GL + OpenFreeMap tiles | No key to leak or run out |
| Database | Supabase (Postgres) | Relational data, SQL seeds |
| River job | Python (numpy), run once, output committed as JSON | The replay never waits on an API |
| Plans | Claude API, server only, `claude-sonnet-5-6`, JSON output | Generated once and cached |
| Audio | Pre-generated MP3s in `public/audio` | The demo never waits on a model |

River data, replay, plans and audio ship as static files. If Supabase is down or paused during judging, the replay and phone still work and call results stay in the browser.

Each visitor gets a demo session, so two judges never overwrite each other's key presses.

## 3. Folder structure

```
floodcall/
  app/
    page.tsx                  replay map (the opening screen)
    officials/page.tsx        dashboard and red list
    officials/export/page.tsx one-page print view
    enrol/page.tsx            community leader enrolment
    check/page.tsx            river cell checker (you approve snaps here)
    about/page.tsx            impact, sources, limits, responsible AI
    api/
      river/live/route.ts     cached live forecast
      calls/route.ts          save key presses
      households/route.ts     enrolment
      plans/route.ts          generate a plan (rate-limited)
  components/   map, slider, phone, dashboard, ui
  lib/
    alerts.ts                 alert level rules
    risk.ts                   risk score
    plan/schema.ts            JSON schema
    plan/prompt.ts
    plan/validate.ts          code checks on every plan
    plan/render.ts            fills in names and deadlines
  jobs/
    snap_cells.py
    thresholds.py
    replay_2022.py
    make_plans.ts
    make_audio.ts
  data/         communities, thresholds, replay, plans (JSON)
  public/audio/
  supabase/     schema.sql, seed.sql
  tests/        alerts, risk, plan validation, thresholds
```

## 4. Threshold method

1. **Snap.** Search a grid within 25 km of the community. Main-river cells are those carrying at least 70% of the largest flow found. Take the nearest one within 15 km; otherwise reject the community. Below a confluence, use the downstream cell. You approve each snap at `/check`.
2. **Annual maximum.** Highest daily flow each calendar year, 1997 to 2021. Skip years with under 330 valid days.
3. **Fit.** Gumbel distribution by L-moments, which is steadier than maximum likelihood on 25 values. Read off the 2, 5 and 20-year levels.
4. **Uncertainty.** Resample the 25 years 1,000 times and refit. This gives a range for each threshold. The 20-year level is the shakiest because it leans on only 25 years.
5. **Alert level.** Flow at or above the 2-year level is Watch, 5-year is Warning, 20-year is Danger. Stepping down needs 3 days below the line, so alerts don't flicker.

**Live rule:** Warning or Danger fires when at least 50% of the 50 forecast members cross that level within 10 days, or today's flow already has.

**Who gets called:** only Warning and Danger. Watch happens in more than half of years, and calling that often would teach people to ignore us.

**Certainty shown on each alert**
- Live: "38 of 50 forecasts cross the Danger level."
- Replay: "Flow is above the Danger line in 81% of threshold estimates." It is labelled as threshold certainty, not forecast certainty.
(Those numbers are examples.)

**False alarms:** each alert has an outcome (flooded, no flood, unknown) set by an official. The About page shows how often each level would have fired since 1997. A year counts as a real flood only when we have a source for it.

## 5. Data model

```sql
river_points   (id, lat, lon, river, threshold_2y, threshold_5y, threshold_20y,
                ranges jsonb, years_used int, confidence text)
communities    (id, name, state, lga, lat, lon, river_point_id, snap_km,
                snap_approved bool, osm_id)
safe_points    (id, community_id, name, kind, lat, lon, elevation_m, osm_id,
                status default 'demo_unverified')
routes         (id, community_id, safe_point_id, description, distance_km)
households     (id, community_id, session_id null, display_name, language,
                adults, children, elderly, disabled, livestock jsonb,
                has_boat, distance_km, lat, lon,
                is_fictional bool default true)
alerts         (id, community_id, date, mode, level, flow, certainty,
                certainty_kind, outcome default 'unknown')
plans          (id, household_id, level, language, plan jsonb, spoken_text,
                checks jsonb, native_reviewed bool default false,
                audio_path, audio_seconds)
calls          (id, session_id, alert_id, household_id, plan_id,
                status, key_pressed, called_at, answered_at)
```

`mode` is live or replay. Call `status` is not_called (grey), called (amber), heard (green) or needs_help (red). Row-level security is on, and browsers never write to tables directly; only our server routes do.

**Red list score (plain code):** no boat +3, disabled member +3 each, elderly +2 each, child +1 each (max 4), over 2 km from safety +2, over 5 km +4, Danger level +3. The dashboard shows the reasons next to the score.

**Seed:** about 30 real communities, 6 to 8 fictional households each. Safe points are real places from OpenStreetMap but are not official shelters, and the UI says so. Code checks that each sits higher than the community.

## 6. Household plan

The AI never writes a place name, date or time. It writes tokens, and code fills them in. A made-up place then has no way through unless the AI breaks the token rule, which the checks look for.

**System prompt**

```
You write short flood evacuation calls for one household in Nigeria.
A person will hear this once on a basic phone, possibly while frightened.

Rules
- Use only the facts in the household profile. Never add facts.
- Never write a place name, road, date, time or phone number.
  Use these tokens exactly: {{FAMILY}} {{COMMUNITY}} {{SAFE_POINT}}
  {{ROUTE}} {{DEADLINE}}
- Use {{SAFE_POINT}} and {{DEADLINE}} at least once each.
- Order: the danger, who and what moves first, the route, the safe
  point and the deadline.
- People come before animals, and animals before belongings.
- Name the needs of children, elderly or disabled members if present.
- Never tell anyone to walk, swim or drive through moving water.
- Suggest a boat only if has_boat is true.
- Do not promise rescue, transport, food or shelter.
- Short sentences. Everyday words. Calm and firm.
- 65 to 90 words in total.
- Write in {language}. Do not mix languages.
```

**Input:** level, language, household profile, distance band, route id.

**Output schema**

```json
{
  "language": "ha | yo | ig | pcm | en",
  "opening": "string",
  "move_first": ["string"],
  "route_line": "string containing {{ROUTE}}",
  "safe_point_line": "string containing {{SAFE_POINT}} and {{DEADLINE}}",
  "closing": "string",
  "english_gloss": "string",
  "facts_used": ["children", "elderly", "livestock"]
}
```

**Code checks**
1. Matches the schema; required tokens present; no unknown tokens.
2. No digits, and no capitalised word mid-sentence outside a small allowlist.
3. Every item in `facts_used` is true for this household.
4. No boat in the English gloss unless they have one.
5. Word count in range, then audio measured at 30 to 45 seconds.
6. On failure: one retry with the errors, then a fixed template.

**Deadline (plain code):** Danger means before dark today, or 10 AM tomorrow if the alert comes after 3 PM. Warning means 6 PM the next day. These are demo rules; an agency would set the real ones.

The menu line ("Press 1 if you heard this. Press 2 if you need help leaving.") is fixed text per language, never AI-written.

`english_gloss` lets officials and judges read each call. It is the AI's own translation, so it does not replace review by a native speaker.

## 7. Voice options

| | Hausa | Yoruba | Igbo | Pidgin | English | Catch |
|---|---|---|---|---|---|---|
| **YarnGPT hosted API** | yes | yes | yes | yes | Nigerian voices | Needs a key; price not confirmed |
| **YarnGPT2 open model** | yes | yes | yes | no | Nigerian accent | Needs a GPU (Colab); more setup |
| **ElevenLabs v4** | yes | yes | on its Igbo page, not in its docs list | not listed | Nigerian voices | 4,411 free credits left; no Hausa, Yoruba or Igbo voices came up in your account |

**Pick: YarnGPT hosted API**, the only one of the three that lists all five languages. It builds on the same project you named.
**Backup:** ElevenLabs for Hausa, Yoruba and English, and YarnGPT2 on Colab for Igbo.

The ElevenLabs credits reset on 26 Dec at about 1:21 AM Lagos.

**How much audio:** 10 hero plans, two per language, plus 5 menu prompts. Every other household shows its plan as text, marked "audio not generated". Before generating them all, we make one sample per language and you listen.

## 8. Design direction

A river control room, not a startup dashboard.

- The map fills the screen. The river is the one bright line, and its width follows the flow.
- Dark blue-green water tones, warm off-white text. Red, amber and green are used only for call states.
- Each state also has its own shape, so it reads for colour-blind viewers and in compressed video.
- The time slider is a flow chart: you drag along the 2022 curve and see the three danger lines.
- The phone is a basic keypad phone, because that is who we built this for.
- Works at 360 px wide.

## 9. Build order

| Step | What you can run at the end | Target (Lagos) |
|---|---|---|
| 1 | River cells, thresholds, 2022 replay data, tests | Wed 23 evening |
| 2 | Communities on the map; `/check` page for you to approve | Wed 23 night |
| 3 | Alert levels and the replay slider; first Vercel deploy | Thu 24 midday |
| 4 | Household plans with code checks | Thu 24 evening |
| 5 | Voice samples, then the hero audio | Fri 25 midday |
| 6 | On-screen phone and key presses | Fri 25 afternoon |
| 7 | Officials' dashboard and export; enrolment | Fri 25 night |
| 8 | About page, polish, README, Devpost text, video script | Sat 26 midday |
| | You record and upload the video | Sat 26 by 5 PM |
| | Submit, with 4 hours spare | Sat 26 by 7 PM |

**If we run late, cut in this order:** enrolment page, live forecast view, export page. Never cut the replay, phone or dashboard, since those three are the video.

**Left out:** real phone calls and archived GloFAS forecasts. Neither is needed for the demo.

## 10. Rules check

Checked against the Devpost pages: new project, tools listed, video of 3 minutes or less on YouTube or Vimeo with embedding on, code link, track chosen, four criteria at 25% each. If you have teammates, they must be added on Devpost too.

Tools to list so far: Claude, Next.js, Tailwind, MapLibre GL, OpenFreeMap, OpenStreetMap, Supabase, Vercel, Open-Meteo, Copernicus GloFAS, Python, NumPy, and the voice provider we choose.
