"use client";

import { useState } from "react";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";

export const MAX_OPEN_LIMIT = 9999;

export function validOpenLimit(value: number) {
  return Number.isInteger(value) && value >= 0 && value <= MAX_OPEN_LIMIT;
}

export function OpenLimit({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [text, setText] = useState(value > 0 ? String(value) : "1");
  const unlimited = value === 0;
  const parse = (next: string) => (next === "" || Number(next) === 0 ? -1 : Number(next));

  return (
    <div className="flex gap-2">
      <Input
        inputMode="numeric"
        value={unlimited ? "" : text}
        placeholder={unlimited ? "Kein Limit" : "Anzahl"}
        disabled={unlimited}
        maxLength={4}
        aria-label="Offene Tickets pro Person"
        className="min-w-0 flex-1 disabled:opacity-60"
        onChange={(event) => {
          const next = event.target.value.replace(/\D/g, "");
          setText(next);
          onChange(parse(next));
        }}
      />
      <button
        type="button"
        aria-pressed={unlimited}
        onClick={() => {
          if (!unlimited) return onChange(0);
          const restored = parse(text) > 0 ? text : "1";
          setText(restored);
          onChange(Number(restored));
        }}
        className={cn(
          "h-10 shrink-0 rounded-[10px] border border-border-strong px-4 text-sm font-semibold text-muted transition-colors hover:text-text",
          unlimited && "border-primary bg-primary-soft text-text",
        )}
      >
        Unbegrenzt
      </button>
    </div>
  );
}
