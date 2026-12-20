import { Skeleton } from "@/components/ui";

/** Shown while a page's server data loads. Mirrors the common page layout to avoid a jump. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-7 w-64" />
      <Skeleton className="mt-3 h-3 w-80" />
      <div className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="w-24" /><Skeleton className="mt-3 h-7 w-32" /></div>)}
      </div>
      <div className="mt-8 space-y-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
    </div>
  );
}
