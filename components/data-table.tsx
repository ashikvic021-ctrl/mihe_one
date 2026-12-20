"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Columns3, Download, ListFilter, Rows3, Rows4, Search, X } from "lucide-react";
import { cx, buttonClass, Empty, control } from "@/components/ui";
import { Menu, type MenuEntry } from "@/components/overlays";
import { useStored } from "@/components/use-stored";

/**
 * The MIHE ONE operational table.
 * Rows arrive already permission-filtered from the server; this component only arranges what the
 * person may already see: search, filters, sorting, column visibility, density, selection and CSV export.
 * Layout preferences (columns, sort, density) are remembered per table in the browser.
 */
export type Column = { key: string; label: string; align?: "left" | "right"; sortable?: boolean; hideable?: boolean; defaultHidden?: boolean; className?: string };
export type Row = {
  id: string;
  cells: Record<string, ReactNode>;
  /** Sort values per column (defaults to the CSV text). */
  sort?: Record<string, string | number | null>;
  /** Plain text per column, used for search and export. */
  text: Record<string, string>;
  /** Values for client-side filters. */
  facets?: Record<string, string>;
  tone?: "bad" | "warn";
};
export type Filter = { key: string; label: string; options: { value: string; label: string }[] };

type Props = {
  id: string;
  columns: Column[];
  rows: Row[];
  label: string;
  search?: string | false;
  filters?: Filter[];
  pageSize?: number;
  selectable?: boolean;
  exportName?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  empty?: ReactNode;
  stickyHeader?: boolean;
  /** Give each row an element id (its row id) so links can target it with #id. */
  rowAnchors?: boolean;
};

