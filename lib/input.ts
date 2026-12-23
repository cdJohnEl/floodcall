import { z } from "zod";
import { communityById } from "./data";
export const session = z.uuid();
export const householdInput = z.object({
  id: z.string().regex(/^[a-z0-9-]{3,60}$/), community: z.string().refine((x) => Object.hasOwn(communityById, x), "Unknown community"),
  name: z.string().trim().min(2).max(30).regex(/^[\p{L}\p{M}' -]+$/u, "Use letters only"), language: z.enum(["ha", "yo", "ig", "pcm", "en"]),
  adults: z.number().int().min(1).max(20), children: z.number().int().min(0).max(20), elderly: z.number().int().min(0).max(10), disabled: z.number().int().min(0).max(10),
  livestock: z.enum(["goats", "chickens", "cattle", "sheep"]).nullable(), boat: z.boolean(), lat: z.number().min(4).max(9), lon: z.number().min(5).max(10),
  safe_km: z.number().min(0.1).max(30), dir: z.enum(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
});
