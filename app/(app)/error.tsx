"use client";

import { ErrorState, Button } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState title="This page could not be loaded" action={<Button variant="secondary" onClick={reset}>Try again</Button>}>
      {error.digest ? `Reference ${error.digest}. ` : ""}Nothing was changed. If it keeps happening, tell the Systems Administrator.
    </ErrorState>
  );
}
