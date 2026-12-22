import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/welcome">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="welcome">
      {props.children}
    </ModuleGuard>
  );
}
