import { AgentRunsTable } from "@/components/agent-runs-table";
import { PageHeader } from "@/components/ui";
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
    </div>
  );
}
