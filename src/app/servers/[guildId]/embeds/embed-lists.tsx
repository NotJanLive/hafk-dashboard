"use client";

import { ArrowUpRight, Globe, Lock, Pencil, Send } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import { DeleteMessageDialog } from "@/components/ui/delete-message-dialog";
import { ConfirmDialog } from "@/components/ui/dialog";
import type { EmbedTemplate, SentMessage } from "@/lib/bot-api/types";
import { colorToHex } from "@/lib/embeds/payload";
import { formatRelative } from "@/lib/utils";
import { type ActionResult, deleteSentEmbed, deleteTemplate } from "./actions";

function Empty({ children }: { children: React.ReactNode }) {
  return <Card className="p-10 text-center text-sm text-muted">{children}</Card>;
}

function ColorDot({ color }: { color: number | undefined }) {
  return <span className="size-3 shrink-0 rounded-full" style={{ background: colorToHex(color) }} />;
}

function useAction() {
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>, success: string, onDone?: () => void) =>
    startTransition(async () => {
      const result = await action();
      onDone?.();
      if (result.ok) {
        toast.success(success);
      } else {
        toast.error(result.message, { description: result.errors?.join(" ") });
      }
    });
  return { pending, run };
}

export function SentList({ guildId, messages }: { guildId: string; messages: SentMessage[] }) {
  const [confirming, setConfirming] = useState<SentMessage | null>(null);
  const { pending, run } = useAction();
  const remove = (message: SentMessage, inDiscord: boolean) =>
    run(
      () => deleteSentEmbed(guildId, message.id, inDiscord),
      inDiscord ? "Nachricht gelöscht." : "Aus der Liste entfernt.",
      () => setConfirming(null),
    );
  if (messages.length === 0) {
    return (
      <Empty>Noch keine Embeds gesendet. Erstelle dein erstes über „Neues Embed“ oder mit /embed in Discord.</Empty>
    );
  }
  return (
    <Card>
      <DeleteMessageDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title="Embed löschen?"
        description={confirming ? `„${confirming.label}“ in #${confirming.channelName ?? "gelöschter Kanal"}` : ""}
        hint="Soll die Nachricht auch in Discord gelöscht werden? Wenn du sie nur aus der Liste entfernst, bleibt sie in Discord stehen, lässt sich aber nicht mehr bearbeiten."
        keepLabel="Nur aus Liste"
        pending={pending}
        onDelete={(inDiscord) => confirming && remove(confirming, inDiscord)}
      />
      <ul className="divide-y divide-border">
        {messages.map((message) => (
          <li key={message.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <ColorDot color={message.payload.embeds?.[0]?.color} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{message.label}</p>
              <p className="mt-0.5 text-sm text-muted">
                #{message.channelName ?? "gelöschter Kanal"} · {formatRelative(message.updatedAt)} geändert
              </p>
            </div>
            <div className="flex items-center gap-1">
              <a
                href={message.jumpUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses({ variant: "ghost", size: "sm" })}
              >
                <ArrowUpRight />
                <span className="hidden sm:inline">Discord</span>
              </a>
              <Link
                href={`/servers/${guildId}/embeds/messages/${message.id}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                <Pencil />
                Bearbeiten
              </Link>
              <DeleteButton
                label="Löschen"
                disabled={pending}
                onAsk={() => setConfirming(message)}
                onDirect={() => remove(message, true)}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function TemplateList({ guildId, templates }: { guildId: string; templates: EmbedTemplate[] }) {
  const { pending, run } = useAction();
  const [deleting, setDeleting] = useState<EmbedTemplate | null>(null);
  if (templates.length === 0) {
    return <Empty>Noch keine Vorlagen. Speichere ein Embed als Vorlage, um es später schnell wieder zu senden.</Empty>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Vorlage löschen?"
        description={deleting ? `Die Vorlage „${deleting.name}“ wird endgültig gelöscht.` : undefined}
        confirmLabel="Löschen"
        danger
        pending={pending}
        onConfirm={() => {
          if (deleting)
            run(
              () => deleteTemplate(guildId, deleting.id),
              "Vorlage gelöscht.",
              () => setDeleting(null),
            );
        }}
      />
      {templates.map((template) => (
        <Card key={template.id} className="flex flex-col p-5">
          <div className="flex items-center gap-3">
            <ColorDot color={template.payload.embeds?.[0]?.color} />
            <h3 className="min-w-0 flex-1 truncate font-bold">{template.name}</h3>
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted"
              title={template.shared ? "Alle mit Zugriff sehen diese Vorlage" : "Nur du siehst diese Vorlage"}
            >
              {template.shared ? <Globe className="size-3" /> : <Lock className="size-3" />}
              {template.shared ? "Global" : "Privat"}
            </span>
          </div>
          {!template.own && <p className="mt-1 text-xs text-faint">von {template.createdByName ?? "unbekannt"}</p>}
          <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">
            {template.payload.embeds?.[0]?.description || template.payload.content || "Ohne Beschreibung"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/servers/${guildId}/embeds/new?template=${template.id}`}
              className={buttonClasses({ size: "sm" })}
            >
              <Send />
              Senden
            </Link>
            <Link
              href={`/servers/${guildId}/embeds/templates/${template.id}`}
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              <Pencil />
              Bearbeiten
            </Link>
            {(template.own || template.shared) && (
              <DeleteButton
                label="Vorlage löschen"
                disabled={pending}
                onAsk={() => setDeleting(template)}
                onDirect={() => run(() => deleteTemplate(guildId, template.id), "Vorlage gelöscht.")}
              />
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
