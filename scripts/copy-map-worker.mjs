// MapLibre runs its parsing in a web worker. Serve that file (and what it imports) from our own site.
import fs from "node:fs";
const from = "node_modules/maplibre-gl/dist", to = "public/map";
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(from).filter((f) => /(worker|shared).*\.mjs$/.test(f) && !/dev/.test(f))) fs.copyFileSync(`${from}/${f}`, `${to}/${f}`);
