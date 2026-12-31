"use client";

import { useMemo, useState, useTransition } from "react";
import { SortableTh } from "@/components/sortable-th";
import { Badge, Button, Field, Select, Table, Td, Textarea, Th, THead } from "@/components/ui";
import { sortRows, type SortValue } from "@/lib/table-sort";
import { useTableSort } from "@/lib/use-table-sort";
import { resolveReviewTask } from "@/lib/ci/actions";
import type { CiSnapshot } from "@/lib/ci/types";

export function CiDataReviewTab({ snapshot }: { snapshot: CiSnapshot }) {
  const [status, setStatus] = useState("open");
  const [severity, setSeverity] = useState("");
  const [taskType, setTaskType] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { sortKey, direction, toggleSort } = useTableSort<
    "task" | "type" | "severity" | "status"
  >();

  const types = [...new Set(snapshot.reviewTasks.map((task) => task.task_type))];
  const rows = useMemo(() => {
    const filtered = snapshot.reviewTasks.filter((task) => {
      if (status && task.status !== status) return false;
      if (severity && task.severity !== severity) return false;
      if (taskType && task.task_type !== taskType) return false;
      return true;
    });
    if (!sortKey) return filtered;
    return sortRows(filtered, (task) => {
      const values: Record<string, SortValue> = {
        task: task.title,
        type: task.task_type,
        severity: task.severity,
        status: task.status,
      };
      return values[sortKey] ?? null;
    }, direction);
  }, [direction, severity, snapshot.reviewTasks, sortKey, status, taskType]);

  function act(id: string, next: "approved" | "rejected" | "resolved") {
    startTransition(async () => {
      const result = await resolveReviewTask({
        id,
        status: next,
        resolutionNotes: notes[id] ?? "",
      });
      setMessage(result.error ?? `Task marked ${next}.`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Status">
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All</option>
            {["open", "approved", "rejected", "resolved"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
        </Field>
        <Field label="Severity">
          <Select value={severity} onChange={(event) => setSeverity(event.target.value)}>
            <option value="">All</option>
            {["low", "medium", "high", "critical"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
        </Field>
        <Field label="Type">
          <Select value={taskType} onChange={(event) => setTaskType(event.target.value)}>
            <option value="">All</option>
            {types.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
        </Field>
      </div>
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Table>
        <THead>
          <tr className="border-b border-border">
            <SortableTh label="Task" column="task" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            <SortableTh label="Type" column="type" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            <SortableTh label="Severity" column="severity" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            <SortableTh label="Status" column="status" sortKey={sortKey} direction={direction} onSort={toggleSort} />
            <Th>Resolution</Th>
          </tr>
        </THead>
        <tbody>
          {rows.map((task) => (
            <tr key={task.id} className="border-b border-border last:border-b-0">
              <Td>
                <p className="font-medium">{task.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{task.description ?? "—"}</p>
              </Td>
              <Td>{task.task_type}</Td>
              <Td>
                <Badge tone={task.severity === "high" || task.severity === "critical" ? "error" : "warning"}>
                  {task.severity}
                </Badge>
              </Td>
              <Td>{task.status}</Td>
              <Td>
                <Textarea
                  rows={2}
                  value={notes[task.id] ?? task.resolution_notes ?? ""}
                  onChange={(event) =>
                    setNotes((current) => ({ ...current, [task.id]: event.target.value }))
                  }
                />
                {task.status === "open" ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button type="button" disabled={pending} onClick={() => act(task.id, "approved")}>Approve</Button>
                    <Button type="button" variant="secondary" disabled={pending} onClick={() => act(task.id, "rejected")}>Reject</Button>
                    <Button type="button" variant="outline" disabled={pending} onClick={() => act(task.id, "resolved")}>Resolve</Button>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Resolved at {task.resolved_at ?? "—"}
                  </p>
                )}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
