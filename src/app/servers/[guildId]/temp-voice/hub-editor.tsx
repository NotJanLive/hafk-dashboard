"use client";

import { ChevronDown, Eye, EyeOff, Lock, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { CategorySelect, ChannelSelect } from "@/components/ui/channel-select";
import { type Choice, ChoiceGrid } from "@/components/ui/choice-grid";
import { Field, Input } from "@/components/ui/field";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import type {
  Channel,
  Role,
  TempVoiceHub,
  TempVoiceHubInput,
  TempVoiceOverview,
  TempVoicePrivacy,
} from "@/lib/bot-api/types";
import {
  bitrateOptions,
  DEFAULT_PATTERN,
  MAX_NAME,
  NAME_PLACEHOLDERS,
  parseLimit,
  previewName,
  PRIVACY_LABELS,
} from "@/lib/temp-voice";
import { useValidation } from "@/lib/use-validation";
import { saveHub } from "./actions";

const PRIVACY: Choice<TempVoicePrivacy>[] = [
  { value: "PUBLIC", label: PRIVACY_LABELS.PUBLIC, description: "Alle können beitreten", icon: Eye },
  {
    value: "LOCKED",
    label: PRIVACY_LABELS.LOCKED,
    description: "Alle sehen ihn, nur Eingeladene kommen rein",
    icon: Lock,
  },
  { value: "HIDDEN", label: PRIVACY_LABELS.HIDDEN, description: "Nur Eingeladene sehen ihn", icon: EyeOff },
];

export function HubEditor({
  guildId,
  hub,
  overview,
  channels,
  roles,
  viewer,
}: {
  guildId: string;
  hub: TempVoiceHub | null;
  overview: TempVoiceOverview;
  channels: Channel[];
  roles: Role[];
  viewer: { name: string; username: string };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState<TempVoiceHubInput>({
    channelId: hub?.channelName ? hub.channelId : null,
    categoryId: hub?.categoryId ?? null,
    namePattern: hub?.namePattern ?? DEFAULT_PATTERN,
    userLimit: hub?.userLimit ?? 0,
    privacy: hub?.privacy ?? "PUBLIC",
    bitrate: hub?.bitrate ?? null,
    remember: hub?.remember ?? true,
    panel: hub?.panel ?? true,
  });
  const set = (patch: Partial<TempVoiceHubInput>) => setDraft((current) => ({ ...current, ...patch }));

  const taken = [
    ...overview.hubs.filter((other) => other.id !== hub?.id).map((other) => other.channelId),
    ...overview.channels.map((channel) => channel.channelId),
  ];
  const validation = useValidation({
    channel: draft.channelId ? undefined : "Wähle den Join-Kanal aus.",
    name: draft.namePattern.trim() ? undefined : "Gib einen Kanalnamen an.",
  });

  const join = channels.find((channel) => channel.id === draft.channelId);
  const category = channels.find((channel) => channel.id === (draft.categoryId ?? join?.parentId));

  const save = () => {
    if (!validation.check()) return;
    startTransition(async () => {
      const result = await saveHub(guildId, hub?.id ?? null, draft);
      if (!result.ok) {
        toast.error(result.message, { description: result.errors?.join(" ") });
        return;
      }
      toast.success(hub ? "Join-Kanal gespeichert." : "Join-Kanal eingerichtet.");
      router.push(`/servers/${guildId}/temp-voice`);
    });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card>
        <CardHeader title="Kanäle" description="Der Join-Kanal bleibt immer bestehen, die anderen entstehen daraus." />
        <CardBody className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Join-Kanal"
              custom
              required
              error={validation.error("channel")}
              hint="Neue Kanäle übernehmen seine Rechte."
            >
              <ChannelSelect
                kind="voice"
                channels={channels}
                exclude={taken}
                value={draft.channelId ?? ""}
                onChange={(channelId) => set({ channelId })}
                placeholder="Sprachkanal auswählen"
                roles={roles}
              />
            </Field>
            <Field label="Neue Kanäle in" custom>
              <CategorySelect
                channels={channels}
                value={draft.categoryId ?? ""}
                onChange={(categoryId) => set({ categoryId: categoryId || null })}
                noneLabel="Wie der Join-Kanal"
                roles={roles}
              />
            </Field>
          </div>

          <Field
            label="Name neuer Kanäle"
            required
            count={draft.namePattern.length}
            max={MAX_NAME}
            error={validation.error("name")}
          >
            <Input
              value={draft.namePattern}
              onChange={(event) => set({ namePattern: event.target.value })}
              maxLength={MAX_NAME}
              placeholder={DEFAULT_PATTERN}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-faint">Platzhalter:</span>
            {NAME_PLACEHOLDERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                title={`${label} einfügen`}
                onClick={() => set({ namePattern: `${draft.namePattern}${key}`.slice(0, MAX_NAME) })}
                className="rounded bg-surface-2 px-1.5 py-0.5 font-mono hover:bg-surface-3"
              >
                {key}
              </button>
            ))}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Plätze" hint="1 bis 99, leer für unbegrenzt.">
              <Input
                inputMode="numeric"
                value={draft.userLimit === 0 ? "" : String(draft.userLimit)}
                onChange={(event) => set({ userLimit: parseLimit(event.target.value) })}
                placeholder="Unbegrenzt"
              />
            </Field>
            <Field label="Tonqualität" hint="Höhere Stufen brauchen Server-Boosts." custom>
              <SelectMenu
                ariaLabel="Tonqualität"
                value={draft.bitrate === null ? "" : String(draft.bitrate)}
                onChange={(value) => set({ bitrate: value ? Number(value) : null })}
                options={[
                  { value: "", label: "Standard von Discord" },
                  ...bitrateOptions(overview.maxBitrate, draft.bitrate).map((step) => ({
                    value: String(step),
                    label: `${step} kbit/s`,
                  })),
                ]}
              />
            </Field>
          </div>

          <div>
            <p className="mb-2 text-[13px] font-semibold text-muted">Sichtbarkeit neuer Kanäle</p>
            <ChoiceGrid options={PRIVACY} value={draft.privacy} onChange={(privacy) => set({ privacy })} />
            <p className="mt-2 text-xs text-faint">
              Besitzer können alles selbst ändern. Dashboard-Rollen, die Temp Voice bearbeiten dürfen, kommen auch in
              gesperrte und versteckte Kanäle.
            </p>
          </div>

          <div className="-mx-3">
            <Switch
              checked={draft.panel}
              onChange={(panel) => set({ panel })}
              label="Bedienfeld im Kanalchat senden"
              description="Buttons zum Umbenennen, Sperren, Einladen und mehr. Ohne Bedienfeld geht alles über /voice."
            />
            <Switch
              checked={draft.remember}
              onChange={(remember) => set({ remember })}
              label="Einstellungen pro Mitglied merken"
              description="Name, Plätze, Sichtbarkeit, Einladungen und Sperren gelten beim nächsten Kanal wieder."
            />
          </div>
        </CardBody>
        <CardFooter>
          <ButtonLink href={`/servers/${guildId}/temp-voice`} variant="ghost">
            Abbrechen
          </ButtonLink>
          <Button type="button" onClick={save} disabled={pending}>
            {pending ? "Wird gespeichert…" : hub ? "Speichern" : "Einrichten"}
          </Button>
        </CardFooter>
      </Card>

      <div className="space-y-3 xl:sticky xl:top-24 xl:self-start">
        <p className="text-xs font-bold tracking-wide text-faint uppercase">Vorschau</p>
        <div className="rounded-2xl border border-border bg-surface p-3 text-[15px]">
          <p className="flex items-center gap-1 px-1 py-1 text-xs font-semibold text-muted">
            <ChevronDown className="size-3" />
            {category?.name ?? "Ohne Kategorie"}
          </p>
          <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted">
            <Volume2 className="size-5 shrink-0" />
            <span className="truncate">{join?.name ?? "➕ Kanal erstellen"}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 rounded-md bg-surface-2 px-2 py-1.5">
            {draft.privacy === "PUBLIC" ? (
              <Volume2 className="size-5 shrink-0 text-muted" />
            ) : (
              <Lock className="size-5 shrink-0 text-muted" />
            )}
            <span className="min-w-0 flex-1 truncate font-medium">
              {previewName(draft.namePattern, viewer.name, viewer.username)}
            </span>
            {draft.userLimit > 0 && (
              <span className="rounded bg-surface-3 px-1.5 text-xs text-muted tabular-nums">
                01 | {String(draft.userLimit).padStart(2, "0")}
              </span>
            )}
          </div>
          <p className="flex items-center gap-2 py-1.5 pl-9 text-sm text-muted">
            <span className="size-5 rounded-full bg-primary" />
            {viewer.name}
          </p>
        </div>
      </div>
    </div>
  );
}
