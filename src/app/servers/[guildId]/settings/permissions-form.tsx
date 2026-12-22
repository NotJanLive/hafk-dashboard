"use client";

import { Ban, ChevronDown, Eye, History, type LucideIcon, Pencil, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import type { AccessLevel, DashboardPermissions, PermissionModule, Role, RolePermissions } from "@/lib/bot-api/types";
import { roleColor } from "@/lib/discord/cdn";
import { MODULES } from "@/lib/modules";
import { cn } from "@/lib/utils";
import { savePermissions } from "../actions";

const EXTRA: Record<string, { name: string; description: string; icon: LucideIcon; tint: string }> = {
  "audit-log": {
    name: "Änderungsprotokoll",
    description: "Wer wann was im Dashboard oder in Discord geändert hat",
    icon: History,
    tint: "bg-slate-500/15 text-slate-300",
  },
};

const LEVELS: { value: AccessLevel; label: string; icon: LucideIcon; active: string }[] = [
  { value: "EDIT", label: "Bearbeiten", icon: Pencil, active: "bg-primary text-white" },
  { value: "VIEW", label: "Nur lesen", icon: Eye, active: "bg-warning/20 text-warning" },
  { value: "NONE", label: "Kein Zugriff", icon: Ban, active: "bg-danger-soft text-danger" },
];

function moduleInfo(module: PermissionModule) {
  const known = MODULES.find((entry) => entry.id === module);
  if (known) return { name: known.name, description: known.description, icon: known.icon, tint: known.tint };
  return EXTRA[module] ?? { name: module, description: "", icon: ShieldCheck, tint: "bg-surface-3 text-muted" };
}

function LevelSwitch({
  value,
  onChange,
  label,
}: {
  value: AccessLevel | null;
  onChange: (level: AccessLevel) => void;
  label: string;
}) {
  return (
    <div className="flex shrink-0 rounded-lg bg-surface-2 p-1" role="radiogroup" aria-label={label}>
      {LEVELS.map((level) => {
        const active = value === level.value;
        return (
          <button
            key={level.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(level.value)}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap text-muted transition-colors hover:text-text disabled:cursor-not-allowed",
              active && level.active,
            )}
          >
            <level.icon className="size-3.5" />
            {level.label}
          </button>
        );
      })}
    </div>
  );
}

function common(entry: RolePermissions, modules: PermissionModule[]) {
  const levels = new Set(modules.map((module) => entry.modules[module] ?? "EDIT"));
  return levels.size === 1 ? [...levels][0]! : null;
}

function summary(entry: RolePermissions, modules: PermissionModule[]) {
  const shared = common(entry, modules);
  if (shared === "EDIT") return "Voller Zugriff";
  if (shared === "VIEW") return "Alles nur lesen";
  if (shared === "NONE") return "Kein Zugriff";
  return LEVELS.map((level) => ({
    label: level.label,
    count: modules.filter((module) => (entry.modules[module] ?? "EDIT") === level.value).length,
  }))
    .filter((level) => level.count > 0)
    .map((level) => `${level.count}× ${level.label}`)
    .join(" · ");
}

export function PermissionsForm({
  guildId,
  permissions,
  roles,
  editable,
}: {
  guildId: string;
  permissions: DashboardPermissions;
  roles: Role[];
  editable: boolean;
}) {
  const [draft, setDraft] = useState<RolePermissions[]>(permissions.roles);
  const [opened, setOpened] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const changed = JSON.stringify(draft) !== JSON.stringify(permissions.roles);
  const roleOf = (roleId: string) => roles.find((candidate) => candidate.id === roleId);

  const set = (roleId: string, module: PermissionModule, level: AccessLevel) =>
    setDraft((entries) =>
      entries.map((entry) =>
        entry.roleId === roleId ? { ...entry, modules: { ...entry.modules, [module]: level } } : entry,
      ),
    );

  const setAll = (roleId: string, level: AccessLevel) =>
    setDraft((entries) =>
      entries.map((entry) =>
        entry.roleId === roleId
          ? {
              ...entry,
              modules: Object.fromEntries(
                permissions.modules.map((module) => [module, level]),
              ) as RolePermissions["modules"],
            }
          : entry,
      ),
    );

  const save = () =>
    startTransition(async () => {
      const result = await savePermissions(guildId, draft);
      if (result.status === "success") toast.success(result.message);
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });

  return (
    <Card className="mt-8">
      <CardHeader
        title="Rechte der Dashboard-Rollen"
        description="Lege pro Rolle fest, welche Module sie sehen und ändern darf. Hat jemand mehrere Rollen, zählt das höchste Recht. Admins und „Server verwalten“ dürfen immer alles."
      />
      <CardBody className="space-y-5">
        {draft.length === 0 ? (
          <p className="text-sm text-faint">Füge oben zuerst Dashboard-Rollen hinzu und speichere.</p>
        ) : (
          <ul className="space-y-2">
            {draft.map((entry) => {
              const role = roleOf(entry.roleId);
              const name = role?.name ?? "Gelöschte Rolle";
              const expanded = opened === entry.roleId;
              return (
                <li
                  key={entry.roleId}
                  className={cn("rounded-xl border", expanded ? "border-primary/50" : "border-border")}
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpened(expanded ? null : entry.roleId)}
                    className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-surface-2"
                  >
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ background: roleColor(role?.color ?? 0) ?? "var(--faint)" }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name}</span>
                    <span className="text-xs text-muted">{summary(entry, permissions.modules)}</span>
                    <ChevronDown
                      className={cn("size-4 shrink-0 text-faint transition-transform", expanded && "rotate-180")}
                    />
                  </button>
                  {expanded && (
                    <fieldset disabled={!editable} className="border-t border-border px-4 py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="text-xs font-semibold text-faint">Alle Module</span>
                        <LevelSwitch
                          value={common(entry, permissions.modules)}
                          onChange={(level) => setAll(entry.roleId, level)}
                          label={`Alle Module für ${name}`}
                        />
                      </div>
                      {permissions.modules.map((module) => {
                        const info = moduleInfo(module);
                        return (
                          <div
                            key={module}
                            title={info.description}
                            className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border py-2"
                          >
                            <info.icon className="size-4 shrink-0 text-faint" />
                            <span className="min-w-32 flex-1 text-sm font-medium">{info.name}</span>
                            <LevelSwitch
                              value={entry.modules[module] ?? "EDIT"}
                              onChange={(level) => set(entry.roleId, module, level)}
                              label={`${info.name} für ${name}`}
                            />
                          </div>
                        );
                      })}
                    </fieldset>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
      {editable && draft.length > 0 && (
        <CardFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDraft(permissions.roles)}
            disabled={!changed || pending}
          >
            Zurücksetzen
          </Button>
          <Button type="button" onClick={save} disabled={!changed || pending}>
            {pending ? "Wird gespeichert…" : "Rechte speichern"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
