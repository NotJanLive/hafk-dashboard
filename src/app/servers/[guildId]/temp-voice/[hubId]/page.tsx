import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import { requireConfiguredGuild } from "@/lib/dal";
import { HubEditor } from "../hub-editor";
import { MissingPermissions } from "../missing-permissions";

export const metadata: Metadata = { title: "Join-Kanal bearbeiten" };

export default async function EditHubPage(props: PageProps<"/servers/[guildId]/temp-voice/[hubId]">) {
  const { guildId, hubId } = await props.params;
  const { user, guild } = await requireConfiguredGuild(guildId);
  const overview = await botApi.tempVoice.overview(guild.id, user.id);
  const hub = overview.hubs.find((candidate) => candidate.id === hubId);
  if (!hub) notFound();

  return (
    <>
      <PageHeader
        title={hub.channelName ?? "Gelöschter Kanal"}
        description="Änderungen gelten für alle Kanäle, die ab jetzt entstehen."
      />
      <MissingPermissions permissions={overview.missingPermissions} />
      <HubEditor
        key={JSON.stringify(hub)}
        guildId={guild.id}
        hub={hub}
        overview={overview}
        channels={guild.channels}
        roles={guild.roles}
        viewer={{ name: user.globalName ?? user.username, username: user.username }}
      />
    </>
  );
}
