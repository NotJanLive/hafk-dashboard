"use client";

import {
  Bold,
  Code,
  EyeOff,
  Heading,
  Italic,
  Link2,
  List,
  type LucideIcon,
  Quote,
  SquareCode,
  Strikethrough,
  Underline,
} from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Action =
  { kind: "wrap"; marker: string } | { kind: "line"; prefix: string } | { kind: "block" } | { kind: "link" };

type Tool = { label: string; shortcut?: string; icon: LucideIcon; action: Action };

const TOOLS: Tool[][] = [
  [
    { label: "Fett", shortcut: "Strg+B", icon: Bold, action: { kind: "wrap", marker: "**" } },
    { label: "Kursiv", shortcut: "Strg+I", icon: Italic, action: { kind: "wrap", marker: "*" } },
    { label: "Unterstrichen", shortcut: "Strg+U", icon: Underline, action: { kind: "wrap", marker: "__" } },
    { label: "Durchgestrichen", icon: Strikethrough, action: { kind: "wrap", marker: "~~" } },
  ],
  [
    { label: "Überschrift", icon: Heading, action: { kind: "line", prefix: "## " } },
    { label: "Zitat", icon: Quote, action: { kind: "line", prefix: "> " } },
    { label: "Liste", icon: List, action: { kind: "line", prefix: "- " } },
  ],
  [
    { label: "Code", icon: Code, action: { kind: "wrap", marker: "`" } },
    { label: "Codeblock", icon: SquareCode, action: { kind: "block" } },
    { label: "Spoiler", icon: EyeOff, action: { kind: "wrap", marker: "||" } },
    { label: "Link", shortcut: "Strg+K", icon: Link2, action: { kind: "link" } },
  ],
];

type Result = { text: string; start: number; end: number };

function applyAction(text: string, start: number, end: number, action: Action): Result {
  const selected = text.slice(start, end);
  switch (action.kind) {
    case "wrap": {
      const { marker } = action;
      const before = text.slice(start - marker.length, start);
      const after = text.slice(end, end + marker.length);
      if (before === marker && after === marker) {
        return {
          text: text.slice(0, start - marker.length) + selected + text.slice(end + marker.length),
          start: start - marker.length,
          end: end - marker.length,
        };
      }
      if (selected.length > marker.length * 2 && selected.startsWith(marker) && selected.endsWith(marker)) {
        const inner = selected.slice(marker.length, -marker.length);
        return { text: text.slice(0, start) + inner + text.slice(end), start, end: start + inner.length };
      }
      return {
        text: text.slice(0, start) + marker + selected + marker + text.slice(end),
        start: start + marker.length,
        end: end + marker.length,
      };
    }
    case "line": {
      const lineStart = text.lastIndexOf("\n", start - 1) + 1;
      const nextBreak = text.indexOf("\n", end);
      const lineEnd = nextBreak === -1 ? text.length : nextBreak;
      const lines = text.slice(lineStart, lineEnd).split("\n");
      const remove = lines.every((line) => line.startsWith(action.prefix));
      const changed = lines
        .map((line) => (remove ? line.slice(action.prefix.length) : action.prefix + line))
        .join("\n");
      return {
        text: text.slice(0, lineStart) + changed + text.slice(lineEnd),
        start: lineStart,
        end: lineStart + changed.length,
      };
    }
    case "block": {
      const needsBreak = start > 0 && text[start - 1] !== "\n" ? "\n" : "";
      const opening = `${needsBreak}\`\`\`\n`;
      const inserted = `${opening}${selected}\n\`\`\``;
      return {
        text: text.slice(0, start) + inserted + text.slice(end),
        start: start + opening.length,
        end: start + opening.length + selected.length,
      };
    }
    case "link": {
      const label = selected || "Linktext";
      const inserted = `[${label}](https://)`;
      const urlStart = start + label.length + 3;
      return { text: text.slice(0, start) + inserted + text.slice(end), start: urlStart, end: urlStart + 8 };
    }
  }
}

const SHORTCUTS: Record<string, Action> = {
  b: { kind: "wrap", marker: "**" },
  i: { kind: "wrap", marker: "*" },
  u: { kind: "wrap", marker: "__" },
  k: { kind: "link" },
};

export function MarkdownTextarea({
  value,
  onChange,
  className,
  placeholder,
  maxLength,
  invalid = false,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [hasSelection, setHasSelection] = useState(false);

  const run = (action: Action) => {
    const area = ref.current;
    if (!area) return;
    const result = applyAction(value, area.selectionStart, area.selectionEnd, action);
    if (maxLength !== undefined && result.text.length > maxLength) return;
    onChange(result.text);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(result.start, result.end);
      setHasSelection(result.end > result.start);
    });
  };

  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const action = SHORTCUTS[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    run(action);
  };

  const track = () => {
    const area = ref.current;
    setHasSelection(Boolean(area && area.selectionEnd > area.selectionStart));
  };

  return (
    <div
      data-control
      data-invalid={invalid ? "true" : undefined}
      className="overflow-hidden rounded-[10px] border border-border-strong bg-surface-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30"
    >
      <div
        role="toolbar"
        aria-label="Formatierung"
        className={cn(
          "flex flex-wrap items-center gap-0.5 border-b border-border px-1.5 py-1 transition-colors",
          hasSelection && "bg-primary/10",
        )}
      >
        {TOOLS.map((group, groupIndex) => (
          <div key={groupIndex} className="flex items-center gap-0.5">
            {groupIndex > 0 && <span className="mx-1 h-4 w-px bg-border-strong" />}
            {group.map((tool) => (
              <button
                key={tool.label}
                type="button"
                title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                aria-label={tool.label}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run(tool.action)}
                className="flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-3 hover:text-text"
              >
                <tool.icon className="size-4" />
              </button>
            ))}
          </div>
        ))}
      </div>
      <textarea
        ref={ref}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={keyDown}
        onSelect={track}
        onBlur={() => setHasSelection(false)}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-label={ariaLabel}
        className={cn(
          "block min-h-24 w-full resize-y bg-transparent px-3 py-2.5 text-sm leading-relaxed outline-none placeholder:text-faint",
          className,
        )}
      />
    </div>
  );
}
