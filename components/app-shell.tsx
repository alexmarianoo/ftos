"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  LandPlot,
  LogOut,
  Map,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ScanSearch,
  SlidersHorizontal,
  Trophy,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV = [
  { href: "/", label: "Map", icon: Map },
  { href: "/terrenos", label: "Land Listings", icon: LandPlot },
  { href: "/quadras", label: "Tennis Courts", icon: Trophy },
  { href: "/mercados", label: "Markets", icon: Building2 },
  { href: "/competitive-intelligence", label: "Competitive Intelligence", icon: ScanSearch },
  { href: "/score-setup", label: "Score Setup", icon: SlidersHorizontal },
  { href: "/agentes", label: "Agents", icon: Activity },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function SidebarNav({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-1 flex-col gap-1 p-3" aria-label="Primary">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm transition-colors duration-150 ${
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-accent hover:text-accent-foreground"
            } ${collapsed ? "justify-center px-0" : ""}`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  email,
  children,
}: {
  email: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={`hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex ${
          collapsed ? "w-[var(--sidebar-width-collapsed)]" : "w-[var(--sidebar-width)]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
          <div className={`flex items-center gap-3 ${collapsed ? "justify-center" : ""}`}>
            <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
              FT
            </div>
            {collapsed ? null : (
              <p className="text-sm font-semibold text-foreground">Fast Tennis OS</p>
            )}
          </div>
          {collapsed ? null : (
            <button
              type="button"
              className="rounded-[var(--radius-control)] p-1.5 text-sidebar-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {collapsed ? (
          <button
            type="button"
            className="mx-auto mt-3 rounded-[var(--radius-control)] p-1.5 text-sidebar-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="Expand sidebar"
            onClick={() => setCollapsed(false)}
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <SidebarNav pathname={pathname} collapsed={collapsed} />
        <div className="border-t border-sidebar-border p-4">
          <div className={collapsed ? "mb-3 flex justify-center" : "mb-3"}>
            <ThemeToggle compact={collapsed} />
          </div>
          {collapsed ? null : (
            <p className="truncate text-xs text-sidebar-foreground">{email ?? "Signed in"}</p>
          )}
          <form action="/auth/signout" method="post" className={collapsed ? "" : "mt-3"}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 text-sm text-sidebar-foreground hover:text-foreground"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {collapsed ? null : "Sign out"}
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border bg-card px-4 py-3 lg:hidden">
          <button
            type="button"
            className="rounded-[var(--radius-control)] p-2 text-foreground hover:bg-accent"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <p className="text-sm font-semibold">Fast Tennis OS</p>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-sm text-muted-foreground">
                Sign out
              </button>
            </form>
          </div>
        </header>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-overlay"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="relative flex h-full w-[min(232px,85vw)] flex-col border-r border-sidebar-border bg-sidebar"
            >
              <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-4">
                <p className="text-sm font-semibold text-foreground">Fast Tennis OS</p>
                <button
                  type="button"
                  className="rounded-[var(--radius-control)] p-1.5 text-sidebar-foreground hover:bg-accent"
                  aria-label="Close navigation"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <SidebarNav
                pathname={pathname}
                collapsed={false}
                onNavigate={() => setMobileOpen(false)}
              />
              <div className="border-t border-sidebar-border p-4">
                <ThemeToggle />
              </div>
            </div>
          </div>
        ) : null}

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
