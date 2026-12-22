import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/polls">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="polls">
      {props.children}
    </ModuleGuard>
  );
}
