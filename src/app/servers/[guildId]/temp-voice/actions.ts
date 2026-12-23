"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BotApiError, botApi } from "@/lib/bot-api/client";
import type { TempVoiceHubInput } from "@/lib/bot-api/types";
import { requireGuild } from "@/lib/dal";
import type { ActionResult } from "../embeds/actions";

const snowflake = z.string().regex(/^\d{17,20}$/);
const numericId = z.string().regex(/^\d{1,19}$/);

const hubInput = z.object({
  channelId: snowflake,
  categoryId: snowflake.nullable(),
  namePattern: z.string().trim().min(1).max(100),
  userLimit: z.number().int().min(0).max(99),
  privacy: z.enum(["PUBLIC", "LOCKED", "HIDDEN"]),
  bitrate: z.number().int().min(8).max(384).nullable(),
  remember: z.boolean(),
  panel: z.boolean(),
});

async function run(guildId: string, action: (userId: string) => Promise<unknown>): Promise<ActionResult> {
  if (!snowflake.safeParse(guildId).success) return { ok: false, message: "Ungültiger Server." };
  const { user } = await requireGuild(guildId);
  try {
    await action(user.id);
    revalidatePath(`/servers/${guildId}/temp-voice`, "layout");
    return { ok: true };
  } catch (error) {
    if (error instanceof BotApiError) return { ok: false, message: error.message, errors: error.details };
    throw error;
  }
}

export async function saveHub(guildId: string, hubId: string | null, input: TempVoiceHubInput): Promise<ActionResult> {
  const parsed = hubInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Die Eingaben sind ungültig." };
  if (hubId !== null && !numericId.safeParse(hubId).success) return { ok: false, message: "Ungültiger Join-Kanal." };
  return run(guildId, (userId) =>
    hubId
      ? botApi.tempVoice.updateHub(guildId, userId, hubId, parsed.data)
      : botApi.tempVoice.createHub(guildId, userId, parsed.data),
  );
}

export async function deleteHub(guildId: string, hubId: string, deleteChannel: boolean): Promise<ActionResult> {
  if (!numericId.safeParse(hubId).success) return { ok: false, message: "Ungültiger Join-Kanal." };
  return run(guildId, (userId) => botApi.tempVoice.deleteHub(guildId, userId, hubId, deleteChannel));
}

export async function deleteTempChannel(guildId: string, channelId: string): Promise<ActionResult> {
  if (!snowflake.safeParse(channelId).success) return { ok: false, message: "Ungültiger Kanal." };
  return run(guildId, (userId) => botApi.tempVoice.deleteChannel(guildId, userId, channelId));
}
