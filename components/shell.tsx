"use client";

import { requestTime } from "@/lib/format";
import { BumpCount } from "@/components/motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import {
  Bell, Building2, Check, ChevronDown, ChevronRight, CircleUser, CornerDownLeft, Gauge, GraduationCap, House, LayoutGrid, LifeBuoy, ListChecks, LogOut, Menu as MenuIcon,
  Monitor, Moon, PanelLeftClose, PanelLeftOpen, Plus, ScrollText, Search, ShieldCheck, Sparkles, Stamp, Sun, UserPlus, Wallet, Workflow, Wrench, type LucideIcon,
  CalendarDays, Megaphone, ChartColumn, Ticket,
} from "lucide-react";
import { isActive, type NavGroup } from "@/lib/nav";
import { searchAction, signOut } from "@/app/actions";
import type { SearchHit } from "@/lib/services/search";
import { cx } from "@/components/ui";
import { Toaster } from "@/components/action-form";
import { Drawer, Menu, type MenuEntry } from "@/components/overlays";
import { Assistant } from "@/components/assistant";
import { useStored } from "@/components/use-stored";

const ICONS: Record<string, LucideIcon> = {
  gauge: Gauge, home: House, check: ListChecks, stamp: Stamp, sparkles: Sparkles, "user-plus": UserPlus, graduation: GraduationCap, "life-buoy": LifeBuoy,
  wallet: Wallet, building: Building2, shield: ShieldCheck, scroll: ScrollText, workflow: Workflow, grid: LayoutGrid,
  calendar: CalendarDays, megaphone: Megaphone, chart: ChartColumn, ticket: Ticket,
};

type ShellUser = { full_name: string; title: string; roleLabel: string; workspace: string; role: string; permissions: string[] };
type Counts = { tasks: number; approvals: number; unread: number };

// ───────────────────────── Shell ─────────────────────────

