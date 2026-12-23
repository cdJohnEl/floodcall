"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const NAV = [["/", "2022 replay"], ["/officials", "Help list"], ["/live", "Live river"], ["/enrol", "Enrol a household"], ["/check", "River check"], ["/about", "About"]] as const;

export function Header() {
  const path = usePathname(), cur = useRef<HTMLAnchorElement>(null);
  useEffect(() => { const a = cur.current, n = a?.parentElement; if (a && n) n.scrollLeft = a.offsetLeft - 60; }, [path]);
  return (
    <header className="noprint flex flex-col border-b border-line bg-ink sm:flex-row sm:items-center sm:gap-8 sm:px-5">
      <Link href="/" className="flex items-center gap-2.5 px-4 pt-3 text-xl font-bold no-underline sm:px-0 sm:py-3" style={{ fontStretch: "88%" }}>
        <svg width="22" height="28" viewBox="0 0 22 28" aria-hidden><path d="M4 0h13v4H9v4h8v4H9v4h8v4H4z" fill="currentColor" /><path d="M0 22c4-3 7 2 11 0s7-3 11 0v6H0z" fill="var(--color-river)" /></svg>
        FloodCall
      </Link>
      <nav aria-label="Main" className="relative flex overflow-x-auto px-2 [scrollbar-width:none] sm:px-0">
        {NAV.map(([href, label]) => {
          const on = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link key={href} ref={on ? cur : undefined} href={href} aria-current={on ? "page" : undefined}
              className={`flex min-h-12 shrink-0 items-center border-b-[3px] px-3 text-[15px] font-medium no-underline sm:min-h-14 ${on ? "border-river text-text" : "border-transparent text-soft hover:text-text"}`}>{label}</Link>
          );
        })}
      </nav>
    </header>
  );
}
