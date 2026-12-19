import { AgentRunsTable } from "@/components/agent-runs-table";
import { PageHeader } from "@/components/ui";
import { getAgentRuns } from "@/lib/queries";

export default async function AgentsPage() {
  const runs = await getAgentRuns();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agentes"
        description="Monitoramento das execuções automatizadas: busca de terrenos e sincronizações Census, USTA e OSM."
      />
      <AgentRunsTable runs={runs} />
    </div>
  );
}
