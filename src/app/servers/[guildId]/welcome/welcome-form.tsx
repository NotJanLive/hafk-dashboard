"use client";

import { DoorOpen, Hand, Mail, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { DiscordPreview } from "@/components/embeds/discord-preview";
import { MessageEditor } from "@/components/embeds/message-editor";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardFooter, CardHeader } from "@/components/ui/card";
import { ChannelSelect } from "@/components/ui/channel-select";
import { Field } from "@/components/ui/field";
import { RolePicker } from "@/components/ui/role-picker";
import { Switch } from "@/components/ui/switch";
import type { Channel, MessagePayload, Role, WelcomeSettings } from "@/lib/bot-api/types";
import { cleanPayload, payloadErrors } from "@/lib/embeds/payload";
import { prefixed, useValidation } from "@/lib/use-validation";
import { cn } from "@/lib/utils";
import { saveWelcome, testWelcome } from "./actions";

type Tab = "join" | "dm" | "leave";

const DEFAULT_JOIN: MessagePayload = {
  content: "{user}",
  embeds: [
    {
      title: "Willkommen auf {server}! 👋",
      description: "Schön, dass du da bist, {user.name}. Du bist unser {membercount}. Mitglied.",
      color: 0x5b6cff,
      thumbnail: { url: "{user.avatar}" },
    },
  ],
};

const DEFAULT_DM: MessagePayload = {
  content: "",
  embeds: [
    {
      title: "Willkommen auf {server}!",
      description: "Hi {user.name}, schau dir am besten zuerst die Regeln an. Viel Spaß!",
      color: 0x5b6cff,
    },
  ],
};

const DEFAULT_LEAVE: MessagePayload = {
  content: "",
  embeds: [{ description: "**{user.name}** hat den Server verlassen. Wir sind jetzt {membercount}.", color: 0x4e5058 }],
};

const PLACEHOLDERS = [
  ["{user}", "Erwähnung"],
  ["{user.name}", "Anzeigename"],
  ["{user.tag}", "Benutzername"],
  ["{user.avatar}", "Avatar-URL"],
  ["{server}", "Servername"],
  ["{server.icon}", "Server-Icon"],
  ["{membercount}", "Mitgliederzahl"],
] as const;

function preview(payload: MessagePayload, viewer: string, server: string): MessagePayload {
  const fill = (value: string | undefined) =>
    value
      ?.replaceAll("{user}", `@${viewer}`)
      .replaceAll("{user.name}", viewer)
      .replaceAll("{user.tag}", viewer.toLowerCase())
      .replaceAll("{user.id}", "123456789012345678")
      .replaceAll("{server}", server)
      .replaceAll("{membercount}", "128");
  const url = (value: string | undefined) => (value && !value.includes("{") ? value : undefined);
  return {
    content: fill(payload.content),
    embeds: (payload.embeds ?? []).map((embed) => ({
      ...embed,
      title: fill(embed.title),
      description: fill(embed.description),
      author: embed.author && { ...embed.author, name: fill(embed.author.name), icon_url: url(embed.author.icon_url) },
      footer: embed.footer && { ...embed.footer, text: fill(embed.footer.text), icon_url: url(embed.footer.icon_url) },
      thumbnail: embed.thumbnail && { url: url(embed.thumbnail.url) },
      image: embed.image && { url: url(embed.image.url) },
      fields: embed.fields?.map((field) => ({
        ...field,
        name: fill(field.name) ?? "",
        value: fill(field.value) ?? "",
      })),
    })),
  };
}

