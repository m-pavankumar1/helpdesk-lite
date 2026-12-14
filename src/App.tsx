import { useCallback, useEffect, useMemo, useState } from "react";
import { Menu, Plus, X } from "lucide-react";
import { CreateTicketView } from "./components/CreateTicketView";
import { DashboardView } from "./components/DashboardView";
import { Sidebar } from "./components/Sidebar";
import { TicketsView } from "./components/TicketsView";
import type {
  ActivePage,
  DashboardCounts,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "./types/ticket";

interface FlashMessage {
  type: "success" | "error";
  text: string;
}

const PAGE_HEADINGS: Record<ActivePage, string> = {
  dashboard: "Dashboard",
  create: "Create Ticket",
  tickets: "View Tickets",
};

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [counts, setCounts] = useState<DashboardCounts>({
    total: 0,
    open: 0,
    in_progress: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [flash, setFlash] = useState<FlashMessage | null>(null);

  const showFlash = useCallback((type: "success" | "error", text: string) => {
    setFlash({ type, text });
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const fetchTickets = useCallback(async () => {
    try {
      const response = await fetch("/api/tickets");
      if (!response.ok) {
        throw new Error("Could not load tickets.");
      }
      const data = await response.json();
      setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch {
      showFlash("error", "Unable to load tickets from tickets.json.");
    } finally {
      setLoading(false);
    }
  }, [showFlash]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const filteredTickets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return tickets;
    return tickets.filter(
      (ticket) =>
        ticket.title.toLowerCase().includes(query) ||
        ticket.id.toLowerCase().includes(query)
    );
  }, [tickets, searchQuery]);

  const handleCreateTicket = async (payload: {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
  }): Promise<boolean> => {
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        showFlash("error", data.error || "Failed to create ticket.");
        return false;
      }

      setTickets((prev) => [data.ticket, ...prev]);
      if (data.counts) {
        setCounts(data.counts);
      }
      setSearchQuery("");
      setActivePage("tickets");
      showFlash("success", `Ticket ${data.ticket.id} created successfully.`);
      return true;
    } catch {
      showFlash("error", "Network error while creating ticket.");
      return false;
    }
  };

  const handleUpdateStatus = async (ticketId: string, status: TicketStatus) => {
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        showFlash("error", data.error || "Failed to update ticket status.");
        return;
      }

      setTickets((prev) =>
        prev.map((ticket) => (ticket.id === ticketId ? data.ticket : ticket))
      );
      if (data.counts) {
        setCounts(data.counts);
      }
      showFlash("success", `Status for ${ticketId} updated to ${status}.`);
    } catch {
      showFlash("error", "Network error while updating ticket status.");
    }
  };

  const handleDeleteTicket = async (ticketId: string) => {
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        showFlash("error", data.error || "Failed to delete ticket.");
        return;
      }

      setTickets((prev) => prev.filter((ticket) => ticket.id !== ticketId));
      if (data.counts) {
        setCounts(data.counts);
      }
      showFlash("success", `Ticket ${ticketId} has been deleted.`);
    } catch {
      showFlash("error", "Network error while deleting ticket.");
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {PAGE_HEADINGS[activePage]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setActivePage("create")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Ticket</span>
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="w-full max-w-6xl flex-1 p-4 sm:p-7">
          {flash && (
            <div
              role="status"
              className={`mb-5 flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm font-medium ${
                flash.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              <span>{flash.text}</span>
              <button
                type="button"
                onClick={() => setFlash(null)}
                className="rounded p-0.5 opacity-70 hover:opacity-100"
                aria-label="Dismiss message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activePage === "dashboard" && (
            <DashboardView
              counts={counts}
              recentTickets={tickets.slice(0, 5)}
              loading={loading}
              onNavigate={setActivePage}
            />
          )}

          {activePage === "create" && (
            <CreateTicketView
              onCreateTicket={handleCreateTicket}
              onCancel={() => setActivePage("tickets")}
            />
          )}

          {activePage === "tickets" && (
            <TicketsView
              tickets={filteredTickets}
              totalCount={counts.total}
              loading={loading}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onUpdateStatus={handleUpdateStatus}
              onDeleteTicket={handleDeleteTicket}
              onCreateNew={() => setActivePage("create")}
            />
          )}
        </main>
      </div>
    </div>
  );
}
