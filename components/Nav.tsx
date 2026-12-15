"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calculator, CalendarClock, Grid3x3, LayoutDashboard, NotebookPen } from "lucide-react";

const LINKS = [
  ["/", "Desk", LayoutDashboard],
  ["/calendar", "Calendar", CalendarClock],
  ["/risk", "Risk", Calculator],
  ["/journal", "Journal", NotebookPen],
  ["/matrix", "Matrix", Grid3x3],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Modules" className="sticky top-0 z-20 grid grid-cols-5 border-b border-line bg-bg md:flex md:gap-1 md:px-3">
      {LINKS.map(([href, label, Icon]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`flex flex-col items-center gap-0.5 border-b-2 px-2 py-1.5 text-[11px] md:flex-row md:gap-1.5 md:text-xs ${path === href ? "border-ai text-ink" : "border-transparent text-mut hover:text-ink"}`}>
          <Icon size={14} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
