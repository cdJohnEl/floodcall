import fs from "node:fs"; import { fetchLive } from "../lib/live";
fetchLive().then((l) => { fs.writeFileSync("data/live_snapshot.json", JSON.stringify(l)); console.log(l.days[0], l.points.map((p) => `${p.now}:${p.level}:${p.count}/${p.total}`).join(" ")); });
