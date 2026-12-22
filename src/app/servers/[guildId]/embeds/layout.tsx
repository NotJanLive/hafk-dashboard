import { ModuleGuard } from "@/components/shell/module-guard";

export default async function ModuleLayout(props: LayoutProps<"/servers/[guildId]/embeds">) {
  const { guildId } = await props.params;
  return (
    <ModuleGuard guildId={guildId} module="embeds">
      {props.children}
    </ModuleGuard>
  );
}
