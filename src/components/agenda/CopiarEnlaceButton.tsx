"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopiarEnlaceButton({
  url,
  className = "",
}: {
  url: string;
  className?: string;
}) {
  const [copiado, setCopiado] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted ${className}`}
    >
      {copiado ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          Copiado
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          Copiar link
        </>
      )}
    </button>
  );
}
