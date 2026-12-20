"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import {
  Bell, Building2, CheckSquare, ChevronsLeft, ChevronsRight, Gauge, GraduationCap, House, LayoutGrid, LifeBuoy, LogOut, Moon, Search, ScrollText,
  ShieldCheck, Sparkles, Stamp, Sun, UserPlus, Wallet, Workflow, type LucideIcon,
} from "lucide-react";
import type { NavGroup } from "@/lib/nav";
import { searchAction, signOut } from "@/app/actions";
import type { SearchHit } from "@/lib/services/search";
import { cx } from "@/components/ui";
import { Toaster } from "@/components/action-form";

const ICONS: Record<string, LucideIcon> = {
  gauge: Gauge, home: House, check: CheckSquare, stamp: Stamp, sparkles: Sparkles, "user-plus": UserPlus, graduation: GraduationCap, "life-buoy": LifeBuoy,
  wallet: Wallet, building: Building2, shield: ShieldCheck, scroll: ScrollText, workflow: Workflow, grid: LayoutGrid,
};

type ShellUser = { full_name: string; title: string; roleLabel: string; workspace: string };

export function Shell({ user, nav, counts, children }: { user: ShellUser; nav: NavGroup[]; counts: { tasks: number; approvals: number; unread: number }; children: ReactNode }) {
  const collapsed = useSyncExternalStore(subscribeSidebar, () => localStorage.getItem("mihe-sidebar") === "collapsed", () => false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggle = () => {
    localStorage.setItem("mihe-sidebar", collapsed ? "open" : "collapsed");
    window.dispatchEvent(new Event("mihe-sidebar"));
  };
  const badge = (href: string) => (href === "/tasks" ? counts.tasks : href === "/approvals" ? counts.approvals : 0);

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">Skip to content</a>
      <aside className={cx("sticky top-0 hidden h-screen shrink-0 flex-col bg-navy text-white/80 md:flex", collapsed ? "w-16" : "w-64")} aria-label="Main navigation">
        <div className="flex h-14 items-center gap-2.5 px-4">
          <Logo />
          {!collapsed && (
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-wide text-white">MIHE ONE</p>
              <p className="text-[11px] text-white/55">{user.workspace} workspace</p>
            </div>
          )}
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-4">
          {nav.map((g) => (
            <div key={g.label} className="mt-4">
              {!collapsed && <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-widest text-white/40">{g.label}</p>}
              {g.items.map((i) => {
                const Icon = ICONS[i.icon] ?? LayoutGrid;
                const active = i.href === "/" ? pathname === "/" : pathname.startsWith(i.href);
                const n = badge(i.href);
                return (
                  <Link key={i.href} href={i.href} title={collapsed ? i.label : undefined} aria-current={active ? "page" : undefined}
                    className={cx("group flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm", active ? "bg-white/10 text-white" : "hover:bg-white/5 hover:text-white")}>
                    <Icon className={cx("size-4 shrink-0", active ? "text-[#4cc7c5]" : "text-white/55 group-hover:text-white/80")} aria-hidden />
                    {!collapsed && <span className="flex-1 truncate">{i.label}</span>}
                    {!collapsed && n > 0 && <span className="rounded-md bg-[#0d8b8b] px-1.5 text-[11px] font-semibold text-white tabular">{n}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <button onClick={toggle} className="m-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-white/55 hover:bg-white/5 hover:text-white" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Collapse</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur md:px-6">
          <div className="md:hidden"><Logo /></div>
          <button onClick={() => setPaletteOpen(true)} className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-line bg-bg px-3 text-sm text-ink-3 hover:border-line-strong">
            <Search className="size-4" aria-hidden />
            <span className="flex-1 text-left">Search records or jump to…</span>
            <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] sm:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <Link href="/notifications" className="relative grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2" aria-label={`Notifications${counts.unread ? `, ${counts.unread} unread` : ""}`}>
              <Bell className="size-4" />
              {counts.unread > 0 && <span className="absolute right-1 top-1 min-w-4 rounded-full bg-[#0d8b8b] px-1 text-center text-[10px] font-semibold leading-4 text-white">{counts.unread}</span>}
            </Link>
            <div className="ml-2 hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium text-ink">{user.full_name}</p>
              <p className="text-[11px] text-ink-3">{user.roleLabel}</p>
            </div>
            <form action={signOut}>
              <button className="ml-1 grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2" aria-label="Sign out" title="Sign out"><LogOut className="size-4" /></button>
            </form>
          </div>
        </header>
        <MobileNav nav={nav} pathname={pathname} />
        <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-8">{children}</main>
        <footer className="border-t border-line px-6 py-3 text-[11px] text-ink-3">MIHE ONE · Stage 1 foundation · Synthetic demonstration data only — no live MIHE systems are connected.</footer>
      </div>
      <Toaster />
      {paletteOpen && <CommandPalette nav={nav} onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

function MobileNav({ nav, pathname }: { nav: NavGroup[]; pathname: string }) {
  const items = nav.flatMap((g) => g.items);
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 md:hidden" aria-label="Sections">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={cx("whitespace-nowrap rounded-md px-2.5 py-1 text-xs", (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)) ? "bg-navy text-white" : "text-ink-2 bg-surface-2")}>{i.label}</Link>
      ))}
    </nav>
  );
}

export function Logo() {
  return (
    <span className="grid size-8 place-items-center rounded-lg bg-[#0d8b8b] text-[13px] font-bold tracking-tight text-white" aria-hidden>
      1
    </span>
  );
}

function subscribeSidebar(cb: () => void) {
  window.addEventListener("mihe-sidebar", cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener("mihe-sidebar", cb); window.removeEventListener("storage", cb); };
}

function ThemeToggle() {
  const flip = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mihe-theme", next ? "dark" : "light");
  };
  return (
    <button onClick={flip} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2" aria-label="Switch between light and dark theme">
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </button>
  );
}

function CommandPalette({ nav, onClose }: { nav: NavGroup[]; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);
  useEffect(() => {
    const term = q;
    const t = setTimeout(() => start(async () => setHits(term.trim().length >= 2 ? await searchAction(term) : [])), 180);
    return () => clearTimeout(t);
  }, [q]);

  const pages: SearchHit[] = nav.flatMap((g) => g.items).filter((i) => i.label.toLowerCase().includes(q.toLowerCase())).map((i) => ({ kind: "Go to", title: i.label, sub: "", href: i.href }));
  const all = [...pages, ...hits];
  const go = useCallback((h: SearchHit) => { onClose(); router.push(h.href); }, [onClose, router]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/40 p-4 pt-[12vh] backdrop-blur-sm" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label="Search and commands" className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="size-4 text-ink-3" aria-hidden />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder="Search students, cases, tasks, obligations…"
            className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" aria-label="Search"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, all.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter" && all[active]) go(all[active]);
            }} />
          {pending && <span className="text-xs text-ink-3">Searching…</span>}
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {all.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-3">{q.length < 2 ? "Type to search. Results respect your permissions." : "No matches you can see."}</li>}
          {all.map((h, i) => (
            <li key={`${h.kind}-${h.href}-${h.title}`} role="option" aria-selected={i === active}>
              <button onMouseEnter={() => setActive(i)} onClick={() => go(h)} className={cx("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", i === active && "bg-surface-2")}>
                <span className="w-20 shrink-0 text-[11px] font-medium uppercase tracking-wide text-teal">{h.kind}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-ink">{h.title}</span>
                {h.sub && <span className="shrink-0 text-xs text-ink-3">{h.sub}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
