import type { AlertKind, Dir, Lang, Need } from "./types";

/* Fixed wording. Names, directions, distances, deadlines and the key-press menu always come from
   here, never from the AI. All non-English lines still need review by a native speaker. */

export const LANG_NAME: Record<Lang, string> = { ha: "Hausa", yo: "Yoruba", ig: "Igbo", pcm: "Pidgin", en: "English" };

export const FAMILY: Record<Lang, (n: string) => string> = {
  en: (n) => `${n} family`, ha: (n) => `iyalin ${n}`, yo: (n) => `ìdílé ${n}`, ig: (n) => `ezinụlọ ${n}`, pcm: (n) => `${n} family`,
};

export const DIRS: Record<Lang, Record<Dir, string>> = {
  en: { N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west" },
  pcm: { N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west" },
  ha: { N: "arewa", NE: "arewa maso gabas", E: "gabas", SE: "kudu maso gabas", S: "kudu", SW: "kudu maso yamma", W: "yamma", NW: "arewa maso yamma" },
  yo: { N: "àríwá", NE: "àríwá ìlà-oòrùn", E: "ìlà-oòrùn", SE: "gúúsù ìlà-oòrùn", S: "gúúsù", SW: "gúúsù ìwọ̀-oòrùn", W: "ìwọ̀-oòrùn", NW: "àríwá ìwọ̀-oòrùn" },
  ig: { N: "ugwu", NE: "ugwu ọwụwa anyanwụ", E: "ọwụwa anyanwụ", SE: "ndịda ọwụwa anyanwụ", S: "ndịda", SW: "ndịda ọdịda anyanwụ", W: "ọdịda anyanwụ", NW: "ugwu ọdịda anyanwụ" },
};

const NUM: Record<Lang, string[]> = {
  en: ["", "one", "two", "three", "four", "five", "six"], pcm: ["", "one", "two", "three", "four", "five", "six"],
  ha: ["", "ɗaya", "biyu", "uku", "huɗu", "biyar", "shida"], yo: ["", "kan", "méjì", "mẹ́ta", "mẹ́rin", "márùn-ún", "mẹ́fà"],
  ig: ["", "otu", "abụọ", "atọ", "anọ", "ise", "isii"],
};
export function distance(l: Lang, km: number): string {
  const n = Math.min(6, Math.max(1, Math.round(km))), less = km < 0.75, w = NUM[l][n];
  if (l === "en") return less ? "less than one kilometre" : `about ${w} kilometre${n > 1 ? "s" : ""}`;
  if (l === "pcm") return less ? "e no reach one kilometre" : `e be like ${w} kilometre`;
  if (l === "ha") return less ? "bai kai kilomita ɗaya ba" : `kusan kilomita ${w}`;
  if (l === "yo") return less ? "kò tó kìlómítà kan" : `ó tó bíi kìlómítà ${w}`;
  return less ? "o rughị otu kilomita" : `ihe dị ka kilomita ${w}`;
}

export const SAFE_POINT: Record<Lang, (d: string, c: string) => string> = {
  en: (d, c) => `the high ground ${d} of ${c}`, pcm: (d, c) => `the high ground for ${d} side of ${c}`,
  ha: (d, c) => `tudun da ke ${d} da ${c}`, yo: (d, c) => `ibi gíga tó wà ní ${d} ${c}`, ig: (d, c) => `ebe dị elu dị na ${d} ${c}`,
};
export const ROUTE: Record<Lang, (d: string, km: string) => string> = {
  en: (d, k) => `go ${d}, ${k}`, pcm: (d, k) => `go ${d} side, ${k}`, ha: (d, k) => `ku nufi ${d}, ${k}`,
  yo: (d, k) => `ẹ lọ sí ${d}, ${k}`, ig: (d, k) => `gaanụ n'akụkụ ${d}, ${k}`,
};

export type DeadlineKey = "warning" | "danger" | "danger_late";
export const DEADLINE: Record<Lang, Record<DeadlineKey, string>> = {
  en: { warning: "by six o'clock tomorrow evening", danger: "before dark today", danger_late: "by ten o'clock tomorrow morning" },
  pcm: { warning: "before six o'clock tomorrow evening", danger: "before night reach today", danger_late: "before ten o'clock tomorrow morning" },
  ha: { warning: "kafin ƙarfe shida na yammacin gobe", danger: "kafin duhu ya yi yau", danger_late: "kafin ƙarfe goma na safiyar gobe" },
  yo: { warning: "kí aago mẹ́fà ìrọ̀lẹ́ ọ̀la tó lù", danger: "kí ilẹ̀ tó ṣú lónìí", danger_late: "kí aago mẹ́wàá àárọ̀ ọ̀la tó lù" },
  ig: { warning: "tupu elekere isii nke mgbede echi", danger: "tupu chi ejie taa", danger_late: "tupu elekere iri nke ụtụtụ echi" },
};
/** Demo rule. A real emergency agency would set its own deadlines. */
export const deadlineKey = (k: AlertKind, hour = 8): DeadlineKey => (k === "warning" ? "warning" : hour >= 15 ? "danger_late" : "danger");

export const MENU: Record<Lang, string> = {
  en: "Press one if you heard this. Press two if you need help leaving.",
  pcm: "Press one if you don hear dis message. Press two if you need help to comot.",
  ha: "Danna ɗaya idan kun ji wannan saƙo. Danna biyu idan kuna buƙatar taimako don ku tashi.",
  yo: "Ẹ tẹ ení bí ẹ bá ti gbọ́ ìkìlọ̀ yìí. Ẹ tẹ èjì bí ẹ bá nílò ìrànlọ́wọ́ láti kúrò.",
  ig: "Pịa otu ma ọ bụrụ na unu anụla ozi a. Pịa abụọ ma ọ bụrụ na unu chọrọ enyemaka ịpụ.",
};

/** Fixed template lines: used when no AI plan exists or an AI plan fails its checks twice. */
export const BANK: Record<Lang, Record<Need | "warning" | "danger" | "pack" | "route" | "safe" | "close", string>> = {
  en: {
    warning: "Hello {{FAMILY}}. This is FloodCall. The river is rising and may flood {{COMMUNITY}}.",
    danger: "Hello {{FAMILY}}. This is FloodCall. The river is very high and {{COMMUNITY}} is likely to flood. Leave today.",
    children: "Move the children first.", elderly: "Help the older people to leave early.",
    disabled: "Stay with the person who needs help to move.", livestock: "Then move your animals, if there is time.",
    boat: "If you use your boat, leave before the water gets fast.", pack: "Take medicine, papers and drinking water.",
    route: "From your house, {{ROUTE}}.", safe: "Reach {{SAFE_POINT}} {{DEADLINE}}.", close: "Do not walk or drive through moving water.",
  },
  pcm: {
    warning: "Hello {{FAMILY}}. Na FloodCall be dis. River water dey rise, and e fit flood {{COMMUNITY}}.",
    danger: "Hello {{FAMILY}}. Na FloodCall be dis. River don high well well, and flood fit enter {{COMMUNITY}}. Make una comot today.",
    children: "Carry the pikin dem go first.", elderly: "Help the old people make dem comot early.",
    disabled: "No leave person wey need help to waka alone.", livestock: "After dat, move una animals if time dey.",
    boat: "If una wan use una boat, go before water strong.", pack: "Carry medicine, important paper and drinking water.",
    route: "From una house, {{ROUTE}}.", safe: "Make una reach {{SAFE_POINT}} {{DEADLINE}}.", close: "No waka or drive pass water wey dey move.",
  },
  ha: {
    warning: "Sannu {{FAMILY}}. Wannan FloodCall ne. Ruwan kogi yana ƙaruwa, kuma ambaliya tana iya zuwa {{COMMUNITY}}.",
    danger: "Sannu {{FAMILY}}. Wannan FloodCall ne. Ruwan kogi ya yi yawa sosai, kuma akwai babban haɗarin ambaliya a {{COMMUNITY}}. Ku tashi yau.",
    children: "Ku fara fitar da yara.", elderly: "Ku taimaka wa tsofaffi su tashi da wuri.",
    disabled: "Kada ku bar mai buƙatar taimako shi kaɗai.", livestock: "Sannan ku fitar da dabbobi, idan akwai lokaci.",
    boat: "Idan za ku yi amfani da kwale-kwalenku, ku tashi kafin ruwa ya yi ƙarfi.", pack: "Ku ɗauki magunguna, takardu da ruwan sha.",
    route: "Daga gidanku, {{ROUTE}}.", safe: "Ku isa {{SAFE_POINT}} {{DEADLINE}}.", close: "Kada ku bi ta cikin ruwa mai gudu.",
  },
  yo: {
    warning: "Ẹ ǹlẹ́ o, {{FAMILY}}. FloodCall ló ń pè yín. Omi odò ń kún, ó sì lè ya wọ {{COMMUNITY}}.",
    danger: "Ẹ ǹlẹ́ o, {{FAMILY}}. FloodCall ló ń pè yín. Omi odò ti kún gan-an, ó sì ṣeé ṣe kí ó ya wọ {{COMMUNITY}}. Ẹ kúrò lónìí.",
    children: "Ẹ kọ́kọ́ kó àwọn ọmọdé kúrò.", elderly: "Ẹ ran àwọn àgbàlagbà lọ́wọ́ láti tètè kúrò.",
    disabled: "Ẹ má ṣe fi ẹni tó nílò ìrànlọ́wọ́ sílẹ̀ ní òun nìkan.", livestock: "Lẹ́yìn náà, ẹ kó ẹran ọ̀sìn yín, bí àkókò bá wà.",
    boat: "Bí ẹ bá máa lo ọkọ̀ ojú omi yín, ẹ lọ kí omi tó le.", pack: "Ẹ mú oògùn, ìwé pàtàkì àti omi mímu.",
    route: "Láti ilé yín, {{ROUTE}}.", safe: "Ẹ dé {{SAFE_POINT}} {{DEADLINE}}.", close: "Ẹ má ṣe rìn gba inú omi tó ń ṣàn.",
  },
  ig: {
    warning: "Ndewo {{FAMILY}}. Nke a bụ FloodCall. Mmiri osimiri na-arị elu, o nwekwara ike ide {{COMMUNITY}}.",
    danger: "Ndewo {{FAMILY}}. Nke a bụ FloodCall. Mmiri osimiri arịala elu nke ukwuu, o yikarịrị ka ide mmiri ga-abịa {{COMMUNITY}}. Pụọnụ taa.",
    children: "Buru ụzọ kpọpụ ụmụaka.", elderly: "Nyerenụ ndị agadi aka ka ha pụọ n'oge.",
    disabled: "Ahapụla onye chọrọ enyemaka naanị ya.", livestock: "E mesịa, kpụpụ anụ ụlọ unu ma ọ bụrụ na oge dị.",
    boat: "Ọ bụrụ na unu ga-eji ụgbọ mmiri unu, pụọnụ tupu mmiri amalite ịsọ ike.", pack: "Werenụ ọgwụ, akwụkwọ dị mkpa na mmiri ọṅụṅụ.",
    route: "Site n'ụlọ unu, {{ROUTE}}.", safe: "Ruonụ {{SAFE_POINT}} {{DEADLINE}}.", close: "Agafela na mmiri na-asọ asọ.",
  },
};
