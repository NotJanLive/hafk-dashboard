"use client";

import { Mic, Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeleteButton } from "@/components/ui/delete-button";
import { DeleteMessageDialog } from "@/components/ui/delete-message-dialog";
import type { Channel, TempVoiceChannel, TempVoiceHub } from "@/lib/bot-api/types";
import { PRIVACY_LABELS } from "@/lib/temp-voice";
import { deleteHub } from "./actions";

export function HubList({
  guildId,
  hubs,
  active,
  channels,
}: {
  guildId: string;
  hubs: TempVoiceHub[];
  active: TempVoiceChannel[];
  channels: Channel[];
}) {
  const [confirming, setConfirming] = useState<TempVoiceHub | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = (hub: TempVoiceHub, deleteChannel: boolean) =>
    startTransition(async () => {
      const result = await deleteHub(guildId, hub.id, deleteChannel);
      setConfirming(null);
      if (result.ok) toast.success("Join-Kanal entfernt.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });

  if (hubs.length === 0) {
    return (
      <Card className="p-10 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <Mic className="size-6" />
        </span>
        <p className="mt-4 font-bold">Noch kein Join-Kanal eingerichtet</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted">
          Erstelle einen Join-Kanal. Wer ihn betritt, landet direkt im eigenen Sprachkanal und kann ihn umbenennen,
          sperren und Leute einladen.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <DeleteMessageDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        title={`„${confirming?.channelName ?? "Gelöschter Kanal"}“ entfernen?`}
        description="Der Kanal erstellt danach keine Sprachkanäle mehr. Bestehende verschwinden, sobald sie leer sind."
        hint="Soll der Join-Kanal auch in Discord gelöscht werden?"
        keepLabel="Kanal behalten"
        hasMessage={Boolean(confirming?.channelName)}
        pending={pending}
        onDelete={(deleteChannel) => confirming && remove(confirming, deleteChannel)}
      />
      {hubs.map((hub) => {
        const count = active.filter((channel) => channel.hubId === hub.id).length;
        const category = channels.find((channel) => channel.id === hub.categoryId);
        return (
          <Card key={hub.id} className="flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold">{hub.channelName ?? "Gelöschter Kanal"}</h3>
                {hub.channelName ? (
                  <Badge tone={count > 0 ? "success" : "neutral"}>{count} aktiv</Badge>
                ) : (
                  <Badge tone="danger">Kanal fehlt</Badge>
                )}
                <Badge>{PRIVACY_LABELS[hub.privacy]}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted">
                {hub.channelName
                  ? `Name: ${hub.namePattern} · ${hub.userLimit === 0 ? "ohne Limit" : `${hub.userLimit} Plätze`}${category ? ` · in ${category.name}` : ""}`
                  : "Der Kanal wurde in Discord gelöscht. Wähle einen neuen aus oder entferne den Eintrag."}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <ButtonLink href={`/servers/${guildId}/temp-voice/${hub.id}`} variant="secondary" size="sm">
                <Pencil />
                Bearbeiten
              </ButtonLink>
              <DeleteButton
                label="Join-Kanal entfernen"
                disabled={pending}
                onAsk={() => setConfirming(hub)}
                onDirect={() => remove(hub, true)}
              />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
