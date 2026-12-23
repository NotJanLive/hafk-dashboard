import { CircleAlert } from "lucide-react";

export function MissingPermissions({ permissions }: { permissions: string[] }) {
  if (permissions.length === 0) return null;
  return (
    <div className="mb-6 flex gap-4 rounded-2xl border border-warning/30 bg-warning-soft p-5">
      <CircleAlert className="size-5 shrink-0 text-warning" />
      <div className="text-sm">
        <p className="font-semibold text-warning">Dem Bot fehlen Rechte für Temp Voice</p>
        <p className="mt-1 text-muted">
          {permissions.join(", ")}. Gib der Bot-Rolle diese Rechte in den Servereinstellungen von Discord, vorher kann
          der Bot keine Sprachkanäle erstellen.
        </p>
      </div>
    </div>
  );
}
