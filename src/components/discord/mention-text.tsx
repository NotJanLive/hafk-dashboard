import type { Channel, Role, UserRef } from "@/lib/bot-api/types";
import { roleColor } from "@/lib/discord/cdn";
import { parseMentions } from "@/lib/discord/mentions";
import { CopyId } from "./copy-id";
import { UserChip } from "./user-chip";

export function MentionText({
  text,
  channels,
  roles,
  users = {},
}: {
  text: string;
  channels: Channel[];
  roles: Role[];
  users?: Record<string, UserRef>;
}) {
  return (
    <>
      {parseMentions(text).map((token, index) => {
        switch (token.type) {
          case "text":
            return <span key={index}>{token.value}</span>;
          case "channel": {
            const channel = channels.find((candidate) => candidate.id === token.id);
            return (
              <span key={index} className="rounded bg-surface-3 px-1 font-medium text-text">
                #{channel?.name ?? "unbekannt"}
              </span>
            );
          }
          case "role": {
            const role = roles.find((candidate) => candidate.id === token.id);
            const color = roleColor(role?.color ?? 0);
            return (
              <span
                key={index}
                className="rounded px-1 font-medium"
                style={{ color: color ?? "var(--text)", background: color ? `${color}1f` : "var(--surface-3)" }}
              >
                @{role?.name ?? "gelöschte Rolle"}
              </span>
            );
          }
          case "user": {
            const user = users[token.id];
            if (user?.name) return <UserChip key={index} id={token.id} user={user} />;
            return (
              <span key={index} className="inline-flex items-center align-bottom">
                <span className="rounded bg-surface-3 px-1 font-mono text-[0.9em]">@{token.id}</span>
                <CopyId id={token.id} />
              </span>
            );
          }
        }
      })}
    </>
  );
}