export function Shell({ user, nav, counts, examples, children }: { user: ShellUser; nav: NavGroup[]; counts: Counts; examples: string[]; children: ReactNode }) {
  const [sidebar, setSidebar] = useStored("mihe-sidebar", "open");
  const collapsed = sidebar === "collapsed";
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const pathname = usePathname();
  const staff = user.role !== "student";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((o) => !o); }
      if ((e.metaKey || e.ctrlKey) && e.key === "." && staff) { e.preventDefault(); setAssistantOpen((o) => !o); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [staff]);

  // Close the mobile drawer after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setMobileOpen(false); }

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow-pop">Skip to content</a>

      <aside aria-label="Main navigation"
        className={cx("sidebar-navy sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 ease-out lg:flex", collapsed ? "w-16" : "w-[248px]")}>
        <Brand collapsed={collapsed} workspace={user.workspace} onNavy />
        <SideNav nav={nav} pathname={pathname} collapsed={collapsed} counts={counts} />
        <div className={cx("relative border-t border-line p-3", collapsed && "flex justify-center px-0")}>
          <div className={cx("flex items-center gap-3", collapsed && "flex-col")}>
            {!collapsed && (
              <>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-[12px] font-semibold text-ink ring-1 ring-inset ring-white/15" aria-hidden>{user.full_name.replace(/^(Dr|Prof) /, "").split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13.5px] font-medium text-ink">{user.full_name}</span>
                  <span className="block truncate text-[12px] text-ink-4">{user.roleLabel} · synthetic data</span>
                </span>
              </>
            )}
            <button onClick={() => setSidebar(collapsed ? "open" : "collapsed")} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
              {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          </div>
        </div>
      </aside>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} side="left" width="w-[min(300px,86vw)]" title={<span className="flex items-center gap-2"><Mark /> MIHE ONE</span>}>
        <SideNav nav={nav} pathname={pathname} collapsed={false} counts={counts} />
      </Drawer>

      <div className={cx("flex min-w-0 flex-1 flex-col transition-[padding] duration-200", assistantOpen && "xl:pr-[400px]")}>
        <header className="sticky top-0 z-30 flex h-[60px] items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur-xl supports-[backdrop-filter]:bg-surface/75 lg:px-6">
          <button onClick={() => setMobileOpen(true)} className="grid size-8 place-items-center rounded-md text-ink-2 hover:bg-surface-2 lg:hidden" aria-label="Open navigation"><MenuIcon className="size-4" /></button>
          <span className="lg:hidden"><Mark /></span>
          <Breadcrumbs nav={nav} pathname={pathname} />
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[13px] font-medium text-ink-3 2xl:inline-flex" suppressHydrationWarning><CalendarDays className="size-3.5 text-teal-strong" aria-hidden />{new Date(requestTime()).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long", timeZone: "Australia/Melbourne" })}</span>
            <button onClick={() => setPaletteOpen(true)} className="flex h-9 items-center gap-2 rounded-lg border border-line bg-bg px-3 text-[14px] text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 sm:w-56 lg:w-72" aria-label="Search (Control K)">
              <Search className="size-3.5" aria-hidden />
              <span className="hidden flex-1 text-left sm:inline">Search MIHE ONE</span>
              <kbd className="hidden rounded border border-line bg-surface px-1 font-sans text-[11.5px] text-ink-3 sm:inline">⌘K</kbd>
            </button>
            <QuickCreate user={user} />
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />
            {staff && <HeaderIcon href="/tasks" label="Tasks" count={counts.tasks} icon={ListChecks} className="hidden sm:grid" />}
            {staff && <HeaderIcon href="/approvals" label="Approvals" count={counts.approvals} icon={Stamp} className="hidden sm:grid" />}
            <HeaderIcon href="/notifications" label="Notifications" count={counts.unread} icon={Bell} dot />
            {staff && (
              <button onClick={() => setAssistantOpen((o) => !o)} aria-pressed={assistantOpen} aria-label="MIHE Intelligence (Control .)" title="MIHE Intelligence"
                className={cx("grid size-8 place-items-center rounded-md transition-colors", assistantOpen ? "bg-teal-soft text-teal-strong" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
                <Sparkles className="size-4" />
              </button>
            )}
            <AccountMenu user={user} />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8"><div key={pathname} className="animate-page">{children}</div></main>
      </div>

      {staff && (
        <Drawer open={assistantOpen} onClose={() => setAssistantOpen(false)} modal={false} title={<span className="flex items-center gap-2"><Sparkles className="size-4 text-teal-strong" />MIHE Intelligence</span>}>
          <Assistant examples={contextualExamples(examples, pathname)} compact />
        </Drawer>
      )}
      <Toaster />
      {paletteOpen && <CommandPalette nav={nav} onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}

// ───────────────────────── Brand ─────────────────────────

/** The MIHE ONE mark: a navy tile carrying a single teal rule, the "one". */
export function Mark({ size = 28, onNavy }: { size?: number; onNavy?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0">
      <rect width="28" height="28" rx="6" fill={onNavy ? "#1F5FD6" : "#0E2140"} />
      <path d="M8 19V9.5l6 6 6-6V19" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8" y="21.5" width="12" height="1.6" rx=".8" fill={onNavy ? "#ffffff" : "#4F8FF7"} opacity={onNavy ? 0.75 : 1} />
    </svg>
  );
}
export const Logo = Mark;

function Brand({ collapsed, workspace, onNavy }: { collapsed: boolean; workspace: string; onNavy?: boolean }) {
  return (
    <Link href="/" className={cx("relative flex h-[60px] shrink-0 items-center gap-3 border-b border-line", collapsed ? "justify-center px-0" : "px-4")} aria-label="MIHE ONE home">
      <Mark onNavy={onNavy} size={32} />
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block text-[15.5px] font-semibold tracking-[-0.02em] text-ink">MIHE <span className="font-light opacity-70">ONE</span></span>
          <span className="eyebrow mt-0.5 block truncate text-[10px] text-ink-4">{workspace}</span>
        </span>
      )}
    </Link>
  );
}

// ───────────────────────── Navigation ─────────────────────────

