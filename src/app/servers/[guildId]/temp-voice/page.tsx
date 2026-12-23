import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import { requireConfiguredGuild } from "@/lib/dal";
import { ActiveChannels } from "./active-channels";
import { HubList } from "./hub-list";
import { MissingPermissions } from "./missing-permissions";

export const metadata: Metadata = { title: "Temp Voice" };

export default async function TempVoicePage(props: PageProps<"/servers/[guildId]/temp-voice">) {
  const { guildId } = await props.params;
  const { user, guild } = await requireConfiguredGuild(guildId);
  const overview = await botApi.tempVoice.overview(guild.id, user.id);

  return (
    <>
      <PageHeader
        title="Temp Voice"
        description="Wer einen Join-Kanal betritt, bekommt einen eigenen Sprachkanal. Ist er leer, verschwindet er wieder."
        actions={
          overview.hubs.length < overview.maxHubs && (
            <ButtonLink href={`/servers/${guild.id}/temp-voice/new`}>
              <Plus />
              Neuer Join-Kanal
            </ButtonLink>
          )
        }
      />
      <MissingPermissions permissions={overview.missingPermissions} />
      <div className="space-y-8">
        <HubList guildId={guild.id} hubs={overview.hubs} active={overview.channels} channels={guild.channels} />
        <ActiveChannels guildId={guild.id} channels={overview.channels} />
      </div>
    </>
  );
}
