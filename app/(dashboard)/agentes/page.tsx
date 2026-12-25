import { AgentRunsTable } from "@/components/agent-runs-table";
import { PageHeader } from "@/components/ui";
import { CI_AGENT_ROLES } from "@/lib/ci/agents";
import { getAgentRuns } from "@/lib/queries";

export default async function AgentsPage() {
  const runs = await getAgentRuns();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agents"
        description="Monitor automated runs for land search and Census, USTA, and OSM syncs."
      />
      <AgentRunsTable runs={runs} />
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Competitive Intelligence Agents</h2>
        <p className="text-sm text-muted-foreground">
          These roles return structured evidence and hand uncertain findings to the Data Review queue. API keys stay on the server and are never exposed in this screen.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          {CI_AGENT_ROLES.map((role) => (
            <article
              key={role.id}
              className="rounded-[var(--radius-card)] border border-border bg-card p-4"
            >
              <h3 className="text-sm font-semibold">{role.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{role.purpose}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
