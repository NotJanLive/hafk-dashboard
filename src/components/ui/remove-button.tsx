"use client";

import { Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";

export function RemoveButton({
  label,
  title,
  description,
  confirmLabel = "Löschen",
  disabled,
  children,
  onRemove,
}: {
  label: string;
  title: string;
  description?: string;
  confirmLabel?: string;
  disabled?: boolean;
  children?: ReactNode;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        aria-label={label}
        title={`${label} · Shift + Klick überspringt die Rückfrage`}
        onClick={(event) => (event.shiftKey ? onRemove() : setOpen(true))}
      >
        <Trash2 />
        {children}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
        confirmLabel={confirmLabel}
        danger
        onConfirm={() => {
          setOpen(false);
          onRemove();
        }}
      />
    </>
  );
}
