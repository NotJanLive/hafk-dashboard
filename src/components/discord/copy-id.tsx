"use client";

import { Check, Copy } from "lucide-react";
import { useCopy } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";

export function CopyId({ id }: { id: string }) {
  const { copied, copy } = useCopy();
  return (
    <button
      type="button"
      onClick={() => copy(id)}
      aria-label="ID kopieren"
      className={cn(
        "group/copy relative ml-0.5 inline-flex rounded p-1 align-middle text-faint transition-colors hover:bg-surface-3 hover:text-text",
        copied && "text-success hover:text-success",
      )}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1 -translate-x-1/2 rounded-md border border-border-strong bg-surface-3 px-2 py-1 text-xs font-semibold whitespace-nowrap text-text opacity-0 shadow-lg transition-opacity group-hover/copy:opacity-100 group-focus-visible/copy:opacity-100"
      >
        {copied ? "Kopiert" : "ID kopieren"}
      </span>
    </button>
  );
}
