import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import { requireConfiguredGuild } from "@/lib/dal";
import { WelcomeForm } from "./welcome-form";

export const metadata: Metadata = { title: "Begrüßung" };

export default async function WelcomePage(props: PageProps<"/servers/[guildId]/welcome">) {
  const { guildId } = await props.params;
  const { user, guild } = await requireConfiguredGuild(guildId);
  const [settings, bot] = await Promise.all([botApi.welcome.get(guild.id, user.id), botApi.bot().catch(() => null)]);

  return (
    <>
      <PageHeader
        title="Begrüßung"
        description="Heiße neue Mitglieder im Kanal und per DM willkommen, vergib automatisch Rollen und verabschiede Mitglieder, die gehen."
      />
      <WelcomeForm
        key={JSON.stringify(settings)}
        guildId={guild.id}
        settings={settings}
        channels={guild.channels}
        roles={guild.roles}
        bot={{ name: bot?.username ?? "HAFK-Bot", avatarUrl: bot?.avatarUrl ?? null }}
        viewer={{ name: user.globalName ?? user.username }}
      />
    </>
  );
}
