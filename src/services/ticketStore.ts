import type {
  DashboardCounts,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../types/ticket";

const STORAGE_KEY = "helpdesk_lite_tickets_v1";

const DEFAULT_TICKETS: Ticket[] = [
  {
    id: "TKT-1001",
    title: "Office Wi-Fi disconnects on 3rd floor",
    description:
      "Laptops near conference room B lose Wi-Fi connectivity every 15 minutes and require manual reconnection.",
    category: "Network",
    priority: "High",
    status: "Open",
    created_at: "2026-12-12 09:15",
  },
  {
    id: "TKT-1002",
    title: "Unable to install VS Code Python extension",
    description:
      "Extension marketplace returns a certificate timeout error when installing the Python extension on a new workstation.",
    category: "Software",
    priority: "Medium",
    status: "In Progress",
    created_at: "2026-12-13 11:40",
  },
  {
    id: "TKT-1003",
    title: "External monitor flickers via USB-C dock",
    description:
      "Secondary 24-inch display intermittently goes black for two seconds when connected through the desk docking station.",
    category: "Hardware",
    priority: "Medium",
    status: "Open",
    created_at: "2026-12-13 15:22",
  },
  {
    id: "TKT-1004",
    title: "Request access to shared finance folder",
    description:
      "New team member needs read-only access to the Q4 shared network drive folder.",
    category: "Other",
    priority: "Low",
    status: "Resolved",
    created_at: "2026-12-14 08:50",
  },
];

let useLocalMode = false;

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("application/json");
}

function formatCurrentTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

export function computeCounts(tickets: Ticket[]): DashboardCounts {
  return {
    total: tickets.length,
    open: tickets.filter((t) => t.status === "Open").length,
    in_progress: tickets.filter((t) => t.status === "In Progress").length,
    resolved: tickets.filter((t) => t.status === "Resolved").length,
  };
}

function generateTicketId(tickets: Ticket[]): string {
  let highestNumber = 1000;
  const existingIds = new Set<string>();

  for (const ticket of tickets) {
    existingIds.add(ticket.id);
    if (ticket.id.startsWith("TKT-")) {
      const numericPart = ticket.id.slice(4);
      if (/^\d+$/.test(numericPart)) {
        highestNumber = Math.max(highestNumber, Number.parseInt(numericPart, 10));
      }
    }
  }

  let nextNumber = highestNumber + 1;
  let newId = `TKT-${nextNumber}`;
  while (existingIds.has(newId)) {
    nextNumber += 1;
    newId = `TKT-${nextNumber}`;
  }
  return newId;
}

function readLocalTickets(): Ticket[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_TICKETS));
      return [...DEFAULT_TICKETS];
    }
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Ticket[]) : [];
  } catch {
    return [...DEFAULT_TICKETS];
  }
}

function writeLocalTickets(tickets: Ticket[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function loadAllTickets(): Promise<{
  tickets: Ticket[];
  counts: DashboardCounts;
}> {
  if (!useLocalMode) {
    try {
      const response = await fetch("/api/tickets");
      if (response.ok && isJsonResponse(response)) {
        const data = await response.json();
        const tickets = Array.isArray(data.tickets) ? (data.tickets as Ticket[]) : [];
        return {
          tickets,
          counts: data.counts ?? computeCounts(tickets),
        };
      }
    } catch {
      // Fall through to browser storage when backend API is unavailable (e.g., static Vercel deployment)
    }
    useLocalMode = true;
  }

  const localTickets = readLocalTickets();
  return {
    tickets: [...localTickets].reverse(),
    counts: computeCounts(localTickets),
  };
}

export async function createNewTicket(payload: {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}): Promise<{ ok: true; ticket: Ticket; counts: DashboardCounts } | { ok: false; error: string }> {
  if (!useLocalMode) {
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (isJsonResponse(response)) {
        const data = await response.json();
        if (!response.ok) {
          return { ok: false, error: data.error || "Failed to create ticket." };
        }
        return { ok: true, ticket: data.ticket, counts: data.counts };
      }
      useLocalMode = true;
    } catch {
      useLocalMode = true;
    }
  }

  const localTickets = readLocalTickets();
  const newTicket: Ticket = {
    id: generateTicketId(localTickets),
    title: payload.title,
    description: payload.description,
    category: payload.category,
    priority: payload.priority,
    status: "Open",
    created_at: formatCurrentTimestamp(),
  };
  localTickets.push(newTicket);
  writeLocalTickets(localTickets);
  return { ok: true, ticket: newTicket, counts: computeCounts(localTickets) };
}

export async function updateTicketStatusById(
  ticketId: string,
  status: TicketStatus
): Promise<{ ok: true; ticket: Ticket; counts: DashboardCounts } | { ok: false; error: string }> {
  if (!useLocalMode) {
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (isJsonResponse(response)) {
        const data = await response.json();
        if (!response.ok) {
          return { ok: false, error: data.error || "Failed to update ticket status." };
        }
        return { ok: true, ticket: data.ticket, counts: data.counts };
      }
      useLocalMode = true;
    } catch {
      useLocalMode = true;
    }
  }

  const localTickets = readLocalTickets();
  const target = localTickets.find((t) => t.id === ticketId);
  if (!target) {
    return { ok: false, error: `Ticket ${ticketId} was not found.` };
  }
  target.status = status;
  writeLocalTickets(localTickets);
  return { ok: true, ticket: { ...target }, counts: computeCounts(localTickets) };
}

export async function deleteTicketById(
  ticketId: string
): Promise<{ ok: true; counts: DashboardCounts } | { ok: false; error: string }> {
  if (!useLocalMode) {
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}`, {
        method: "DELETE",
      });
      if (isJsonResponse(response)) {
        const data = await response.json();
        if (!response.ok) {
          return { ok: false, error: data.error || "Failed to delete ticket." };
        }
        return { ok: true, counts: data.counts };
      }
      useLocalMode = true;
    } catch {
      useLocalMode = true;
    }
  }

  const localTickets = readLocalTickets();
  const updatedTickets = localTickets.filter((t) => t.id !== ticketId);
  if (updatedTickets.length === localTickets.length) {
    return { ok: false, error: `Ticket ${ticketId} was not found.` };
  }
  writeLocalTickets(updatedTickets);
  return { ok: true, counts: computeCounts(updatedTickets) };
}
