import type { UserRef } from "@/lib/bot-api/types";
import { CopyId } from "./copy-id";

export function UserChip({ id, user }: { id: string; user: UserRef }) {
  return (
    <span className="inline-flex items-center align-bottom">
      <span className="inline-flex items-center gap-1 rounded bg-primary/15 px-1 font-medium text-primary-hover">
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt="" className="size-4 rounded-full" />
        ) : (
          <span className="size-4 rounded-full bg-surface-3" />
        )}
        {user.name}
      </span>
      <CopyId id={id} />
    </span>
  );
}
