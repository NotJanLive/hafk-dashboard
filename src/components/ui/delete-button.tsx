"use client";

import { Trash2 } from "lucide-react";
import type { MouseEvent } from "react";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  label,
  onAsk,
  onDirect,
  disabled,
}: {
  label: string;
  onAsk: () => void;
  onDirect: () => void;
  disabled?: boolean;
}) {
  const click = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.shiftKey) onDirect();
    else onAsk();
  };
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      onClick={click}
      disabled={disabled}
      aria-label={label}
      title={`${label} · Shift + Klick löscht ohne Rückfrage`}
    >
      <Trash2 />
    </Button>
  );
}
