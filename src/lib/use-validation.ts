"use client";

import { useState } from "react";
import { toast } from "sonner";

export type FieldErrors = Record<string, string | undefined>;

export function useValidation(errors: FieldErrors) {
  const [shown, setShown] = useState(false);

  const error = (key: string) => (shown ? errors[key] : undefined);

  const prefix = (start: string) =>
    shown && Object.entries(errors).some(([key, value]) => value && key.startsWith(start));

  const summary = () => {
    const messages = Object.values(errors).filter((message) => message !== undefined);
    if (!shown || messages.length === 0) return undefined;
    return messages.length === 1 ? messages[0] : `Bitte prüfe die ${messages.length} rot markierten Felder.`;
  };

  const check = (inline = false) => {
    const messages = Object.values(errors).filter(Boolean);
    if (messages.length === 0) return true;
    setShown(true);
    if (inline) return false;
    toast.error(messages.length === 1 ? messages[0]! : `Bitte prüfe die ${messages.length} rot markierten Felder.`);
    requestAnimationFrame(() => {
      const first = document.querySelector<HTMLElement>('[data-invalid="true"]');
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
    });
    return false;
  };

  return { error, prefix, check, shown, summary: summary() };
}

export function prefixed(prefix: string, errors: FieldErrors): FieldErrors {
  return Object.fromEntries(Object.entries(errors).map(([key, value]) => [`${prefix}.${key}`, value]));
}
