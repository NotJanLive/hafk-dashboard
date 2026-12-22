import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/reaction-roles">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="reaction-roles">
      {props.children}
    </ModuleGuard>
  );
}
