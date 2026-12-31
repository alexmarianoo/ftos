"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui";

export function ExportCsvButton({
  onExport,
}: {
  onExport: () => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() => {
          setError(null);
          setPending(true);
          void onExport()
            .catch((caught: unknown) => {
              setError(
                caught instanceof Error ? caught.message : "Could not export CSV.",
              );
            })
            .finally(() => setPending(false));
        }}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        {pending ? "Exporting…" : "Export CSV"}
      </Button>
      {error ? (
        <p className="text-xs text-error-fg" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
