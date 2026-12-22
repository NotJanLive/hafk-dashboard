"use client";

import { ArrowUpRight, Ban, Flag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, buttonClasses } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { DeleteMessageDialog } from "@/components/ui/delete-message-dialog";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { Poll } from "@/lib/bot-api/types";
import { closePoll, deletePoll } from "./actions";

export function PollActions({
  guildId,
  poll,
  redirectAfterDelete = false,
}: {
  guildId: string;
  poll: Poll;
  redirectAfterDelete?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [dialog, setDialog] = useState<"close" | "cancel" | "delete" | null>(null);

  const close = (cancel: boolean) =>
    startTransition(async () => {
      const result = await closePoll(guildId, poll.id, cancel);
      setDialog(null);
      if (result.ok)
        toast.success(cancel ? "Umfrage abgebrochen." : "Umfrage beendet. Das Ergebnis steht jetzt in Discord.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });

  const remove = (deleteMessage: boolean) =>
    startTransition(async () => {
      const result = await deletePoll(guildId, poll.id, deleteMessage);
      setDialog(null);
      if (!result.ok) {
        toast.error(result.message, { description: result.errors?.join(" ") });
        return;
      }
      toast.success("Umfrage gelöscht.");
      if (redirectAfterDelete) router.push(`/servers/${guildId}/polls`);
    });

  return (
    <div className="flex flex-wrap items-center gap-1">
      {poll.jumpUrl && (
        <a
          href={poll.jumpUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonClasses({ variant: "ghost", size: "sm" })}
        >
          <ArrowUpRight />
          <span className="hidden sm:inline">Discord</span>
        </a>
      )}
      {!poll.closedAt && (
        <Button size="sm" variant="secondary" onClick={() => setDialog("close")} disabled={pending}>
          <Flag />
          Beenden
        </Button>
      )}
      {!poll.closedAt && (
        <Button size="sm" variant="ghost" onClick={() => setDialog("cancel")} disabled={pending}>
          <Ban />
          <span className="hidden sm:inline">Abbrechen</span>
        </Button>
      )}
      <DeleteButton
        label="Umfrage löschen"
        disabled={pending}
        onAsk={() => setDialog("delete")}
        onDirect={() => remove(true)}
      />

      <ConfirmDialog
        open={dialog === "close"}
        onClose={() => setDialog(null)}
        title="Umfrage jetzt beenden?"
        description="Danach kann niemand mehr abstimmen und das Ergebnis wird in der Discord-Nachricht für alle sichtbar."
        confirmLabel="Jetzt beenden"
        pending={pending}
        onConfirm={() => close(false)}
      />
      <ConfirmDialog
        open={dialog === "cancel"}
        onClose={() => setDialog(null)}
        title="Umfrage abbrechen?"
        description="Danach kann niemand mehr abstimmen. In Discord wird kein Ergebnis veröffentlicht, hier im Dashboard bleibt es sichtbar."
        confirmLabel="Abbrechen bestätigen"
        danger
        pending={pending}
        onConfirm={() => close(true)}
      />
      <DeleteMessageDialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title="Umfrage löschen?"
        description="Die Umfrage und alle Stimmen werden endgültig gelöscht."
        hint="Soll die Nachricht auch in Discord gelöscht werden? Wenn du sie behältst, bleibt sie ohne Buttons als Erinnerung stehen."
        hasMessage={Boolean(poll.messageId)}
        pending={pending}
        onDelete={remove}
      />
    </div>
  );
}