function SideNav({ nav, pathname, collapsed, counts }: { nav: NavGroup[]; pathname: string; collapsed: boolean; counts: Counts }) {
  const [closedRaw, setClosed] = useStored("mihe-nav-closed", "");
  const closed = new Set(closedRaw.split("|").filter(Boolean));
  const toggle = (label: string) => {
    const next = new Set(closed);
    if (next.has(label)) next.delete(label); else next.add(label);
    setClosed([...next].join("|"));
  };
  const badge = (href: string) => (href === "/tasks" ? counts.tasks : href === "/approvals" ? counts.approvals : 0);

  return (
    <nav className="relative flex-1 overflow-y-auto overscroll-contain px-3 py-4">
      {nav.map((g, gi) => {
        const hasActive = g.items.some((i) => isActive(i.href, pathname));
        const open = collapsed || hasActive || !closed.has(g.label);
        const id = `nav-${gi}`;
        return (
          <div key={g.label} className={cx(gi > 0 && (collapsed ? "mt-2 border-t border-line pt-2" : "mt-3"))}>
            {!collapsed && (
              <button type="button" onClick={() => toggle(g.label)} aria-expanded={open} aria-controls={id} disabled={hasActive}
                className="eyebrow group flex h-7 w-full items-center gap-1 rounded-md px-3 text-left !text-[10.5px] text-ink-4 hover:text-ink-2 disabled:cursor-default">
                <span className="flex-1 truncate">{g.label}</span>
                {!hasActive && <ChevronDown className={cx("size-3.5 text-ink-5 opacity-0 transition-[transform,opacity] duration-150 group-hover:opacity-100 group-focus-visible:opacity-100", !open && "-rotate-90 opacity-100")} aria-hidden />}
              </button>
            )}
            {open && (
              <ul id={id} className="space-y-px">
                {g.items.map((i) => {
                  const Icon = ICONS[i.icon] ?? LayoutGrid;
                  const active = isActive(i.href, pathname);
                  const n = badge(i.href);
                  return (
                    <li key={i.href}>
                      <Link href={i.href} title={collapsed ? i.label : undefined} aria-current={active ? "page" : undefined} aria-label={collapsed ? i.label : undefined}
                        className={cx("relative flex h-9 items-center gap-3 rounded-lg text-[14.5px] transition-colors duration-200",
                          collapsed ? "justify-center px-0" : "px-2",
                          active ? "bg-surface-2 font-medium text-ink" : "text-ink-2 hover:bg-surface-2/70 hover:text-ink")}>
                        {active && <span className="absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-teal" aria-hidden />}
                        <Icon className={cx("size-4 shrink-0", active ? "text-ink" : "text-ink-3")} strokeWidth={1.75} aria-hidden />
                        {!collapsed && <span className="flex-1 truncate">{i.label}</span>}
                        {n > 0 && (collapsed
                          ? <span className="absolute right-2.5 top-1.5 size-1.5 rounded-full bg-teal" aria-hidden />
                          : <span className="text-xs font-medium text-ink-3 tabular" aria-label={`${n} open`}><BumpCount value={n} /></span>)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function Breadcrumbs({ nav, pathname }: { nav: NavGroup[]; pathname: string }) {
  const crumbs: { label: string; href?: string }[] = [];
  const group = nav.find((g) => g.items.some((i) => isActive(i.href, pathname)));
  const item = group?.items.find((i) => isActive(i.href, pathname));
  if (group && item) {
    crumbs.push({ label: group.label });
    const rest = pathname.slice(item.href.length).split("/").filter(Boolean);
    crumbs.push({ label: item.label, href: rest.length ? item.href : undefined });
    if (rest.length) crumbs.push({ label: item.href === "/connect" ? "Case" : decodeURIComponent(rest[0]) });
  } else if (pathname.startsWith("/notifications")) crumbs.push({ label: "Notifications" });
  else if (pathname.startsWith("/connect/")) crumbs.push({ label: "My MIHE", href: "/me" }, { label: "Request" });
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex items-center gap-1.5 text-[14px]">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-ink-5" aria-hidden />}
            <li className={cx("truncate", i === crumbs.length - 1 ? "font-medium text-ink" : "text-ink-3")} aria-current={i === crumbs.length - 1 ? "page" : undefined}>
              {c.href ? <Link href={c.href} className="hover:text-ink">{c.label}</Link> : c.label}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

function HeaderIcon({ href, label, count, icon: Icon, dot, className }: { href: string; label: string; count: number; icon: LucideIcon; dot?: boolean; className?: string }) {
  return (
    <Link href={href} className={cx("relative grid size-8 place-items-center rounded-md text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink", className)} aria-label={`${label}${count ? `, ${count} ${dot ? "unread" : "open"}` : ""}`} title={label}>
      <Icon className="size-4" strokeWidth={1.75} />
      {count > 0 && (dot
        ? <span className="absolute right-[7px] top-[7px] size-[7px] rounded-full bg-teal ring-2 ring-surface" aria-hidden />
        : <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-ink px-1 text-center text-[11px] font-semibold leading-4 text-surface tabular" aria-hidden><BumpCount value={count} /></span>)}
    </Link>
  );
}

function QuickCreate({ user }: { user: ShellUser }) {
  const can = (p: string) => user.permissions.includes(p);
  const entries: MenuEntry[] = [{ kind: "label", label: "Create" }];
  if (user.role === "student") {
    entries.push({ kind: "link", label: "Ask MIHE for help", href: "/me/help#ask", icon: <LifeBuoy /> });
    entries.push({ kind: "link", label: "Report a campus problem", href: "/me/help#report-fault", icon: <Wrench /> });
  } else {
    entries.push({ kind: "link", label: "Task", href: "/tasks#new-task", icon: <ListChecks /> });
    if (can("connect.manage")) entries.push({ kind: "link", label: "Service case", href: "/connect#log-case", icon: <LifeBuoy /> });
    if (can("campus.report_fault") && can("campus.view")) entries.push({ kind: "link", label: "Fault report", href: "/campus#report-fault", icon: <Wrench /> });
  }
  return (
    <Menu label="Create" entries={entries} width="w-60"
      triggerClassName="grid size-8 place-items-center rounded-md text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink aria-expanded:bg-surface-2"
      trigger={<Plus className="size-4" strokeWidth={1.75} />} />
  );
}

function AccountMenu({ user }: { user: ShellUser }) {
  const [theme, setTheme] = useStored("mihe-theme", "light");
  useEffect(() => {
    const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
  const form = useRef<HTMLFormElement>(null);
  const themeBtn = (value: string, label: string, Icon: LucideIcon) => (
    <button type="button" role="menuitemradio" aria-checked={theme === value} tabIndex={-1} onClick={() => setTheme(value)}
      className={cx("flex h-7 flex-1 items-center justify-center gap-1.5 rounded-[4px] text-xs", theme === value ? "bg-surface text-ink shadow-[0_0_0_1px_var(--line)]" : "text-ink-3 hover:text-ink")}>
      <Icon className="size-3.5" />{label}
    </button>
  );
  const initials = user.full_name.replace(/^(Dr|Prof) /, "").split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <>
      <form ref={form} action={signOut} className="hidden" />
      <Menu label="Account" width="w-64"
        triggerClassName="ml-1 grid size-8 place-items-center rounded-full bg-navy text-[12px] font-semibold text-white ring-offset-2 ring-offset-surface hover:ring-2 hover:ring-line-strong dark:bg-surface-3 dark:text-ink"
        trigger={<span aria-hidden>{initials}</span>}
        entries={[
          { kind: "custom", node: (
            <div className="px-2 pb-2 pt-1.5">
              <p className="truncate text-[14px] font-medium text-ink">{user.full_name}</p>
              <p className="truncate text-xs text-ink-3">{user.title}</p>
              <p className="mt-1 text-[12px] text-ink-4">{user.roleLabel} · synthetic demonstration data</p>
            </div>
          ) },
          { kind: "separator" },
          { kind: "label", label: "Theme" },
          { kind: "custom", node: (
            <div role="group" aria-label="Theme" className="mx-1 mb-1 flex gap-0.5 rounded-md bg-surface-2 p-0.5">
              {themeBtn("light", "Light", Sun)}{themeBtn("dark", "Dark", Moon)}{themeBtn("system", "Auto", Monitor)}
            </div>
          ) },
          { kind: "separator" },
          { kind: "link", label: "Notifications", href: "/notifications", icon: <Bell /> },
          ...(user.role === "student" ? [{ kind: "link", label: "My MIHE", href: "/me", icon: <CircleUser /> } as MenuEntry] : []),
          { kind: "action", label: "Sign out", onSelect: () => form.current?.requestSubmit(), icon: <LogOut /> },
        ]} />
    </>
  );
}

/** Puts the questions most relevant to the current page first. */
function contextualExamples(all: string[], pathname: string) {
  const hints: [string, RegExp][] = [
    ["/connect", /request|case|sla/i], ["/students", /student|risk/i], ["/admissions", /application|admission/i], ["/finance", /fee|overdue|invoice/i],
    ["/automate", /automation|workflow/i], ["/governance", /compliance|deadline|obligation/i], ["/campus", /asset|fault|campus/i], ["/tasks", /task|overdue/i],
  ];
  const re = hints.find(([p]) => pathname.startsWith(p))?.[1];
  return re ? [...all.filter((e) => re.test(e)), ...all.filter((e) => !re.test(e))] : all;
}

// ───────────────────────── Command palette ─────────────────────────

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

  const pages: SearchHit[] = nav.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label }))).filter((i) => i.label.toLowerCase().includes(q.toLowerCase())).map((i) => ({ kind: "Go to", title: i.label, sub: i.group, href: i.href }));
  const all = [...hits, ...pages];
  const go = useCallback((h: SearchHit) => { onClose(); router.push(h.href); }, [onClose, router]);
  const groups = [...new Set(all.map((h) => h.kind))];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" role="presentation">
      <div className="animate-fade absolute inset-0 bg-[var(--overlay)]" onClick={onClose} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label="Search and commands" className="animate-pop relative w-full max-w-[600px] overflow-hidden rounded-lg border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search className="size-4 text-ink-3" aria-hidden />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder="Search students, cases, tasks, obligations, or go to a page"
            className="h-12 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-4 focus-visible:outline-none" aria-label="Search" role="combobox" aria-expanded aria-controls="palette-results" aria-activedescendant={all[active] ? `hit-${active}` : undefined}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, all.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === "Enter" && all[active]) go(all[active]);
            }} />
          {pending && <span className="text-xs text-ink-3">Searching…</span>}
          <kbd className="rounded border border-line px-1 text-[11.5px] text-ink-3">Esc</kbd>
        </div>
        <ul id="palette-results" className="max-h-[52vh] overflow-y-auto p-1.5" role="listbox">
          {all.length === 0 && <li className="px-3 py-8 text-center text-[14px] text-ink-3">{q.length < 2 ? "Type at least two characters. Results respect your permissions." : "No matches you can see."}</li>}
          {groups.map((g) => (
            <Fragment key={g}>
              <li role="presentation" className="px-2.5 pb-1 pt-2 text-[12px] font-medium uppercase tracking-[0.06em] text-ink-3">{g}</li>
              {all.map((h, i) => h.kind !== g ? null : (
                <li key={`${h.kind}-${h.href}-${h.title}`} id={`hit-${i}`} role="option" aria-selected={i === active}>
                  <button onMouseMove={() => setActive(i)} onClick={() => go(h)} className={cx("flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left", i === active && "bg-surface-2")}>
                    <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{h.kind} · {h.title}</span>
                    {h.sub && <span className="shrink-0 text-xs text-ink-3">{h.sub}</span>}
                    {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-ink-5" aria-hidden />}
                  </button>
                </li>
              ))}
            </Fragment>
          ))}
        </ul>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[12px] text-ink-3">
          <span><kbd className="font-sans">↑↓</kbd> move</span><span><kbd className="font-sans">↵</kbd> open</span>
          <span className="ml-auto flex items-center gap-1"><Check className="size-3" /> Permission-checked on the server</span>
        </div>
      </div>
    </div>
  );
}
