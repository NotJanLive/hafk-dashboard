"use client";

import { ArrowUpRight, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { UserChip } from "@/components/discord/user-chip";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { RemoveButton } from "@/components/ui/remove-button";
import type { TempVoiceChannel } from "@/lib/bot-api/types";
import { PRIVACY_LABELS } from "@/lib/temp-voice";
import { deleteTempChannel } from "./actions";

export function ActiveChannels({ guildId, channels }: { guildId: string; channels: TempVoiceChannel[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const remove = (channelId: string) =>
    startTransition(async () => {
      const result = await deleteTempChannel(guildId, channelId);
      if (result.ok) toast.success("Sprachkanal gelöscht.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });

  return (
    <Card>
      <CardHeader
        title="Gerade aktiv"
        description="Alle Sprachkanäle, die im Moment über Temp Voice bestehen."
        actions={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
          >
            <RefreshCw />
            Aktualisieren
          </Button>
        }
      />
      <CardBody>
        {channels.length === 0 ? (
          <p className="py-4 text-center text-sm text-faint">Im Moment gibt es keine temporären Kanäle.</p>
        ) : (
          <ul className="divide-y divide-border">
            {channels.map((channel) => (
              <li key={channel.channelId} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{channel.name}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                    <UserChip
                      id={channel.ownerId}
                      user={{ name: channel.ownerName ?? "Unbekannt", avatarUrl: channel.ownerAvatarUrl }}
                    />
                    <span>
                      {channel.userLimit > 0
                        ? `${channel.memberCount} von ${channel.userLimit} Plätzen belegt`
                        : `${channel.memberCount} ${channel.memberCount === 1 ? "Person" : "Personen"}`}
                    </span>
                  </div>
                </div>
                <Badge>{PRIVACY_LABELS[channel.privacy]}</Badge>
                <a
                  href={`https://discord.com/channels/${guildId}/${channel.channelId}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  <ArrowUpRight />
                  <span className="hidden sm:inline">Discord</span>
                </a>
                <RemoveButton
                  label="Sprachkanal löschen"
                  title={`„${channel.name}“ löschen?`}
                  description="Alle Personen im Kanal werden getrennt."
                  disabled={pending}
                  onRemove={() => remove(channel.channelId)}
                />
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
