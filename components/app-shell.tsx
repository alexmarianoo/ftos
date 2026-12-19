"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Building2,
  LandPlot,
  LogOut,
  Map,
  Trophy,
} from "lucide-react";

const NAV = [
  { href: "/", label: "Mapa", icon: Map },
  { href: "/terrenos", label: "Terrenos", icon: LandPlot },
  { href: "/quadras", label: "Quadras", icon: Trophy },
  { href: "/mercados", label: "Mercados", icon: Building2 },
  { href: "/agentes", label: "Agentes", icon: Activity },
];

export function AppShell({
  email,
  children,
}: {
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[var(--canvas)]">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--navy)] text-white lg:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--court)] font-semibold">
              FT
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide">Fast Tennis OS</p>
              <p className="text-xs text-white/60">Inteligência de mercado</p>
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  active
                    ? "bg-white/12 text-white"
                    : "text-white/70 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <p className="truncate text-xs text-white/60">{email ?? "Sessão ativa"}</p>
          <form action="/auth/signout" method="post" className="mt-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Sair
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-[var(--line)] bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Fast Tennis OS</p>
              <p className="text-xs text-[var(--muted)]">Site selection</p>
            </div>
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-sm text-[var(--muted)]">
                Sair
              </button>
            </form>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${
                    active
                      ? "bg-[var(--court)] text-white"
                      : "bg-[var(--panel)] text-[var(--ink)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
