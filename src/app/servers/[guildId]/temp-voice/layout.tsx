import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/temp-voice">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="temp-voice">
      {props.children}
    </ModuleGuard>
  );
}
