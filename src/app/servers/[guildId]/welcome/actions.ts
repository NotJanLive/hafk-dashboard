"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { BotApiError, botApi } from "@/lib/bot-api/client";
import type { MessagePayload, WelcomeSettings } from "@/lib/bot-api/types";
import { requireGuild } from "@/lib/dal";
import type { ActionResult } from "../embeds/actions";

const snowflake = z.string().regex(/^\d{17,20}$/);
const payload = z
  .object({
    content: z.string().optional(),
    embeds: z.array(z.record(z.string(), z.unknown())).max(10).optional(),
  })
  .nullable();

const schema = z.object({
  enabled: z.boolean(),
  channelId: snowflake.nullable(),
  payload,
  dmEnabled: z.boolean(),
  dmPayload: payload,
  leaveEnabled: z.boolean(),
  leaveChannelId: snowflake.nullable(),
  leavePayload: payload,
  ignoreBots: z.boolean(),
  roleIds: z.array(snowflake).max(10),
});

function parse(input: WelcomeSettings) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    payload: parsed.data.payload as MessagePayload | null,
    dmPayload: parsed.data.dmPayload as MessagePayload | null,
    leavePayload: parsed.data.leavePayload as MessagePayload | null,
  };
}

async function run(guildId: string, action: (userId: string) => Promise<void>): Promise<ActionResult> {
  if (!snowflake.safeParse(guildId).success) return { ok: false, message: "Ungültiger Server." };
  const { user } = await requireGuild(guildId);
  try {
    await action(user.id);
    revalidatePath(`/servers/${guildId}/welcome`);
    return { ok: true };
  } catch (error) {
    if (error instanceof BotApiError) return { ok: false, message: error.message, errors: error.details };
    throw error;
  }
}

export async function saveWelcome(guildId: string, input: WelcomeSettings): Promise<ActionResult> {
  const data = parse(input);
  if (!data) return { ok: false, message: "Die Eingaben sind ungültig." };
  return run(guildId, async (userId) => {
    await botApi.welcome.update(guildId, userId, data);
  });
}

export async function testWelcome(
  guildId: string,
  kind: "join" | "leave" | "dm",
  input: WelcomeSettings,
): Promise<ActionResult> {
  const data = parse(input);
  if (!data) return { ok: false, message: "Die Eingaben sind ungültig." };
  return run(guildId, (userId) => botApi.welcome.test(guildId, userId, kind, data));
}
