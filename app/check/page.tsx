import type { Metadata } from "next";
import { RiverCheck } from "@/components/RiverCheck";
export const metadata: Metadata = { title: "River check" };
export default function Page() { return <RiverCheck />; }
