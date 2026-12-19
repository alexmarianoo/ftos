import { EmptyState, Badge } from "@/components/ui";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { AgentRun } from "@/lib/types";

const STATUS_COLORS: Record<string, string> = {
  running: "#c9842a",
  completed: "#1f8a4c",
  failed: "#b42318",
};

const STATUS_LABELS: Record<string, string> = {
  running: "Em execução",
  completed: "Concluído",
  failed: "Falhou",
};

export function AgentRunsTable({ runs }: { runs: AgentRun[] }) {
  if (runs.length === 0) {
    return (
      <EmptyState
        title="Nenhuma execução de agente registrada"
        description="A tabela agent_runs ainda está vazia. Esta tela monitora buscas de terrenos e syncs Census/USTA/OSM."
        hint="Os agentes devem chamar POST /api/ingest/runs no início e no fim de cada execução, com Authorization: Bearer INGEST_API_KEY. O endpoint de listings também pode gravar um run junto com o lote."
      />
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-[var(--panel)] text-xs uppercase tracking-wide text-[var(--muted)]">
          <tr>
            <th className="px-3 py-3">Agente</th>
            <th className="px-3 py-3">Tipo</th>
            <th className="px-3 py-3">Região</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Encontrados</th>
            <th className="px-3 py-3">Upserts</th>
            <th className="px-3 py-3">Início</th>
            <th className="px-3 py-3">Fim</th>
            <th className="px-3 py-3">Resumo</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => (
            <tr key={run.id} className="border-t border-[var(--line)] align-top">
              <td className="px-3 py-3 font-medium">{run.agent_name}</td>
              <td className="px-3 py-3">{run.run_type}</td>
              <td className="px-3 py-3">{run.region ?? "—"}</td>
              <td className="px-3 py-3">
                <Badge color={STATUS_COLORS[run.status] ?? "#334155"}>
                  {STATUS_LABELS[run.status] ?? run.status}
                </Badge>
              </td>
              <td className="px-3 py-3">{formatNumber(run.items_found)}</td>
              <td className="px-3 py-3">{formatNumber(run.items_upserted)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.started_at)}</td>
              <td className="px-3 py-3 text-xs">{formatDateTime(run.finished_at)}</td>
              <td className="px-3 py-3 text-xs text-[var(--muted)]">
                {run.summary ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
