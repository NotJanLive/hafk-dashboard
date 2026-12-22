import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { botApi } from "@/lib/bot-api/client";
import type { StatsPeriod } from "@/lib/bot-api/types";
import { requireConfiguredGuild } from "@/lib/dal";
import { SetupBanner } from "./setup-banner";
import { TicketStatsView } from "./stats";
import { TicketTable } from "./ticket-table";

export const metadata: Metadata = { title: "Tickets" };

export default async function TicketsPage(props: PageProps<"/servers/[guildId]/tickets">) {
  const { guildId } = await props.params;
  const searchParams = await props.searchParams;
  const { user, guild } = await requireConfiguredGuild(guildId);
  const value = (key: string) => {
    const raw = searchParams[key];
    return typeof raw === "string" ? raw : undefined;
  };
  const status = value("status") === "CLOSED" ? "CLOSED" : value("status") === "ALL" ? "ALL" : "OPEN";
  const page = Math.max(0, Number(value("page") ?? 0) || 0);
  const search = value("search") ?? "";
  const categoryId = value("category") ?? "";
  const rawPeriod = value("period");
  const period: StatsPeriod =
    rawPeriod === "7" || rawPeriod === "30" || rawPeriod === "90" || rawPeriod === "365" ? rawPeriod : "all";
  const [stats, list, categories] = await Promise.all([
    botApi.tickets.stats(guild.id, user.id, period),
    botApi.tickets.list(guild.id, user.id, {
      status: status === "ALL" ? undefined : status,
      search: search || undefined,
      categoryId: categoryId || undefined,
      page,
    }),
    botApi.tickets.categories(guild.id, user.id),
  ]);

  const periodParams = new URLSearchParams();
  for (const key of ["status", "search", "category", "page"]) {
    const entry = value(key);
    if (entry) periodParams.set(key, entry);
  }
  const periodBase = `/servers/${guild.id}/tickets?${periodParams.toString()}`;

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Support-Tickets mit eigenen Kategorien, Formularen und Transkripten, die auch nach dem Schließen abrufbar bleiben."
      />
      <div className="space-y-10">
        <SetupBanner guildId={guild.id} hasCategories={categories.length > 0} />
        <TicketStatsView stats={stats} periodBase={periodBase} />
        <TicketTable
          guildId={guild.id}
          page={list}
          status={status}
          search={search}
          categoryId={categoryId}
          categories={categories.map((category) => ({ id: category.id, name: category.name }))}
        />
      </div>
    </>
  );
}
