import { Eye, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import type { PermissionModule } from "@/lib/bot-api/types";
import { requireConfiguredGuild } from "@/lib/dal";

export async function ModuleGuard({
  guildId,
  module,
  children,
}: {
  guildId: string;
  module: PermissionModule;
  children: ReactNode;
}) {
  const { guild } = await requireConfiguredGuild(guildId);
  const level = guild.permissions?.[module] ?? "EDIT";

  if (level === "NONE") {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <Lock className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold">Kein Zugriff</h1>
        <p className="mt-2 text-sm text-muted">
          Deine Dashboard-Rolle hat für dieses Modul keine Berechtigung. Ein Admin kann das unter Einstellungen ändern.
        </p>
        <ButtonLink href={`/servers/${guild.id}`} variant="secondary" className="mt-6">
          Zur Übersicht
        </ButtonLink>
      </div>
    );
  }

  if (level === "VIEW") {
    return (
      <>
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm">
          <Eye className="size-4 shrink-0 text-warning" />
          <span>
            <span className="font-semibold">Nur lesen.</span> Du kannst dir alles ansehen, aber nichts ändern.
          </span>
        </div>
        <fieldset disabled className="contents">
          {children}
        </fieldset>
      </>
    );
  }

  return <>{children}</>;
}
