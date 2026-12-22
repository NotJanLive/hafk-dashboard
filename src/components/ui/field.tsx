import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-[10px] border border-border-strong bg-surface-2 px-3 text-sm text-text placeholder:text-faint transition-colors hover:border-faint focus:border-primary focus:outline-none disabled:opacity-60";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-control className={cn(control, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea data-control className={cn(control, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Field({
  label,
  hint,
  action,
  count,
  max,
  children,
  className,
  custom = false,
  required = false,
  error,
}: {
  label: string;
  hint?: string;
  action?: ReactNode;
  count?: number;
  max?: number;
  children: ReactNode;
  className?: string;
  custom?: boolean;
  required?: boolean;
  error?: string | false | null;
}) {
  const Wrapper = custom ? "div" : "label";
  return (
    <Wrapper className={cn("block", className)} data-invalid={error ? "true" : undefined}>
      <span className="mb-1.5 flex min-h-6 items-center gap-3">
        <span className={cn("mr-auto text-[13px] font-semibold", error ? "text-danger" : "text-muted")}>
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
        </span>
        {action}
        {max !== undefined && (
          <span className={cn("text-xs tabular-nums", (count ?? 0) > max ? "font-semibold text-danger" : "text-faint")}>
            {count ?? 0}/{max}
          </span>
        )}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-semibold text-danger" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-faint">{hint}</span>
      )}
    </Wrapper>
  );
}