export function WelcomeForm({
  guildId,
  settings,
  channels,
  roles,
  bot,
  viewer,
}: {
  guildId: string;
  settings: WelcomeSettings;
  channels: Channel[];
  roles: Role[];
  bot: { name: string; avatarUrl: string | null };
  viewer: { name: string };
}) {
  const [draft, setDraft] = useState<WelcomeSettings>({
    ...settings,
    payload: settings.payload ?? DEFAULT_JOIN,
    dmPayload: settings.dmPayload ?? DEFAULT_DM,
    leavePayload: settings.leavePayload ?? DEFAULT_LEAVE,
  });
  const [tab, setTab] = useState<Tab>("join");
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<WelcomeSettings>) => setDraft((current) => ({ ...current, ...patch }));
  const server = "dein Server";

  const body = (): WelcomeSettings => ({
    ...draft,
    payload: draft.payload && cleanPayload(draft.payload),
    dmPayload: draft.dmPayload && cleanPayload(draft.dmPayload),
    leavePayload: draft.leavePayload && cleanPayload(draft.leavePayload),
  });

  const errors = {
    "join.channel": draft.enabled && !draft.channelId ? "Wähle den Kanal für die Begrüßung aus." : undefined,
    ...(draft.enabled && draft.payload ? prefixed("join", payloadErrors(draft.payload)) : {}),
    ...(draft.dmEnabled && draft.dmPayload ? prefixed("dm", payloadErrors(draft.dmPayload)) : {}),
    "leave.channel":
      draft.leaveEnabled && !draft.leaveChannelId ? "Wähle den Kanal für die Abschiedsnachricht aus." : undefined,
    ...(draft.leaveEnabled && draft.leavePayload ? prefixed("leave", payloadErrors(draft.leavePayload)) : {}),
  };
  const validation = useValidation(errors);
  const failing = (scope: Tab) => Object.entries(errors).some(([key, value]) => value && key.startsWith(`${scope}.`));

  const validate = (scope?: Tab) => {
    const order: Tab[] = scope ? [scope] : ["join", "dm", "leave"];
    const first = order.find(failing);
    if (!first) return true;
    setTab(first);
    validation.check();
    return false;
  };

  const save = () => {
    if (!validate()) return;
    startTransition(async () => {
      const result = await saveWelcome(guildId, body());
      if (result.ok) toast.success("Begrüßung gespeichert.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });
  };

  const test = (kind: Tab) => {
    if (!validate(kind)) return;
    startTransition(async () => {
      const result = await testWelcome(guildId, kind, body());
      if (result.ok) toast.success(kind === "dm" ? "Test-DM an dich gesendet." : "Testnachricht gesendet.");
      else toast.error(result.message, { description: result.errors?.join(" ") });
    });
  };

  const tabs: { id: Tab; label: string; icon: typeof Hand; active: boolean }[] = [
    { id: "join", label: "Begrüßung", icon: Hand, active: draft.enabled },
    { id: "dm", label: "Direktnachricht", icon: Mail, active: draft.dmEnabled },
    { id: "leave", label: "Abschied", icon: DoorOpen, active: draft.leaveEnabled },
  ];

  const current: { payload: MessagePayload; onChange: (payload: MessagePayload) => void } =
    tab === "join"
      ? { payload: draft.payload ?? DEFAULT_JOIN, onChange: (payload) => set({ payload }) }
      : tab === "dm"
        ? { payload: draft.dmPayload ?? DEFAULT_DM, onChange: (dmPayload) => set({ dmPayload }) }
        : { payload: draft.leavePayload ?? DEFAULT_LEAVE, onChange: (leavePayload) => set({ leavePayload }) };

  return (
    <div className="space-y-6">
      <nav className="flex gap-1 border-b border-border" aria-label="Nachrichten">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-current={tab === item.id ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === item.id ? "border-primary text-text" : "border-transparent text-muted hover:text-text",
            )}
          >
            <item.icon className="size-4" />
            {item.label}
            <span
              className={cn(
                "size-2 rounded-full",
                validation.shown && failing(item.id) ? "bg-danger" : item.active ? "bg-success" : "bg-surface-3",
              )}
            />
          </button>
        ))}
      </nav>

      <Card>
        <CardBody className="space-y-4 pt-5">
          {tab === "join" && (
            <>
              <div className="-mx-3">
                <Switch
                  checked={draft.enabled}
                  onChange={(enabled) => set({ enabled })}
                  label="Neue Mitglieder im Kanal begrüßen"
                />
              </div>
              <Field label="Kanal" custom required={draft.enabled} error={validation.error("join.channel")}>
                <ChannelSelect
                  channels={channels}
                  value={draft.channelId ?? ""}
                  onChange={(channelId) => set({ channelId })}
                  roles={roles}
                />
              </Field>
            </>
          )}
          {tab === "dm" && (
            <div className="-mx-3">
              <Switch
                checked={draft.dmEnabled}
                onChange={(dmEnabled) => set({ dmEnabled })}
                label="Neuen Mitgliedern eine Direktnachricht schicken"
                description="Kommt nur an, wenn die Person DMs von Server-Mitgliedern erlaubt."
              />
            </div>
          )}
          {tab === "leave" && (
            <>
              <div className="-mx-3">
                <Switch
                  checked={draft.leaveEnabled}
                  onChange={(leaveEnabled) => set({ leaveEnabled })}
                  label="Eine Nachricht senden, wenn jemand den Server verlässt"
                />
              </div>
              <Field label="Kanal" custom required={draft.leaveEnabled} error={validation.error("leave.channel")}>
                <ChannelSelect
                  channels={channels}
                  value={draft.leaveChannelId ?? ""}
                  onChange={(leaveChannelId) => set({ leaveChannelId })}
                  roles={roles}
                />
              </Field>
            </>
          )}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <span className="text-faint">Platzhalter:</span>
            {PLACEHOLDERS.map(([key, label]) => (
              <code key={key} className="rounded bg-surface-2 px-1.5 py-0.5" title={label}>
                {key}
              </code>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <MessageEditor
            key={tab}
            value={current.payload}
            onChange={current.onChange}
            error={(key) => validation.error(`${tab}.${key}`)}
          />
        </Card>
        <div className="space-y-3 xl:sticky xl:top-24 xl:self-start">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold tracking-wide text-faint uppercase">Vorschau</p>
            <Button type="button" variant="secondary" size="sm" onClick={() => test(tab)} disabled={pending}>
              <Send />
              {tab === "dm" ? "Test-DM an mich" : "Test senden"}
            </Button>
          </div>
          <DiscordPreview
            payload={preview(cleanPayload(current.payload), viewer.name, server)}
            botName={bot.name}
            botAvatarUrl={bot.avatarUrl}
            channels={channels}
            roles={roles}
          />
        </div>
      </div>

      <Card>
        <CardHeader
          title="Automatische Rollen"
          description="Diese Rollen bekommt jedes neue Mitglied direkt beim Beitreten. Die Bot-Rolle muss über ihnen stehen."
        />
        <CardBody className="space-y-4">
          <RolePicker
            name="welcomeRoleIds"
            roles={roles}
            defaultValue={draft.roleIds}
            max={10}
            onChange={(roleIds) => set({ roleIds })}
          />
          <div className="-mx-3">
            <Switch
              checked={draft.ignoreBots}
              onChange={(ignoreBots) => set({ ignoreBots })}
              label="Bots ignorieren"
              description="Keine Begrüßung, Abschied oder Rollen für Bots."
            />
          </div>
        </CardBody>
        <CardFooter>
          <Button type="button" onClick={save} disabled={pending}>
            {pending ? "Wird gespeichert…" : "Speichern"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
