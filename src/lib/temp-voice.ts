import type { TempVoicePrivacy } from "@/lib/bot-api/types";

export const MAX_NAME = 100;
export const MAX_USER_LIMIT = 99;
export const DEFAULT_PATTERN = "🔊 {user.name}";

export const PRIVACY_LABELS: Record<TempVoicePrivacy, string> = {
  PUBLIC: "Öffentlich",
  LOCKED: "Gesperrt",
  HIDDEN: "Versteckt",
};

export const NAME_PLACEHOLDERS = [
  ["{user.name}", "Anzeigename"],
  ["{user.tag}", "Benutzername"],
  ["{number}", "Laufende Nummer"],
] as const;

export function previewName(pattern: string, displayName: string, username: string, number = 1) {
  const name = pattern
    .replaceAll("{number}", String(number))
    .replaceAll("{user.tag}", username)
    .replaceAll("{user.name}", displayName)
    .replace(/\s+/g, " ")
    .trim();
  return name.slice(0, MAX_NAME) || "Sprachkanal";
}

export function parseLimit(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 2);
  return digits === "" ? 0 : Number(digits);
}

export function bitrateOptions(maxBitrate: number, current: number | null) {
  const steps = [64, 96, 128, 256, 384].filter((step) => step <= maxBitrate);
  if (current !== null && !steps.includes(current)) steps.push(current);
  return steps.sort((a, b) => a - b);
}
