import type { Metadata } from "next";
import { LiveRiver } from "@/components/LiveRiver";
export const metadata: Metadata = { title: "Live river" };
export default function Page() { return <LiveRiver />; }
