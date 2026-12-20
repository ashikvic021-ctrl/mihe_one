"use client";
import { useState } from "react";
import { Heart, MessageSquare, Search, Send, Users } from "lucide-react";
import { usePortal } from "@/components/my/portal-context";
import { EmptyState, PageHeader, StatusChip } from "@/components/my/kit";
import { Button, Input } from "@/components/my/ui";
import { cn } from "@/lib/my/utils";
import { ageLabel, initials } from "@/lib/my/format";
import type { Community, CommunityPost } from "@/lib/my/types";

const TABS = ["Feed", "About", "Members"];

function CommunityDetail({ community, posts }: { community: Community; posts: CommunityPost[] }) {
  const { data, actions } = usePortal();
  const [tab, setTab] = useState("Feed");
  const [draft, setDraft] = useState("");
  const members = [data.student.full_name, "Priya N.", "Sam T.", "Mina K.", "Jordan W.", "Lena P."].slice(0, Math.min(6, community.members));
  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="mb-3 flex gap-1">
        {TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t}
            className={cn("rounded-[4px] px-3 py-1 text-[12.5px] font-medium transition-colors", tab === t ? "bg-brand-tint text-brand" : "text-muted-foreground hover:text-foreground")}>{t}</button>
        ))}
      </div>
      {tab === "Feed" && (
        <>
          <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); actions.postToCommunity(community.id, draft); setDraft(""); }}>
            <label htmlFor={`post-${community.id}`} className="sr-only">Write a post in {community.name}</label>
            <Input id={`post-${community.id}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Write to ${community.name}…`} className="h-9" />
            <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={!draft.trim()} aria-label="Post"><Send aria-hidden="true" /></Button>
          </form>
          {posts.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No posts yet — be the first to say hello.</p>
          ) : (
            <ul className="space-y-3">
              {posts.map((p) => (
                <li key={p.id} className="rounded-md border border-border p-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-tint text-[11px] font-bold text-brand">{initials(p.author)}</span>
                    <p className="text-[12.5px] font-medium text-foreground">{p.author}</p>
                    <span className="text-[11.5px] text-muted-foreground">{ageLabel(p.date)}</span>
                  </div>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{p.body}</p>
                  <div className="mt-2 flex items-center gap-4 text-[12px] text-muted-foreground">
                    <button type="button" onClick={() => actions.reactToPost(p.id)} aria-pressed={!!p.reacted} aria-label={p.reacted ? "Remove your reaction" : "React to this post"}
                      className={cn("inline-flex items-center gap-1 hover:text-foreground", p.reacted && "text-danger")}>
                      <Heart aria-hidden="true" className="h-3.5 w-3.5" fill={p.reacted ? "currentColor" : "none"} /> {p.reactions}
                    </button>
                    <span className="inline-flex items-center gap-1"><MessageSquare aria-hidden="true" className="h-3.5 w-3.5" /> {p.comments}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {tab === "About" && (
        <div className="space-y-2 text-[13px] text-muted-foreground">
          <p>{community.description}</p>
          <p>Category: {community.category}</p>
          <p>{community.members} members · open to all MIHE students</p>
          <p>Posts are visible to members. Be kind — the student code of conduct applies here.</p>
        </div>
      )}
      {tab === "Members" && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {members.map((name) => (
            <li key={name} className="flex items-center gap-2 text-[13px] text-foreground">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] font-bold text-muted-foreground">{initials(name)}</span>{name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CommunitiesPage() {
  const { data, actions } = usePortal();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const joined = data.communities.filter((c) => c.joined);
  const suggested = data.communities.filter((c) => !c.joined);
  const matches = (c: Community) => `${c.name} ${c.description} ${c.category}`.toLowerCase().includes(query.toLowerCase());
  const renderList = (list: Community[], emptyTitle: string) => {
    const filtered = list.filter(matches);
    if (filtered.length === 0) return <EmptyState icon={Users} title={emptyTitle} compact>{query ? "No communities match your search." : "Nothing here yet."}</EmptyState>;
    return (
      <ul className="grid gap-4 lg:grid-cols-2">
        {filtered.map((c) => (
          <li key={c.id} className="rounded-md border border-border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <StatusChip tone="info">{c.category}</StatusChip>
                  {c.unread > 0 && <StatusChip tone="brand">{c.unread} new</StatusChip>}
                </div>
                <h2 className="font-heading text-[15px] font-semibold text-foreground">{c.name}</h2>
                <p className="mt-1 text-[12.5px] text-muted-foreground">{c.description}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{c.members} members</p>
              </div>
              <Button size="sm" variant={c.joined ? "outline" : "default"} onClick={() => (c.joined ? actions.leaveCommunity(c.id) : actions.joinCommunity(c.id))}>{c.joined ? "Leave" : "Join"}</Button>
            </div>
            {c.joined && (
              <>
                <Button variant="ghost" size="sm" className="mt-2 px-0" onClick={() => { setOpen(open === c.id ? null : c.id); if (open !== c.id && c.unread > 0) actions.readCommunity(c.id); }} aria-expanded={open === c.id}>{open === c.id ? "Hide community" : "Open community"}</Button>
                {open === c.id && <CommunityDetail community={c} posts={data.communityPosts.filter((p) => p.community === c.name)} />}
              </>
            )}
          </li>
        ))}
      </ul>
    );
  };
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Campus life" title="Communities" description="Course groups, support networks and student clubs." />
      <div className="relative max-w-[360px]">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search communities" aria-label="Search communities" className="pl-9" />
      </div>
      <section><h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Your communities</h2>{renderList(joined, "You haven't joined a community")}</section>
      <section><h2 className="mb-3 font-heading text-[16px] font-semibold text-foreground">Suggested for you</h2>{renderList(suggested, "No suggestions right now")}</section>
    </div>
  );
}
