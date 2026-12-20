"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Toaster, toast } from "sonner";
import {
  AlertCircle, ArrowLeft, Bell, BookOpen, CalendarDays, Check, CheckCheck, ChevronDown, Command as CommandIcon, Contact, CornerDownLeft, FileCheck2, FileText, GraduationCap,
  HelpCircle, ListChecks, LogOut, Megaphone, Menu, MessageSquare, Monitor, Moon, PanelLeftClose, PanelLeftOpen, PartyPopper, Search, Send, Settings, ShieldCheck, Star, Sun,
  UserRound, Users, Wallet, Wrench, type LucideIcon,
} from "lucide-react";
import { signOut } from "@/app/actions";
import { UiProvider, usePortal, useThemePref, useUi } from "@/components/my/portal-context";
import { EmptyState } from "@/components/my/kit";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, Input, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { MOBILE_TABS, NAV_GROUPS, QUICK_LINKS, type NavItem } from "@/lib/my/nav";
import { ageLabel, fmtDate, initials } from "@/lib/my/format";
import { buildSearchIndex, type SearchItem } from "@/lib/my/search";
import { answerLocally, suggestedQuestions, type AskReply } from "@/lib/my/ask";

const isActive = (pathname: string, item: { to?: string; exact?: boolean }) =>
  !!item.to && (item.exact ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`));

// ───────────────────────── Sidebar ─────────────────────────

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link href="/me" className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4", collapsed && "justify-center px-0")}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand font-heading text-[15px] font-extrabold text-white shadow-[0_4px_14px_rgba(31,95,214,0.45)]" aria-hidden="true">M</span>
      {collapsed ? <span className="sr-only">My MIHE home</span> : (
        <span className="min-w-0">
          <span className="block font-heading text-[15px] font-bold leading-tight tracking-tight text-white">My MIHE</span>
          <span className="block text-[11.5px] font-medium text-white/65">Student portal</span>
        </span>
      )}
    </Link>
  );
}

function Item({ item, active, collapsed, badge, onNavigate }: { item: NavItem; active: boolean; collapsed: boolean; badge: number; onNavigate?: () => void }) {
  const { ask } = useUi();
  const Icon = item.icon;
  const base = cn(
    "group relative flex items-center gap-3 rounded-full px-3 py-2.5 text-[13.5px] font-medium transition-colors",
    collapsed && "justify-center px-0",
    active ? "bg-brand text-white shadow-[0_6px_18px_-8px_rgba(31,95,214,0.9)]" : "text-white/75 hover:bg-white/10 hover:text-white",
  );
  const inner = (
    <>
      <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
      {collapsed ? <span className="sr-only">{item.label}</span> : <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && badge > 0 && <span className={cn("tnum rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none text-white", active ? "bg-white/25" : "bg-white/15")}>{badge}<span className="sr-only"> new</span></span>}
      {collapsed && badge > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />}
    </>
  );
  if (item.action === "ask") {
    return <button type="button" title={collapsed ? item.label : undefined} onClick={() => { onNavigate?.(); ask(); }} className={cn(base, "w-full text-left")}>{inner}</button>;
  }
  return <Link href={item.to!} title={collapsed ? item.label : undefined} onClick={onNavigate} className={base} aria-current={active ? "page" : undefined}>{inner}</Link>;
}

function Sidebar({ collapsed = false, onToggle, onNavigate }: { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { data } = usePortal();
  const { ask } = useUi();
  const badges = { announcements: data.announcements.filter((a) => !a.read).length, tasks: data.tasks.filter((t) => t.status !== "completed").length };
  const starred = data.student.starred_links.map((key) => QUICK_LINKS.find((q) => q.key === key)).filter((q) => q !== undefined);
  const starCls = cn("flex items-center gap-3 rounded-full px-3 py-2 text-[13px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white", collapsed && "justify-center px-0");
  return (
    <div className="bg-navy-p flex h-full flex-col text-white">
      <Brand collapsed={collapsed} />
      <nav aria-label="My MIHE" className="scrollbar-slim flex-1 overflow-y-auto px-2.5 py-4">
        {starred.length > 0 && (
          <div className="mb-5">
            {!collapsed && <p className="mb-2 flex items-center gap-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/55"><Star aria-hidden="true" className="h-3 w-3" /> Starred</p>}
            <ul className="space-y-1">
              {starred.map((link) => {
                const Icon = link.icon;
                const content = <><Icon aria-hidden="true" className="h-[17px] w-[17px]" strokeWidth={1.75} />{collapsed ? <span className="sr-only">{link.label}</span> : <span className="truncate">{link.label}</span>}</>;
                return (
                  <li key={link.key}>
                    {link.external
                      ? <a href={link.to} target="_blank" rel="noreferrer" className={starCls} title={collapsed ? link.label : undefined}>{content}</a>
                      : <Link href={link.to} onClick={onNavigate} className={starCls} title={collapsed ? link.label : undefined}>{content}</Link>}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-5">
            {!collapsed && <p className="mb-2 px-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white/55">{group.label}</p>}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.label}><Item item={item} active={isActive(pathname, item)} collapsed={collapsed} badge={item.badge ? badges[item.badge] : 0} onNavigate={onNavigate} /></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-white/10 p-3">
        {collapsed ? (
          <button type="button" onClick={() => ask()} className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-[12px] font-bold text-white" title="Ask MIHE" aria-label="Ask MIHE">{initials(data.student.full_name)}</button>
        ) : (
          <button type="button" onClick={() => ask()} className="flex w-full items-center gap-3 rounded-xl bg-white/[0.06] p-2.5 text-left transition-colors hover:bg-white/10">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-[12.5px] font-bold text-white" aria-hidden="true">{initials(data.student.full_name)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold text-white">{data.student.full_name}</span>
              <span className="block truncate text-[11.5px] text-white/65">{data.student.student_id} · Ask MIHE</span>
            </span>
          </button>
        )}
        {onToggle && (
          <button type="button" onClick={onToggle} className={cn("mt-2 flex items-center gap-2 rounded-full px-3 py-2 text-[12px] font-medium text-white/65 transition-colors hover:bg-white/10 hover:text-white", collapsed && "mx-auto justify-center px-0")} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" aria-hidden="true" /> : <PanelLeftClose className="h-4 w-4" aria-hidden="true" />}
            {!collapsed && "Collapse"}
          </button>
        )}
      </div>
    </div>
  );
}

// ───────────────────────── Top bar ─────────────────────────

function IconButton({ label, onClick, count = 0, children }: { label: string; onClick: () => void; count?: number; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={count > 0 ? `${label}, ${count} unread` : label}
      className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
      {children}
      {count > 0 && <span className="tnum absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10.5px] font-bold leading-none text-white ring-2 ring-card" aria-hidden="true">{count > 9 ? "9+" : count}</span>}
    </button>
  );
}

const THEMES: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon }, { value: "system", label: "Auto", icon: Monitor },
];

function UserMenu() {
  const { data } = usePortal();
  const [theme, setTheme] = useThemePref();
  const form = useRef<HTMLFormElement>(null);
  const s = data.student;
  return (
    <>
      <form ref={form} action={signOut} className="hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="ml-0.5 flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-muted" aria-label="Open user menu">
            <span className="bg-navy-p flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold text-white" aria-hidden="true">{initials(s.full_name)}</span>
            <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <span className="block text-[13.5px] font-semibold text-foreground">{s.full_name}</span>
            <span className="block text-[12px] text-muted-foreground">{s.student_id}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link href="/me/details"><UserRound aria-hidden="true" /> Profile</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href="/me/settings"><Settings aria-hidden="true" /> Account settings</Link></DropdownMenuItem>
          <DropdownMenuItem asChild><Link href="/me/guides"><HelpCircle aria-hidden="true" /> Help and guides</Link></DropdownMenuItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>{theme === "dark" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />} Theme</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {THEMES.map((t) => {
                const Icon = t.icon;
                return <DropdownMenuItem key={t.value} onSelect={() => setTheme(t.value)}><Icon aria-hidden="true" /> {t.label}{theme === t.value && <Check className="ml-auto" aria-label="Selected" />}</DropdownMenuItem>;
              })}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => form.current?.requestSubmit()}><LogOut aria-hidden="true" /> Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function TopBar({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const { open } = useUi();
  const { data } = usePortal();
  const unreadNotifications = data.notifications.filter((n) => !n.read).length;
  const unreadMessages = data.conversations.reduce((n, c) => n + (c.unread || 0), 0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = el?.tagName === "INPUT" || el?.tagName === "TEXTAREA" || el?.tagName === "SELECT" || el?.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        open("search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center gap-2 px-3 md:px-8">
        <button type="button" onClick={onOpenDrawer} className="flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted lg:hidden" aria-label="Open menu">
          <Menu className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => open("search")} aria-label="Search everything"
          className="group flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-border bg-background px-3.5 text-left text-[13.5px] text-muted-foreground transition-colors hover:border-brand/40 hover:bg-card md:max-w-[420px]">
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span className="truncate">Search units, tasks, fees, people…</span>
          <kbd className="ml-auto hidden shrink-0 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-muted-foreground sm:block">⌘K</kbd>
        </button>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <IconButton label="Notifications" count={unreadNotifications} onClick={() => open("notifications")}><Bell className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" /></IconButton>
          <IconButton label="Messages" count={unreadMessages} onClick={() => open("messages")}><MessageSquare className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" /></IconButton>
          <button type="button" onClick={() => open("id")} className="hidden h-9 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:border-brand/40 hover:bg-brand-tint hover:text-brand sm:flex">
            <Contact className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" /> Digital ID
          </button>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

function MobileTabBar({ onOpenDrawer }: { onOpenDrawer: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto flex max-w-lg items-stretch">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(pathname, tab);
          return (
            <li key={tab.label} className="flex-1">
              <Link href={tab.to!} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold transition-colors", active ? "text-brand" : "text-muted-foreground")}>
                <Icon aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={active ? 2.2 : 1.8} />{tab.label}
              </Link>
            </li>
          );
        })}
        <li className="flex-1">
          <button type="button" onClick={onOpenDrawer} className="flex w-full flex-col items-center gap-1 py-2.5 text-[10.5px] font-semibold text-muted-foreground">
            <Menu aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.8} />More
          </button>
        </li>
      </ul>
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-border pb-8 pt-6 text-[12px] text-muted-foreground">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 md:flex-row md:items-center md:justify-between md:px-8">
        <p>Melbourne Institute of Higher Education. My MIHE is the student portal of MIHE ONE.</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/me/settings" className="hover:text-foreground hover:underline">Privacy</Link>
          <Link href="/me/guides" className="hover:text-foreground hover:underline">Accessibility statement</Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />Synthetic demo data</span>
        </div>
      </div>
    </footer>
  );
}

// ───────────────────────── Panels ─────────────────────────

const GROUP_ICONS: Record<string, LucideIcon> = {
  Actions: CommandIcon, Units: GraduationCap, Tasks: ListChecks, Assessments: FileText, Fees: Wallet, Announcements: Megaphone, Events: PartyPopper,
  Documents: FileText, People: Users, Rooms: Contact, Tools: Wrench, Guides: BookOpen,
};

function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data } = usePortal();
  const { ask } = useUi();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const index = useMemo(() => buildSearchIndex(data), [data]);
  const go = (item: SearchItem) => {
    onOpenChange(false);
    setQuery("");
    if (item.action === "ask") ask();
    else if (item.to) router.push(item.to);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12vh] w-[calc(100vw-1.5rem)] max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Search My MIHE</DialogTitle>
        <DialogDescription className="sr-only">Search units, tasks, fees, people and actions.</DialogDescription>
        <Command label="Search My MIHE" className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Command.Input value={query} onValueChange={setQuery} placeholder="Search units, tasks, fees, people, actions…" className="h-12 flex-1 bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground" />
          </div>
          <Command.List className="scrollbar-slim max-h-[56vh] overflow-y-auto p-1.5">
            <Command.Empty>
              <div className="flex flex-col items-center gap-1 py-6 text-center">
                <Search className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <p className="text-[13.5px] font-semibold text-foreground">No results for “{query}”</p>
                <p className="text-[12.5px] text-muted-foreground">Try a unit code, a form name, or an action like “pay fees”.</p>
              </div>
            </Command.Empty>
            {index.map((group) => {
              const Icon = GROUP_ICONS[group.label] || CalendarDays;
              return (
                <Command.Group key={group.label} heading={group.label} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted-foreground">
                  {(query.trim() ? group.items : group.items.slice(0, 6)).map((item) => (
                    <Command.Item key={item.id} value={`${item.title} ${item.subtitle || ""} ${group.label} ${item.id}`} onSelect={() => go(item)}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 data-[selected=true]:bg-brand-tint">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-medium text-foreground">{item.title}</span>
                        {item.subtitle && <span className="block truncate text-[12px] text-muted-foreground">{item.subtitle}</span>}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              );
            })}
          </Command.List>
        </Command>
        <div className="flex items-center justify-between border-t border-border px-3 py-2 text-[11.5px] text-muted-foreground">
          <span>Searches your units, tasks, forms, fees, events and actions</span>
          <span className="hidden items-center gap-1 sm:flex"><kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-[10.5px]">↑↓</kbd> to move <kbd className="ml-2 rounded border border-border px-1.5 py-0.5 font-mono text-[10.5px]">↵</kbd> to open</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const TYPE_ICONS: Record<string, LucideIcon> = { Assessment: FileCheck2, Action: AlertCircle, Forms: FileText, Announcement: Megaphone, Fees: Wallet, Event: PartyPopper, Enrolment: GraduationCap };
const NOTE_FILTERS = ["All", "Unread", "Action", "Assessment", "Fees"];

function NotificationsPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data, actions } = usePortal();
  const { close } = useUi();
  const [filter, setFilter] = useState("All");
  const list = data.notifications.filter((n) => filter === "All" || (filter === "Unread" ? !n.read : n.type === filter));
  const unread = data.notifications.filter((n) => !n.read).length;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="flex items-center gap-2 font-heading text-[17px] font-semibold">
            Notifications {unread > 0 && <span className="tnum rounded-full bg-brand px-2 py-0.5 text-[11px] font-bold text-white">{unread} new</span>}
          </SheetTitle>
          <SheetDescription className="text-[12.5px]">Everything that needs your attention.</SheetDescription>
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {NOTE_FILTERS.map((f) => (
              <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
                className={cn("shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors", filter === f ? "border-brand bg-brand text-white" : "border-border bg-card text-muted-foreground hover:border-brand/40 hover:text-foreground")}>{f}</button>
            ))}
          </div>
        </SheetHeader>
        <div className="scrollbar-slim flex-1 overflow-y-auto">
          {list.length === 0 ? (
            <div className="p-5"><EmptyState icon={Bell} title="Nothing here" compact>You&apos;re up to date. New notifications will appear here.</EmptyState></div>
          ) : (
            <ul className="divide-y divide-border">
              {list.map((n) => {
                const Icon = TYPE_ICONS[n.type] || Bell;
                return (
                  <li key={n.id}>
                    <button type="button" onClick={() => !n.read && actions.markNotificationRead(n.id)} className={cn("flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/60", !n.read && "bg-brand-tint/40")}>
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-card text-brand shadow-sm ring-1 ring-border"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[13.5px] font-semibold leading-snug text-foreground">{n.title}</span>
                          {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand"><span className="sr-only">Unread</span></span>}
                        </span>
                        <span className="mt-0.5 block text-[12.5px] leading-relaxed text-muted-foreground">{n.preview}</span>
                        <span className="mt-1 block text-[11.5px] font-medium text-muted-foreground">{n.type} · {ageLabel(n.date)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <Button variant="ghost" size="sm" onClick={actions.markAllNotificationsRead} disabled={unread === 0} className="text-[12.5px]"><CheckCheck className="h-4 w-4" aria-hidden="true" /> Mark all as read</Button>
          <Button asChild variant="ghost" size="sm" className="text-[12.5px]"><Link href="/me/settings" onClick={close}><Settings className="h-4 w-4" aria-hidden="true" /> Preferences</Link></Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MessagesPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data, actions } = usePortal();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const active = data.conversations.find((t) => t.id === activeId);
  const openThread = (id: string) => {
    setActiveId(id);
    if (data.conversations.find((c) => c.id === id)?.unread) actions.readConversation(id);
  };
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active) return;
    actions.sendMessage(active.id, text);
    setDraft("");
  };
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) setActiveId(null); onOpenChange(o); }}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            {active && <button type="button" onClick={() => setActiveId(null)} className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted" aria-label="Back to conversations"><ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>}
            <div className="min-w-0">
              <SheetTitle className="truncate font-heading text-[17px] font-semibold">{active ? active.name : "Messages"}</SheetTitle>
              <SheetDescription className="text-[12.5px]">{active ? active.role : "Direct messages with MIHE teams."}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        {!active ? (
          <div className="scrollbar-slim flex-1 overflow-y-auto">
            {data.conversations.length === 0 ? (
              <div className="p-5"><EmptyState icon={MessageSquare} title="No messages yet" compact>Messages from Student HQ and your teaching teams appear here.</EmptyState></div>
            ) : (
              <ul className="divide-y divide-border">
                {data.conversations.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => openThread(t.id)} className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/60">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-[12px] font-bold text-brand" aria-hidden="true">{initials(t.name)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">{t.name}</span>
                          {t.unread > 0 && <span className="tnum rounded-full bg-brand px-1.5 py-0.5 text-[10.5px] font-bold text-white">{t.unread}<span className="sr-only"> unread</span></span>}
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">{t.last_message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            <div className="scrollbar-slim flex-1 space-y-3 overflow-y-auto bg-muted/30 px-4 py-4" aria-live="polite">
              {active.messages.map((m, i) => (
                <div key={i} className={cn("flex", m.from === "me" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-sm", m.from === "me" ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-card text-foreground ring-1 ring-border")}>
                    {m.text}
                    <span className={cn("mt-1 block text-[10.5px]", m.from === "me" ? "text-white/80" : "text-muted-foreground")}>{ageLabel(m.at)}</span>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="flex items-center gap-2 border-t border-border p-3">
              <label htmlFor="message-draft" className="sr-only">Message</label>
              <Input id="message-draft" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message…" className="h-10" maxLength={2000} />
              <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Send message"><Send className="h-4 w-4" aria-hidden="true" /></Button>
            </form>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

const MODULES = 25;
const inFinder = (x: number, y: number, fx: number, fy: number) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7;
function finderOn(x: number, y: number, fx: number, fy: number) {
  const dx = x - fx, dy = y - fy;
  return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
}

/** Decorative only: a QR-like pattern. It does not encode anything. */
function DemoQr({ value, size = 116 }: { value: string; size?: number }) {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) { hash ^= value.charCodeAt(i); hash = Math.imul(hash, 16777619) >>> 0; }
    const out: [number, number][] = [];
    for (let y = 0; y < MODULES; y += 1) {
      for (let x = 0; x < MODULES; x += 1) {
        let on: boolean;
        if (inFinder(x, y, 0, 0)) on = finderOn(x, y, 0, 0);
        else if (inFinder(x, y, MODULES - 7, 0)) on = finderOn(x, y, MODULES - 7, 0);
        else if (inFinder(x, y, 0, MODULES - 7)) on = finderOn(x, y, 0, MODULES - 7);
        else on = ((x * y + x + y) % 3 === 0 ? 1 : (hash >>> ((x * 7 + y * 3) % 32)) & 1) === 1;
        if (on) out.push([x, y]);
      }
    }
    return out;
  }, [value]);
  const cell = size / MODULES;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Decorative QR pattern">
      <rect width={size} height={size} fill="#ffffff" />
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} fill="#0E2140" />)}
    </svg>
  );
}

function DigitalIdDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data } = usePortal();
  const s = data.student;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto p-0">
        <DialogHeader className="sr-only"><DialogTitle>Digital student ID</DialogTitle><DialogDescription>Your student card for campus access, the library and exams.</DialogDescription></DialogHeader>
        <div className="navy-band px-5 pb-14 pt-6 text-white">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">Melbourne Institute of Higher Education</p>
          <h2 className="mt-1 font-heading text-[22px] font-semibold">Student ID card</h2>
        </div>
        <div className="-mt-10 px-4 pb-5">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lift">
            <div className="flex items-start gap-4 p-4">
              <span className="bg-navy-p flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-heading text-[20px] font-bold text-white" aria-hidden="true">{initials(s.full_name)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-[18px] font-semibold leading-tight text-foreground">{s.full_name}</p>
                <p className="tnum text-[13px] font-semibold text-brand">{s.student_id}</p>
                <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">{s.course_title}</p>
                <p className="text-[12px] text-muted-foreground">{s.campus}</p>
              </div>
            </div>
            <div className="flex items-end justify-between gap-4 border-t border-border bg-muted/40 p-4">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[12px]">
                <div><dt className="font-semibold uppercase tracking-wide text-muted-foreground">Expires</dt><dd className="tnum font-medium text-foreground">{fmtDate(data.courseEnd)}</dd></div>
                <div><dt className="font-semibold uppercase tracking-wide text-muted-foreground">Standing</dt><dd className="font-medium text-good">{s.standing}</dd></div>
                <div><dt className="font-semibold uppercase tracking-wide text-muted-foreground">Campus</dt><dd className="font-medium text-foreground">{s.campus}</dd></div>
                <div><dt className="font-semibold uppercase tracking-wide text-muted-foreground">Course</dt><dd className="font-medium text-foreground">{s.course_code}</dd></div>
              </dl>
              <div className="rounded-xl border border-border bg-card p-1.5"><DemoQr value={`${s.student_id}|${s.full_name}`} /></div>
            </div>
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-info-soft px-3 py-2.5 text-[12.5px] leading-relaxed text-info">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Show this card at the library, exams and campus reception. The QR pattern on this demo card is decorative and does not identify anyone.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type AskMessage = { role: "user"; text: string } | ({ role: "assistant" } & AskReply);

function AskMihePanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data, actions } = usePortal();
  const { askSeed, close } = useUi();
  const [handledSeed, setHandledSeed] = useState(0);
  const [messages, setMessages] = useState<AskMessage[]>([]);
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const send = (question: string) => {
    const text = question.trim();
    if (!text) return;
    setMessages((list) => [...list, { role: "user", text }, { role: "assistant", ...answerLocally(text, data) }]);
    setInput("");
  };
  // A question passed in from a widget or page is asked once, when the panel opens with it.
  if (open && askSeed.id !== handledSeed) {
    setHandledSeed(askSeed.id);
    send(askSeed.q);
  }
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [messages]);
  const lastQuestion = [...messages].reverse().find((m) => m.role === "user")?.text;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[440px]">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="flex items-center gap-2 font-heading text-[17px] font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white"><MessageSquare className="h-4 w-4" aria-hidden="true" /></span> Ask MIHE
          </SheetTitle>
          <SheetDescription className="text-[12.5px]">Answers use your own record and fixed rules. MIHE staff make all official decisions.</SheetDescription>
        </SheetHeader>
        <div ref={scroller} className="scrollbar-slim flex-1 space-y-3 overflow-y-auto bg-muted/30 px-4 py-4" aria-live="polite">
          {messages.length === 0 && (
            <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
              <p className="font-heading text-[14.5px] font-semibold text-foreground">What would you like to know?</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">I can check your timetable, fees, results, assessments, tasks and key dates.</p>
              <div className="mt-3 flex flex-col gap-1.5">
                {suggestedQuestions(data).map((q) => (
                  <button key={q} type="button" onClick={() => send(q)} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-left text-[12.5px] font-medium text-foreground transition-colors hover:border-brand/50 hover:bg-brand-tint">
                    {q}<CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-sm", m.role === "user" ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-card text-foreground ring-1 ring-border")}>
                <p>{m.text}</p>
                {m.role === "assistant" && m.sources.length > 0 && (
                  <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold uppercase tracking-wide">Source</span>
                    {m.sources.map((s) => <span key={s} className="rounded-full bg-muted px-2 py-0.5 font-medium">{s}</span>)}
                  </p>
                )}
                {m.role === "assistant" && m.actions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {m.actions.map((a) => <Button key={a.label} asChild size="sm" variant="outline" className="h-7 rounded-full px-2.5 text-[11.5px]"><Link href={a.to} onClick={close}>{a.label}</Link></Button>)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-border p-3">
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2">
            <label htmlFor="ask-input" className="sr-only">Ask a question</label>
            <Input id="ask-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your studies…" className="h-10" maxLength={300} />
            <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Send question"><Send className="h-4 w-4" aria-hidden="true" /></Button>
          </form>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button type="button" onClick={() => { actions.askHandOff(lastQuestion || "I'd like to talk to someone about my studies."); close(); }} className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand hover:underline">
              <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> Hand off to a person
            </button>
            <span className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground"><ShieldCheck className="h-3 w-3" aria-hidden="true" /> Private to you</span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Panels() {
  const { panel, close } = useUi();
  const onOpenChange = (o: boolean) => { if (!o) close(); };
  return (
    <>
      <SearchPalette open={panel === "search"} onOpenChange={onOpenChange} />
      <NotificationsPanel open={panel === "notifications"} onOpenChange={onOpenChange} />
      <MessagesPanel open={panel === "messages"} onOpenChange={onOpenChange} />
      <DigitalIdDialog open={panel === "id"} onOpenChange={onOpenChange} />
      <AskMihePanel open={panel === "ask"} onOpenChange={onOpenChange} />
    </>
  );
}

// ───────────────────────── Shell ─────────────────────────

const RAIL_KEY = "mihe:rail";
const subscribeRail = (cb: () => void) => { window.addEventListener("mihe-rail", cb); return () => window.removeEventListener("mihe-rail", cb); };

function Shell({ children }: { children: React.ReactNode }) {
  const collapsed = useSyncExternalStore(subscribeRail, () => localStorage.getItem(RAIL_KEY) === "1", () => false);
  const [drawer, setDrawer] = useState(false);
  const [theme] = useThemePref();
  // Forms on the Help page use the shared ActionForm, which announces results with this event.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ ok: boolean; message: string }>).detail;
      if (d.ok) toast.success(d.message); else toast.error(d.message);
    };
    window.addEventListener("mihe-toast", on);
    return () => window.removeEventListener("mihe-toast", on);
  }, []);
  const toggleRail = () => { localStorage.setItem(RAIL_KEY, collapsed ? "0" : "1"); window.dispatchEvent(new Event("mihe-rail")); };
  return (
    <div className="min-h-screen bg-background">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-200 lg:block", collapsed ? "w-[76px]" : "w-[264px]")}>
        <Sidebar collapsed={collapsed} onToggle={toggleRail} />
      </aside>
      <Sheet open={drawer} onOpenChange={setDrawer}>
        <SheetContent side="left" hideClose className="bg-navy-p w-[280px] border-0 p-0">
          <SheetTitle className="sr-only">Main navigation</SheetTitle>
          <SheetDescription className="sr-only">Every page in My MIHE.</SheetDescription>
          <Sidebar onNavigate={() => setDrawer(false)} />
        </SheetContent>
      </Sheet>
      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]")}>
        <TopBar onOpenDrawer={() => setDrawer(true)} />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-5 outline-none md:px-8 md:pt-7 lg:pb-10">{children}</main>
        <SiteFooter />
      </div>
      <MobileTabBar onOpenDrawer={() => setDrawer(true)} />
      <Panels />
      <Toaster position="top-right" richColors closeButton theme={theme === "dark" ? "dark" : theme === "system" ? "system" : "light"} toastOptions={{ className: "my-portal-layer" }} />
    </div>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  return <UiProvider><Shell>{children}</Shell></UiProvider>;
}