export function DataTable({ id, columns, rows, label, search = "Search", filters = [], pageSize = 25, selectable, exportName, toolbar, footer, empty, stickyHeader, rowAnchors }: Props) {
  const [prefsRaw, setPrefs] = useStored(`mihe-table-${id}`, "");
  const prefs = useMemo(() => { try { return JSON.parse(prefsRaw || "{}") as { hidden?: string[]; sort?: [string, "asc" | "desc"] | null; dense?: boolean }; } catch { return {}; } }, [prefsRaw]);
  const hidden = new Set(prefs.hidden ?? columns.filter((c) => c.defaultHidden).map((c) => c.key));
  const sort = prefs.sort ?? null;
  const dense = prefs.dense ?? false;
  const save = (p: Partial<typeof prefs>) => setPrefs(JSON.stringify({ ...prefs, ...p }));

  const [q, setQ] = useState("");
  const [facet, setFacet] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visible = columns.filter((c) => !hidden.has(c.key));
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = rows.filter((r) => (!term || Object.values(r.text).join(" ").toLowerCase().includes(term)) && Object.entries(facet).every(([k, v]) => !v || r.facets?.[k] === v));
    if (sort) {
      const [key, dir] = sort;
      const val = (r: Row) => r.sort?.[key] ?? r.text[key] ?? "";
      list = [...list].sort((a, b) => {
        const x = val(a), y = val(b);
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en-AU", { numeric: true });
        return dir === "asc" ? c : -c;
      });
    }
    return list;
  }, [rows, q, facet, sort]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const allOnPage = shown.length > 0 && shown.every((r) => selected.has(r.id));

  const toggleSort = (key: string) => save({ sort: !sort || sort[0] !== key ? [key, "asc"] : sort[1] === "asc" ? [key, "desc"] : null });
  const exportCsv = (list: Row[]) => {
    const cols = visible;
    const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
    const csv = [cols.map((c) => esc(c.label)).join(","), ...list.map((r) => cols.map((c) => esc(r.text[c.key] ?? "")).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `${exportName}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const columnMenu: MenuEntry[] = [
    { kind: "label", label: "Columns" },
    ...columns.filter((c) => c.hideable !== false).map((c): MenuEntry => ({
      kind: "action", label: c.label, icon: hidden.has(c.key) ? <span className="size-4" /> : <Check />,
      onSelect: () => { const h = new Set(hidden); if (h.has(c.key)) h.delete(c.key); else h.add(c.key); save({ hidden: [...h] }); },
    })),
    { kind: "separator" },
    { kind: "action", label: dense ? "Comfortable rows" : "Compact rows", icon: dense ? <Rows3 /> : <Rows4 />, onSelect: () => save({ dense: !dense }) },
    { kind: "action", label: "Reset view", onSelect: () => setPrefs(null) },
  ];
  const activeFilters = Object.values(facet).filter(Boolean).length + (q ? 1 : 0);
  const pad = dense ? "py-1.5" : "py-2.5";

  return (
    <div className="min-w-0 rounded-[10px] border border-line bg-surface shadow-[0_1px_2px_rgb(16_39_64/0.04)]">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        {search !== false && (
          <label className="relative flex min-w-0 flex-1 items-center sm:max-w-64">
            <Search className="pointer-events-none absolute left-2.5 size-3.5 text-ink-5" aria-hidden />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={search} aria-label={`${search} in ${label}`}
              className="h-8 w-full rounded-md border border-transparent bg-surface-2 pl-8 pr-2 text-[13px] text-ink placeholder:text-ink-4 focus:border-teal focus:bg-surface focus:outline-none" />
          </label>
        )}
        {filters.map((f) => (
          <select key={f.key} value={facet[f.key] ?? ""} onChange={(e) => { setFacet((x) => ({ ...x, [f.key]: e.target.value })); setPage(1); }} aria-label={f.label}
            className={cx(control({ width: "w-auto" }), facet[f.key] && "border-teal/60 text-ink")}>
            <option value="">{f.label}: all</option>
            {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
        {activeFilters > 0 && (
          <button type="button" onClick={() => { setQ(""); setFacet({}); }} className={buttonClass("ghost", "sm")}><X /> Clear</button>
        )}
        {toolbar}
        <div className="ml-auto flex items-center gap-1">
          {exportName && <button type="button" onClick={() => exportCsv(filtered)} className={buttonClass("ghost", "sm")} title="Download the rows in this view as CSV"><Download /> Export</button>}
          <Menu label="Table view options" entries={columnMenu} width="w-56" triggerClassName={buttonClass("ghost", "sm")} trigger={<><Columns3 className="size-3.5" /> View</>} />
        </div>
      </div>

      {selectable && selected.size > 0 && (
        <div className="flex items-center gap-3 border-b border-line bg-teal-soft/60 px-4 py-1.5 text-[13px]" role="region" aria-label="Bulk actions">
          <span className="font-medium text-ink tabular">{selected.size} selected</span>
          {exportName && <button type="button" onClick={() => exportCsv(rows.filter((r) => selected.has(r.id)))} className={buttonClass("secondary", "sm")}><Download /> Export selected</button>}
          <button type="button" onClick={() => setSelected(new Set())} className={cx(buttonClass("ghost", "sm"), "ml-auto")}>Clear selection</button>
        </div>
      )}

      {filtered.length === 0 ? (empty ?? <Empty title={activeFilters ? "No records match these filters" : "No records"} compact={false}>{activeFilters ? "Clear the filters to see everything you have access to." : undefined}</Empty>) : (
        <div className={cx("relative overflow-x-auto", stickyHeader && "max-h-[70vh] overflow-y-auto")}>
          <table className="w-full border-collapse text-left text-[13px]" aria-label={label}>
            <thead className={cx("bg-surface", stickyHeader && "sticky top-0 z-10 shadow-[0_1px_0_var(--line)]")}>
              <tr className="border-b border-line">
                {selectable && (
                  <th className="w-10 pl-4 pr-0">
                    <input type="checkbox" className="size-3.5 accent-teal align-middle" checked={allOnPage} aria-label="Select all rows on this page"
                      onChange={() => setSelected((s) => { const n = new Set(s); shown.forEach((r) => (allOnPage ? n.delete(r.id) : n.add(r.id))); return n; })} />
                  </th>
                )}
                {visible.map((c) => {
                  const dir = sort?.[0] === c.key ? sort[1] : null;
                  return (
                    <th key={c.key} scope="col" aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}
                      className={cx("h-9 whitespace-nowrap px-4 text-xs font-medium text-ink-3", c.align === "right" && "text-right", c.className)}>
                      {c.sortable === false ? c.label : (
                        <button type="button" onClick={() => toggleSort(c.key)} className={cx("group inline-flex items-center gap-1 hover:text-ink", dir && "text-ink", c.align === "right" && "flex-row-reverse")}>
                          {c.label}
                          {dir === "asc" ? <ArrowUp className="size-3" /> : dir === "desc" ? <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />}
                        </button>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} id={rowAnchors ? r.id : undefined} className={cx("scroll-mt-24 border-b target:bg-teal-soft/50 border-line transition-colors last:border-0 hover:bg-surface-2/60", selected.has(r.id) && "bg-teal-soft/40")}>
                  {selectable && (
                    <td className={cx("relative w-10 pl-4 pr-0", pad)}>
                      {r.tone && <span className={cx("absolute inset-y-1.5 left-0 w-[2px] rounded-r", r.tone === "bad" ? "bg-bad" : "bg-warn")} aria-hidden />}
                      <input type="checkbox" className="size-3.5 accent-teal align-middle" checked={selected.has(r.id)} aria-label={`Select ${Object.values(r.text)[0] ?? r.id}`}
                        onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(r.id)) n.delete(r.id); else n.add(r.id); return n; })} />
                    </td>
                  )}
                  {visible.map((c, i) => (
                    <td key={c.key} className={cx("px-4 align-middle", pad, c.align === "right" && "text-right tabular", c.className, !selectable && i === 0 && r.tone && "relative")}>
                      {!selectable && i === 0 && r.tone && <span className={cx("absolute inset-y-1.5 left-0 w-[2px] rounded-r", r.tone === "bad" ? "bg-bad" : "bg-warn")} aria-hidden />}
                      {r.cells[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {footer ?? (filtered.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2 text-xs text-ink-3">
          <span className="flex items-center gap-1.5 tabular">
            {activeFilters > 0 && <ListFilter className="size-3" aria-hidden />}
            {filtered.length === rows.length ? `${rows.length.toLocaleString("en-AU")} records` : `${filtered.length.toLocaleString("en-AU")} of ${rows.length.toLocaleString("en-AU")} records`}
          </span>
          {pages > 1 && (
            <span className="flex items-center gap-1">
              <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)} className={buttonClass("ghost", "sm")}>Previous</button>
              <span className="px-1 tabular">{current} / {pages}</span>
              <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)} className={buttonClass("ghost", "sm")}>Next</button>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
