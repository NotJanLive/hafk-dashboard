"use client";

import { ArrowUpRight, BookmarkPlus, Save, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { DiscordPreview } from "@/components/embeds/discord-preview";
import { JsonDialog } from "@/components/embeds/json-dialog";
import { MessageEditor } from "@/components/embeds/message-editor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChannelSelect } from "@/components/ui/channel-select";
import { PromptDialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import type { Channel, DiscordThread, MessagePayload, Role } from "@/lib/bot-api/types";
import { cleanPayload, payloadErrors } from "@/lib/embeds/payload";
import { useValidation } from "@/lib/use-validation";
import { type ActionResult, editEmbed, loadThreads, saveTemplate, sendEmbed } from "./actions";

const FORUM_TYPES = new Set(["forum", "media"]);
const THREAD_PARENTS = new Set(["text", "news", "forum", "media"]);

export type WorkspaceMode =
  | { kind: "send" }
  | { kind: "edit"; messageId: string; channelName: string | null; jumpUrl: string }
  | { kind: "template"; templateId: string | null; shared: boolean; own: boolean };

export function EmbedWorkspace({
  guildId,
  mode,
  channels,
  roles,
  bot,
  initialPayload,
  initialName = "",
}: {
  guildId: string;
  mode: WorkspaceMode;
  channels: Channel[];
  roles: Role[];
  bot: { name: string; avatarUrl: string | null };
  initialPayload: MessagePayload;
  initialName?: string;
}) {
  const router = useRouter();
  const [payload, setPayload] = useState<MessagePayload>(initialPayload);
  const [name, setName] = useState(initialName);
  const [channelId, setChannelId] = useState("");
  const [threadId, setThreadId] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [threads, setThreads] = useState<{ channelId: string; items: DiscordThread[] } | null>(null);
  const [shared, setShared] = useState(mode.kind === "template" ? mode.shared : true);
  const channel = channels.find((candidate) => candidate.id === channelId);
  const isForum = channel ? FORUM_TYPES.has(channel.type) : false;
  const threadOptions = threads?.channelId === channelId ? threads.items : [];

  useEffect(() => {
    if (!channel || !THREAD_PARENTS.has(channel.type)) return;
    let active = true;
    loadThreads(guildId, channel.id).then((items) => {
      if (active) setThreads({ channelId: channel.id, items });
    });
    return () => {
      active = false;
    };
  }, [guildId, channel]);

  const chooseChannel = (next: string) => {
    setChannelId(next);
    setThreadId("");
  };
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const base = `/servers/${guildId}/embeds`;

  const report = (result: ActionResult, success: string) => {
    if (result.ok) {
      toast.success(success);
      return true;
    }
    toast.error(result.message, { description: result.errors?.join(" ") });
    return false;
  };

  const sendingPost = mode.kind === "send" && isForum && !threadId;
  const validation = useValidation({
    channel: mode.kind === "send" && !channelId ? "Wähle einen Kanal aus." : undefined,
    postTitle: sendingPost && !postTitle.trim() ? "Ein Forum-Beitrag braucht einen Titel." : undefined,
    name: mode.kind === "template" && !name?.trim() ? "Gib der Vorlage einen Namen." : undefined,
    ...payloadErrors(payload),
  });

  const templateValidation = useValidation(payloadErrors(payload));
  const [templateError, setTemplateError] = useState<string | null>(null);
  const problem = validation.summary ?? templateValidation.summary;

  const openTemplateDialog = () => {
    if (!templateValidation.check(true)) return;
    setTemplateError(null);
    setTemplateDialogOpen(true);
  };

  const primary = () => {
    if (!validation.check()) return;
    startTransition(async () => {
      const clean = cleanPayload(payload);
      if (mode.kind === "send") {
        const result = await sendEmbed(guildId, {
          channelId,
          threadId: threadId || null,
          postTitle: isForum && !threadId ? postTitle : null,
          label: name,
          payload: clean,
        });
        if (report(result, isForum && !threadId ? "Forum-Beitrag erstellt." : "Embed gesendet.")) router.push(base);
      } else if (mode.kind === "edit") {
        if (report(await editEmbed(guildId, mode.messageId, { label: name, payload: clean }), "Änderungen übernommen."))
          router.refresh();
      } else {
        const result = await saveTemplate(guildId, mode.templateId, {
          name,
          payload: clean,
          shared: mode.templateId && !mode.own ? null : shared,
        });
        if (report(result, "Vorlage gespeichert.") && !mode.templateId) router.push(`${base}?tab=templates`);
      }
    });
  };

  const saveAsTemplate = (templateName: string) =>
    startTransition(async () => {
      const result = await saveTemplate(guildId, null, {
        name: templateName,
        payload: cleanPayload(payload),
        shared: true,
      });
      if (!result.ok) {
        setTemplateError(result.errors?.length ? result.errors.join(" ") : result.message);
        return;
      }
      setTemplateDialogOpen(false);
      toast.success("Als Vorlage gespeichert.");
    });

  const primaryLabel =
    mode.kind === "send" ? "Senden" : mode.kind === "edit" ? "Änderungen übernehmen" : "Vorlage speichern";
  const PrimaryIcon = mode.kind === "send" ? Send : Save;

  return (
    <div className="space-y-6">
      <PromptDialog
        open={templateDialogOpen}
        onClose={() => setTemplateDialogOpen(false)}
        title="Als Vorlage speichern"
        description="Die Vorlage kannst du später im Dashboard oder mit /embed template in Discord senden."
        label="Name der Vorlage"
        initialValue={name}
        placeholder="z. B. Regeln"
        maxLength={100}
        confirmLabel="Vorlage speichern"
        pending={pending}
        error={templateError}
        onSubmit={saveAsTemplate}
      />
      <Card className="flex flex-wrap items-end gap-4 p-5">
        {mode.kind === "send" && (
          <div className="min-w-56 flex-1">
            <Field label="Kanal" custom required error={validation.error("channel")}>
              <ChannelSelect channels={channels} value={channelId} onChange={chooseChannel} includeForums />
            </Field>
          </div>
        )}
        {mode.kind === "send" &&
          channel &&
          THREAD_PARENTS.has(channel.type) &&
          (isForum || threadOptions.length > 0) && (
            <div className="min-w-56 flex-1">
              <Field label={isForum ? "Beitrag" : "Thread"} custom>
                <SelectMenu
                  value={threadId}
                  onChange={setThreadId}
                  ariaLabel={isForum ? "Beitrag" : "Thread"}
                  searchPlaceholder="Threads durchsuchen …"
                  options={[
                    {
                      value: "",
                      label: isForum ? "Neuen Beitrag erstellen" : "Direkt in den Kanal",
                      prefix: isForum ? "+" : "#",
                    },
                    ...threadOptions.map((thread) => ({
                      value: thread.id,
                      label: thread.name,
                    })),
                  ]}
                />
              </Field>
            </div>
          )}
        {mode.kind === "send" && isForum && !threadId && (
          <div className="min-w-56 flex-1">
            <Field
              label="Titel des Beitrags"
              count={postTitle.length}
              max={100}
              required
              error={validation.error("postTitle")}
            >
              <Input
                value={postTitle}
                onChange={(event) => setPostTitle(event.target.value)}
                maxLength={100}
                placeholder="z. B. Neuigkeiten im Oktober"
              />
            </Field>
          </div>
        )}
        {mode.kind === "edit" && (
          <div className="min-w-56 flex-1 text-sm">
            <p className="font-semibold text-muted">Gesendet in</p>
            <a
              href={mode.jumpUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-semibold hover:text-primary-hover"
            >
              #{mode.channelName ?? "unbekannter Kanal"}
              <ArrowUpRight className="size-4" />
            </a>
          </div>
        )}
        <div className="min-w-56 flex-1">
          <Field
            label={mode.kind === "template" ? "Name der Vorlage" : "Bezeichnung (nur im Dashboard sichtbar)"}
            required={mode.kind === "template"}
            error={validation.error("name")}
          >
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              placeholder={mode.kind === "template" ? "z. B. Regeln" : "Optional, sonst der Titel"}
            />
          </Field>
        </div>
        {mode.kind === "template" && (!mode.templateId || mode.own) && (
          <div className="-mx-3 min-w-56 flex-1">
            <Switch
              checked={shared}
              onChange={setShared}
              label="Global für alle sichtbar"
              description="Aus: Nur du siehst und nutzt diese Vorlage."
            />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <JsonDialog payload={payload} onImport={setPayload} />
          {mode.kind !== "template" && (
            <Button type="button" variant="secondary" onClick={openTemplateDialog} disabled={pending}>
              <BookmarkPlus />
              Als Vorlage
            </Button>
          )}
          <Button type="button" onClick={primary} disabled={pending}>
            <PrimaryIcon />
            {pending ? "Bitte warten…" : primaryLabel}
          </Button>
        </div>
        {problem && (
          <p className="w-full text-right text-sm font-semibold text-danger" role="alert">
            {problem}
          </p>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <MessageEditor
            value={payload}
            onChange={setPayload}
            error={(key) => validation.error(key) ?? templateValidation.error(key)}
          />
        </Card>
        <div className="xl:sticky xl:top-24 xl:self-start">
          <p className="mb-2 text-xs font-bold tracking-wide text-faint uppercase">Vorschau</p>
          <DiscordPreview
            payload={cleanPayload(payload)}
            botName={bot.name}
            botAvatarUrl={bot.avatarUrl}
            channels={channels}
            roles={roles}
          />
        </div>
      </div>
    </div>
  );
}
