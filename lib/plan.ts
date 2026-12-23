import { BANK, DEADLINE, DIRS, FAMILY, LANG_NAME, MENU, ROUTE, SAFE_POINT, deadlineKey, distance } from "./lang";
import type { AlertKind, Community, Household, Need, Plan } from "./types";

export const TOKENS = ["{{FAMILY}}", "{{COMMUNITY}}", "{{SAFE_POINT}}", "{{ROUTE}}", "{{DEADLINE}}"] as const;
export const NEEDS: Need[] = ["children", "elderly", "disabled", "livestock", "boat"];

/** What is true about this household. Everything the plan may mention comes from here. */
export function needsOf(h: Household): Need[] {
  return NEEDS.filter((n) => (n === "boat" ? h.boat : n === "livestock" ? !!h.livestock : (h[n] as number) > 0));
}

/** The fixed fallback plan. Deterministic, no AI. */
export function templatePlan(h: Household, kind: AlertKind): Plan {
  const make = (l: Household["language"]) => {
    const b = BANK[l], n = needsOf(h);
    const move = (["children", "elderly", "disabled"] as Need[]).filter((x) => n.includes(x)).map((x) => b[x]);
    move.push(b.pack);
    if (n.includes("livestock")) move.push(b.livestock);
    return { b, move, boat: n.includes("boat") ? ` ${b.boat}` : "", n };
  };
  const { b, move, boat, n } = make(h.language), e = make("en");
  return {
    language: h.language, opening: b[kind], move_first: move, route_line: b.route, safe_point_line: b.safe,
    closing: b.close + boat, facts_used: n,
    english_gloss: [e.b[kind], ...e.move, e.b.route, e.b.safe, e.b.close + e.boat].join(" "),
  };
}

export const planLines = (p: Plan) => [p.opening, ...p.move_first, p.route_line, p.safe_point_line, p.closing];

function fill(text: string, h: Household, c: Community, kind: AlertKind, l = h.language, hour?: number) {
  const dir = DIRS[l];
  const v: Record<string, string> = {
    "{{FAMILY}}": FAMILY[l](h.name), "{{COMMUNITY}}": c.name, "{{SAFE_POINT}}": SAFE_POINT[l](dir[c.safe.dir], c.name),
    "{{ROUTE}}": ROUTE[l](dir[h.dir], distance(l, h.safe_km)), "{{DEADLINE}}": DEADLINE[l][deadlineKey(kind, hour)],
  };
  const out = text.replace(/\{\{[A-Z_]+\}\}/g, (t) => v[t] ?? t);
  return out.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, a, b) => a + b.toUpperCase());
}
/** Code, not the AI, puts in names, places, distances and deadlines. */
export function renderPlan(p: Plan, h: Household, c: Community, kind: AlertKind, hour?: number) {
  return {
    spoken: fill(planLines(p).join(" "), h, c, kind, h.language, hour), menu: MENU[h.language],
    english: fill(p.english_gloss, h, c, kind, "en", hour), englishMenu: MENU.en,
  };
}

/** Plain-code checks on every plan. An empty list means the plan may be spoken. */
export function checkPlan(p: Plan, h: Household): string[] {
  const err: string[] = [], text = planLines(p).join(" "), all = `${text} ${p.english_gloss}`;
  if (p.language !== h.language) err.push(`Wrong language: ${p.language}, expected ${h.language}.`);
  for (const t of TOKENS) if (!text.includes(t)) err.push(`Missing ${t}.`);
  for (const t of all.match(/\{\{[^}]*\}\}/g) ?? []) if (!(TOKENS as readonly string[]).includes(t)) err.push(`Unknown token ${t}.`);
  for (const t of ["{{SAFE_POINT}}", "{{DEADLINE}}"]) if (!p.safe_point_line.includes(t)) err.push(`safe_point_line must contain ${t}.`);
  if (!p.route_line.includes("{{ROUTE}}")) err.push("route_line must contain {{ROUTE}}.");
  if (/\d/.test(all)) err.push("Contains a number written by the AI.");
  // a capitalised word inside a sentence is treated as a possible made-up place or name
  for (const s of all.replace(/\{\{[A-Z_]+\}\}/g, "token").split(/[.!?]\s*/))
    for (const w of s.trim().split(/\s+/).slice(1)) if (/^\p{Lu}/u.test(w) && !/^FloodCall/.test(w) && w !== "I") err.push(`Possible made-up name: ${w}.`);
  const truth = needsOf(h);
  for (const f of p.facts_used) if (!truth.includes(f)) err.push(`Not true for this household: ${f}.`);
  for (const f of truth) if (f !== "boat" && f !== "livestock" && !p.facts_used.includes(f)) err.push(`Does not cover: ${f}.`);
  if (!h.boat && /\b(boat|canoe)/i.test(p.english_gloss)) err.push("Mentions a boat this household does not have.");
  if (/\b(rescue (team|boat)|we will (come|send|rescue)|ambulance)/i.test(p.english_gloss)) err.push("Promises help that is not arranged.");
  const n = text.split(/\s+/).length;
  if (n < 30 || n > 125) err.push(`Length ${n} words, expected 30 to 125.`);
  return [...new Set(err)];
}

const str = { type: "string" } as const;
export const PLAN_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["language", "opening", "move_first", "route_line", "safe_point_line", "closing", "english_gloss", "facts_used"],
  properties: {
    language: { type: "string", enum: ["ha", "yo", "ig", "pcm", "en"] }, opening: str, move_first: { type: "array", items: str },
    route_line: str, safe_point_line: str, closing: str, english_gloss: str,
    facts_used: { type: "array", items: { type: "string", enum: NEEDS } },
  },
};

export function planPrompt(h: Household, kind: AlertKind) {
  const system = `You write short flood evacuation calls for one household in Nigeria. A person will hear this once on a basic phone, possibly while frightened.

Rules
- Use only the facts in the household profile. Never add facts.
- Never write a place name, road, date, time, number or phone number. Use these tokens exactly: ${TOKENS.join(" ")}. Code replaces them with checked wording.
- {{ROUTE}} becomes a full instruction such as "go north, about two kilometres". {{SAFE_POINT}} becomes "the high ground north of the town". {{DEADLINE}} becomes a full phrase such as "before dark today".
- opening: greet {{FAMILY}}, say this is FloodCall, and state the danger to {{COMMUNITY}}.
- move_first: who and what moves first. People, then medicine, papers and water, then animals.
- route_line contains {{ROUTE}}. safe_point_line contains {{SAFE_POINT}} and {{DEADLINE}}.
- Cover the needs of children, elderly and disabled members when the profile has them.
- Never tell anyone to walk, swim or drive through moving water. closing warns against it.
- Mention a boat only if has_boat is true.
- Do not promise rescue, transport, food or shelter.
- Short sentences. Everyday words. Calm and firm. 65 to 90 words in total.
- Write every field except english_gloss in ${LANG_NAME[h.language]}. english_gloss is a faithful English translation of the whole call, using the same tokens.
- facts_used lists the profile needs you mentioned.`;
  const user = JSON.stringify({
    alert_level: kind, language: h.language,
    household: { adults: h.adults, children: h.children, elderly: h.elderly, disabled: h.disabled, livestock: h.livestock, has_boat: h.boat },
  });
  return { system, user };
}
