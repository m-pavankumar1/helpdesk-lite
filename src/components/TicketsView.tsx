import { useEffect, useState } from "react";
import { Search, Trash2, X } from "lucide-react";
import {
  VALID_STATUSES,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from "../types/ticket";

interface TicketsViewProps {
  tickets: Ticket[];
  totalCount: number;
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onUpdateStatus: (ticketId: string, status: TicketStatus) => Promise<void>;
  onDeleteTicket: (ticketId: string) => Promise<void>;
  onCreateNew: () => void;
}

const PRIORITY_STYLES: Record<TicketPriority, string> = {
  High: "text-red-600",
  Medium: "text-amber-600",
  Low: "text-blue-600",
};

const STATUS_SELECT_STYLES: Record<TicketStatus, string> = {
  Open: "border-blue-200 bg-blue-50 text-blue-700",
  "In Progress": "border-amber-200 bg-amber-50 text-amber-700",
  Resolved: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export function TicketsView({
  tickets,
  totalCount,
  loading,
  searchQuery,
  onSearchChange,
  onUpdateStatus,
  onDeleteTicket,
  onCreateNew,
}: TicketsViewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Ticket | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!pendingDelete) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deleting) {
        setPendingDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDelete, deleting]);

  const handleStatusChange = async (ticketId: string, nextStatus: TicketStatus) => {
    setUpdatingId(ticketId);
    try {
      await onUpdateStatus(ticketId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await onDeleteTicket(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Support Tickets</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Showing{" "}
              <span className="font-mono font-semibold tabular-nums text-slate-700">
                {tickets.length}
              </span>{" "}
              of{" "}
              <span className="font-mono font-semibold tabular-nums text-slate-700">
                {totalCount}
              </span>{" "}
              tickets
            </p>
          </div>

          <div className="flex w-full items-center gap-2 md:max-w-sm">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search by Ticket ID or title..."
                aria-label="Search tickets by title or ticket ID"
                className="block w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            {searchQuery.trim() !== "" && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-200 px-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between py-4">
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-72 animate-pulse rounded bg-slate-100" />
                <div className="h-7 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <div className="px-6 py-14 text-center">
            {searchQuery.trim() !== "" ? (
              <>
                <p className="text-base font-semibold text-slate-900">No matching tickets found</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                  No tickets matched "{searchQuery.trim()}". Try searching another Ticket ID or
                  title.
                </p>
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="mt-5 rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50 whitespace-nowrap"
                >
                  Reset Search
                </button>
              </>
            ) : (
              <>
                <p className="text-base font-semibold text-slate-900">No tickets available</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                  There are currently no IT support tickets stored in tickets.json.
                </p>
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                >
                  Create First Ticket
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-6 py-3">Ticket ID</th>
                  <th className="px-4 py-3">Title &amp; Issue</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {tickets.map((ticket) => (
                  <tr key={ticket.id} className="transition-colors hover:bg-slate-50">
                    <td className="px-6 py-4 font-mono text-xs font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {ticket.id}
                    </td>
                    <td className="max-w-sm px-4 py-4">
                      <p className="font-semibold text-slate-900">{ticket.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {ticket.description}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-slate-600 whitespace-nowrap">
                      {ticket.category}
                    </td>
                    <td
                      className={`px-4 py-4 font-semibold whitespace-nowrap ${PRIORITY_STYLES[ticket.priority]}`}
                    >
                      {ticket.priority}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <select
                        value={ticket.status}
                        disabled={updatingId === ticket.id}
                        aria-label={`Update status for ${ticket.id}`}
                        onChange={(e) =>
                          handleStatusChange(ticket.id, e.target.value as TicketStatus)
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-60 ${STATUS_SELECT_STYLES[ticket.status]}`}
                      >
                        {VALID_STATUSES.map((status) => (
                          <option key={status} value={status} className="bg-white text-slate-900">
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {ticket.created_at}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setPendingDelete(ticket)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => !deleting && setPendingDelete(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h3 id="delete-modal-title" className="text-base font-bold text-slate-900">
                Delete Support Ticket
              </h3>
              <button
                type="button"
                onClick={() => !deleting && setPendingDelete(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <p className="text-sm text-slate-600">
                Are you sure you want to permanently delete this ticket?
              </p>
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3">
                <p className="font-mono text-xs font-semibold text-blue-600">{pendingDelete.id}</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">{pendingDelete.title}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setPendingDelete(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60 whitespace-nowrap"
              >
                {deleting ? "Deleting..." : "Delete Ticket"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
