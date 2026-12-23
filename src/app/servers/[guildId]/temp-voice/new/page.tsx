import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import { requireConfiguredGuild } from "@/lib/dal";
import { HubEditor } from "../hub-editor";
import { MissingPermissions } from "../missing-permissions";

export const metadata: Metadata = { title: "Neuer Join-Kanal" };

export default async function NewHubPage(props: PageProps<"/servers/[guildId]/temp-voice/new">) {
  const { guildId } = await props.params;
  const { user, guild } = await requireConfiguredGuild(guildId);
  const overview = await botApi.tempVoice.overview(guild.id, user.id);

  return (
    <>
      <PageHeader
        title="Neuer Join-Kanal"
        description="Lege fest, welcher Kanal neue Sprachkanäle erstellt und wie sie aussehen."
      />
      <MissingPermissions permissions={overview.missingPermissions} />
      <HubEditor
        guildId={guild.id}
        hub={null}
        overview={overview}
        channels={guild.channels}
        roles={guild.roles}
        viewer={{ name: user.globalName ?? user.username, username: user.username }}
      />
    </>
  );
}
