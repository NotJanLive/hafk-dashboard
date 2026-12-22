"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogFooter } from "@/components/ui/dialog";

export function DeleteMessageDialog({
  open,
  onClose,
  title,
  description,
  hint,
  keepLabel = "Nachricht behalten",
  hasMessage = true,
  pending,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  hint: string;
  keepLabel?: string;
  hasMessage?: boolean;
  pending?: boolean;
  onDelete: (deleteMessage: boolean) => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description}>
      <DialogBody className="text-sm text-muted">
        {hasMessage ? hint : "Das lässt sich nicht rückgängig machen."}
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Abbrechen
        </Button>
        {hasMessage && (
          <Button type="button" variant="secondary" onClick={() => onDelete(false)} disabled={pending}>
            {keepLabel}
          </Button>
        )}
        <Button type="button" variant="danger" onClick={() => onDelete(true)} disabled={pending}>
          {hasMessage ? "Auch in Discord löschen" : "Löschen"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
