// components/Navbar.tsx
// Simple site-wide top navigation.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/posts", label: "Posts" },
  { href: "/categories", label: "Categories" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-semibold text-slate-900">
          BlogHere
        </Link>

        <div className="flex items-center gap-2 text-sm">
          {links.map((link) => {
            const isActive = pathname === link.href;
            const base = "rounded px-3 py-2 transition-colors";
            const variant = isActive
              ? "bg-blue-600 text-white"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900";

            return (
              <Link key={link.href} href={link.href} className={`${base} ${variant}`}>
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
