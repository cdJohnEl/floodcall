# Devpost page text

**Name:** FloodCall

**Tagline:** Flood warnings exist. FloodCall phones the family by the river, in their language, with a plan.

**Track:** Healthcare & Environmental

**Try it:** https://floodcall.vercel.app

**Code:** https://github.com/cdJohnEl/floodcall

## Inspiration

In 2022, floods in Nigeria killed more than 600 people and displaced about 1.3 million, according to the federal government ([Leadership](https://leadership.ng/2022-flood-603-dead-1-3m-displaced-across-nigeria-federal-govt/)). The 2026 Annual Flood Outlook put 14,118 communities in 266 local government areas at high risk ([ThisDay](https://www.thisdaylive.com/2026/04/16/fg-unveils-2026-outlook-14000-communities-across-266-lgas-in-33-states-face-high-flood-risk/)).

The forecasts exist. The hard part is the last mile. Many households hear a warning, but few act on it, because they lack resources, clear options or support to leave ([PreventionWeb](https://www.preventionweb.net/drr-community-voices/early-warning-early-action-how-nigerias-flood-forecasts-can-save-lives)). Nigeria has a flood dashboard and a smartphone app, but many riverside families have basic phones. A phone call still reaches them.

## What it does

- **Watches the river.** It follows modelled daily flow at 28 points on the Niger and Benue, for 32 real communities.
- **Decides with plain code.** Each river point has its own Watch, Warning and Danger level, set from 25 years of history. Only Warning and Danger start calls.
- **Phones each household.** The call gives that family its own plan: who moves first, which way to go, and by when. It speaks Hausa, Yoruba, Igbo, Pidgin or English.
- **Listens.** "Press 1 if you heard this. Press 2 if you need help leaving."
- **Sends help to the right door.** Officials see a map and a list of everyone who pressed 2, highest risk first, with a one-page report to print.

The demo replays August to October 2022. The alert moves down the Benue in late August and reaches Lokoja at Warning on 14 September and Danger on 24 September. The year 2022 was kept out when the levels were set.

## How we built it

- **River data:** Copernicus GloFAS through the Open-Meteo Flood API. Python fits 2, 5 and 20-year flood levels, and 1,000 resamples show how sure each level is.
- **Right river, not the nearest creek:** the model's grid is about 5 km wide, and plain town coordinates often landed on a creek. Our code looks for the nearest cell carrying the main river.
- **High ground:** terrain data gives the nearest ground at least 15 m higher, on the community's own side of the river.
- **Plans:** Claude writes each plan with blanks where the place, distance and deadline go. Code fills the blanks and checks the plan for made-up names, untrue facts and missing deadlines. If it fails twice, a fixed template is used.
- **Voices:** open text-to-speech models, run on a normal computer. We ran each clip through a separate speech recogniser to catch dropped or garbled words.
- **App:** Next.js on Vercel, MapLibre for the map, Supabase as an optional database.

## Challenges

- The river service documents history from 1984, but returned nothing before 1997. We used 25 years and say so.
- OpenStreetMap lists almost no schools near these villages, so we could not name real shelters. We used terrain instead of inventing any.
- One AI voice sounded fine but left out "press 2 if you need help". Only an automated listening test caught it.

## What we are proud of

Every number on screen can be traced to a rule you can read, and the AI has no say in when to call.

## What it does not prove yet

- The replay uses flows modelled after the event. They are not gauge readings, and not the forecast available in 2022. It shows how alerts would have been triggered, not a proven lead time.
- Households are fictional and their answers are simulated until you press a key.
- Translations and voices need review by native speakers.
- High ground is not an official shelter, and the delta is less certain.
- The demo cannot place real calls. Real use needs consent and a partner such as a state emergency agency.

## What's next

Native speakers to review every line. A pilot with one community and its emergency agency. Archived forecasts, to measure real warning time. More languages, starting with Ijaw and Igala.

## Every tool we used

**AI tools**
- Claude (Anthropic): planning, code, call plans, translations, this text, and the optional live plan writer (`claude-sonnet-5-6`)
- YarnGPT2 (Apache-2.0): Igbo voice
- MMS-TTS by Meta (CC BY-NC 4.0): Hausa, Yoruba, Pidgin and English voices
- MMS speech recognition by Meta (CC BY-NC 4.0): checking the clips
- WavTokenizer and OuteTTS: used by YarnGPT2
- PyTorch and Hugging Face Transformers: running the voice models

**Data**
- Copernicus GloFAS, Open-Meteo Flood API, OpenStreetMap with Nominatim and Overpass, AWS Terrain Tiles

**App**
- Next.js, React, TypeScript, Tailwind CSS, MapLibre GL, OpenFreeMap, OpenMapTiles, Supabase, Anthropic SDK, Zod, Vercel, Encode Sans, Andika

**Jobs and tests**
- Python, NumPy, SciPy, Pillow, FFmpeg, Vitest, PGlite, Playwright, tsx

**Built with tags:** nextjs, react, typescript, tailwindcss, maplibre, supabase, vercel, python, numpy, claude, open-meteo, openstreetmap
