import type { Metadata } from "next";
import { RotateCcw } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader, PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import { requireConfiguredGuild } from "@/lib/dal";
import { PermissionsForm } from "./permissions-form";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function SettingsPage(props: PageProps<"/servers/[guildId]/settings">) {
  const { guildId } = await props.params;
  const { user, guild, settings } = await requireConfiguredGuild(guildId);
  const admin = guild.grant !== "DASHBOARD_ROLE";
  const permissions = await botApi.permissions(guild.id, user.id);

  return (
    <>
      <PageHeader title="Einstellungen" description="Allgemeine Einstellungen für diesen Server." />
      {!admin && (
        <p className="mb-6 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-muted">
          Diese Einstellungen dürfen nur Admins und Mitglieder mit „Server verwalten“ ändern.
        </p>
      )}
      <fieldset disabled={!admin} className="contents">
        <SettingsForm guildId={guild.id} settings={settings} roles={guild.roles} />
      </fieldset>
      <PermissionsForm
        key={JSON.stringify(permissions.roles)}
        guildId={guild.id}
        permissions={permissions}
        roles={guild.roles}
        editable={admin}
      />

      {admin && (
        <Card className="mt-8 border-danger/30">
          <CardHeader
            title="Gefahrenzone"
            description="Setzt den Bot auf diesem Server zurück: gespeicherte Daten, gesendete Nachrichten und erstellte Kanäle. Du wählst aus, was gelöscht wird."
          />
          <CardBody>
            <ButtonLink href={`/servers/${guild.id}/settings/reset`} variant="danger">
              <RotateCcw />
              Bot zurücksetzen
            </ButtonLink>
          </CardBody>
        </Card>
      )}
    </>
  );
}
