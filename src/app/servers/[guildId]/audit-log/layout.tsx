import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/audit-log">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="audit-log">
      {props.children}
    </ModuleGuard>
  );
}
