import type { ActivePage, DashboardCounts, Ticket, TicketPriority, TicketStatus } from "../types/ticket";

interface DashboardViewProps {
  counts: DashboardCounts;
  recentTickets: Ticket[];
  loading: boolean;
  onNavigate: (page: ActivePage) => void;
}

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  High: "text-red-600",
  Medium: "text-amber-600",
  Low: "text-blue-600",
};

const STATUS_COLORS: Record<TicketStatus, string> = {
  Open: "text-blue-600",
  "In Progress": "text-amber-600",
  Resolved: "text-emerald-600",
};

export function DashboardView({ counts, recentTickets, loading, onNavigate }: DashboardViewProps) {
  const summaryCards = [
    {
      label: "Total Tickets",
      value: counts.total,
      subtext: "All recorded IT requests",
      valueColor: "text-slate-900",
    },
    {
      label: "Open Tickets",
      value: counts.open,
      subtext: "Waiting for support action",
      valueColor: "text-blue-600",
    },
    {
      label: "In Progress",
      value: counts.in_progress,
      subtext: "Currently being investigated",
      valueColor: "text-amber-600",
    },
    {
      label: "Resolved",
      value: counts.resolved,
      subtext: "Completed support issues",
      valueColor: "text-emerald-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Ticket summary">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <p className="text-sm font-medium text-slate-600">{card.label}</p>
            {loading ? (
              <div className="mt-2 h-9 w-16 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${card.valueColor}`}>
                {card.value}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500">{card.subtext}</p>
          </div>
        ))}
      </section>

      {/* Recent Tickets Overview */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent Tickets</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Latest support issues submitted by employees
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("tickets")}
            className="rounded-lg border border-blue-600 px-3.5 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            View All Tickets
          </button>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-200 px-6">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center justify-between py-4">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : recentTickets.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-900">No support tickets yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Submit your first IT support ticket to see summary metrics and recent activity here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("create")}
              className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
            >
              Create First Ticket
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {recentTickets.map((ticket) => (
                  <tr key={ticket.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {ticket.id}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {ticket.title}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {ticket.category}
                    </td>
                    <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${PRIORITY_COLORS[ticket.priority]}`}>
                      {ticket.priority}
                    </td>
                    <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${STATUS_COLORS[ticket.status]}`}>
                      {ticket.status}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {ticket.created_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
