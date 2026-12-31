"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Standings" },
  { href: "/how-it-works", label: "How it works" },
];

export default function Tabs() {
  const path = usePathname();

  return (
    <nav aria-label="Main" className="border-b border-line bg-white">
      <ul className="mx-auto flex max-w-5xl gap-6 px-4 sm:px-6">
        {TABS.map((tab) => (
          <li key={tab.href}>
            <Link
              href={tab.href}
              aria-current={path === tab.href ? "page" : undefined}
              className="condensed block border-b-4 border-transparent py-3 text-xl font-bold text-muted aria-[current=page]:border-blue aria-[current=page]:text-ink"
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
