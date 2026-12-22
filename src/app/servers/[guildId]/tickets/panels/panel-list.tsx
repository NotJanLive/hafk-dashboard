"use client";

import { ArrowUpRight, LayoutPanelTop, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import { DeleteMessageDialog } from "@/components/ui/delete-message-dialog";
import { EmojiValue } from "@/components/ui/emoji-picker";
import type { TicketCategory, TicketPanel } from "@/lib/bot-api/types";
import { deletePanel } from "../actions";

export function PanelList({
  guildId,
  panels,
  categories,
}: {
  guildId: string;
  panels: TicketPanel[];
  categories: TicketCategory[];
}) {
  const [confirming, setConfirming] = useState<TicketPanel | null>(null);
  const [pending, startTransition] = useTransition();

  if (panels.length === 0) {
    return (
      <Card className="flex flex-col items-center px-6 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-hover">
          <LayoutPanelTop className="size-6" />
        </span>
        <h2 className="mt-4 text-lg font-bold">Noch kein Panel</h2>
        <p className="mt-1 max-w-md text-sm text-muted">
          Ein Panel ist die Nachricht in Discord, über die Mitglieder ein Ticket öffnen, per Auswahlmenü oder Buttons.
        </p>
      </Card>
    );
  }

  const remove = (panelId: string, deleteMessage: boolean) =>
    startTransition(async () => {
      const result = await deletePanel(guildId, panelId, deleteMessage);
      setConfirming(null);
      if (result.ok) toast.success("Panel gelöscht.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });

  return (
    <div className="space-y-4">
      <DeleteMessageDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={`Panel „${confirming?.name ?? ""}“ löschen?`}
        description="Das Panel wird endgültig gelöscht und funktioniert danach nicht mehr."
        hint="Soll die Nachricht auch in Discord gelöscht werden?"
        hasMessage={Boolean(confirming?.messageId)}
        pending={pending}
        onDelete={(deleteMessage) => confirming && remove(confirming.id, deleteMessage)}
      />
      {panels.map((panel) => (
        <Card key={panel.id} className="p-5">
          <div className="flex flex-wrap items-start gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{panel.name}</h3>
                <Badge tone="primary">{panel.style === "SELECT" ? "Auswahlmenü" : "Buttons"}</Badge>
                {!panel.messageId && (
                  <Badge tone="warning">
                    <TriangleAlert className="size-3" />
                    Nachricht gelöscht, speichern sendet sie neu
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">#{panel.channelName ?? "gelöschter Kanal"}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {panel.categoryIds.map((id) => {
                  const category = categories.find((candidate) => candidate.id === id);
                  if (!category) return null;
                  return (
                    <span
                      key={id}
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-surface-2 px-2.5 text-sm"
                    >
                      {category.emoji && <EmojiValue value={category.emoji} className="size-4 text-sm" />}
                      {category.name}
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {panel.jumpUrl && (
                <a
                  href={panel.jumpUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  <ArrowUpRight />
                  <span className="hidden sm:inline">Discord</span>
                </a>
              )}
              <Link
                href={`/servers/${guildId}/tickets/panels/${panel.id}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <Pencil />
                Bearbeiten
              </Link>
              <DeleteButton
                label="Panel löschen"
                disabled={pending}
                onAsk={() => setConfirming(panel)}
                onDirect={() => remove(panel.id, true)}
              />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
