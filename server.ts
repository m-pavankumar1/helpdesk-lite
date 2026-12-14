import express from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;
const TICKETS_FILE = path.resolve(process.cwd(), "HelpDesk-Lite", "tickets.json");

const VALID_CATEGORIES = ["Hardware", "Software", "Network", "Other"] as const;
const VALID_PRIORITIES = ["Low", "Medium", "High"] as const;
const VALID_STATUSES = ["Open", "In Progress", "Resolved"] as const;

type TicketCategory = (typeof VALID_CATEGORIES)[number];
type TicketPriority = (typeof VALID_PRIORITIES)[number];
type TicketStatus = (typeof VALID_STATUSES)[number];

interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
}

function formatCurrentTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

function loadTickets(): Ticket[] {
  try {
    if (!fs.existsSync(TICKETS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(TICKETS_FILE, "utf-8").trim();
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as Ticket[];
  } catch {
    return [];
  }
}

function saveTickets(tickets: Ticket[]): void {
  const dir = path.dirname(TICKETS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(TICKETS_FILE, JSON.stringify(tickets, null, 2) + "\n", "utf-8");
}

function generateTicketId(tickets: Ticket[]): string {
  let highestNumber = 1000;
  const existingIds = new Set<string>();

  for (const ticket of tickets) {
    const id = String(ticket.id ?? "");
    existingIds.add(id);
    if (id.startsWith("TKT-")) {
      const numericPart = id.slice(4);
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

function getDashboardCounts(tickets: Ticket[]) {
  return {
    total: tickets.length,
    open: tickets.filter((t) => t.status === "Open").length,
    in_progress: tickets.filter((t) => t.status === "In Progress").length,
    resolved: tickets.filter((t) => t.status === "Resolved").length,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "50kb" }));

  // GET /api/tickets - list all tickets with optional title/ID search and dashboard counts
  app.get("/api/tickets", (req, res) => {
    const tickets = loadTickets();
    const counts = getDashboardCounts(tickets);
    const searchQuery =
      typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";

    const filtered = searchQuery
      ? tickets.filter(
          (t) =>
            String(t.title ?? "").toLowerCase().includes(searchQuery) ||
            String(t.id ?? "").toLowerCase().includes(searchQuery)
        )
      : tickets;

    res.json({
      tickets: [...filtered].reverse(),
      counts,
      total: tickets.length,
    });
  });

  // POST /api/tickets - validate input, generate unique ID, persist to tickets.json
  app.post("/api/tickets", (req, res) => {
    const body = req.body ?? {};
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const priority = typeof body.priority === "string" ? body.priority.trim() : "";

    if (!title) {
      res.status(400).json({ error: "Ticket title is required." });
      return;
    }
    if (title.length > 120) {
      res.status(400).json({ error: "Ticket title must be 120 characters or fewer." });
      return;
    }
    if (!description) {
      res.status(400).json({ error: "Issue description is required." });
      return;
    }
    if (description.length > 2000) {
      res.status(400).json({ error: "Issue description must be 2000 characters or fewer." });
      return;
    }
    if (!VALID_CATEGORIES.includes(category as TicketCategory)) {
      res.status(400).json({ error: "Please select a valid category." });
      return;
    }
    if (!VALID_PRIORITIES.includes(priority as TicketPriority)) {
      res.status(400).json({ error: "Please select a valid priority level." });
      return;
    }

    const tickets = loadTickets();
    const newTicket: Ticket = {
      id: generateTicketId(tickets),
      title,
      description,
      category: category as TicketCategory,
      priority: priority as TicketPriority,
      status: "Open",
      created_at: formatCurrentTimestamp(),
    };

    tickets.push(newTicket);
    saveTickets(tickets);

    res.status(201).json({
      ticket: newTicket,
      counts: getDashboardCounts(tickets),
    });
  });

  // PATCH /api/tickets/:id/status - update status of an existing ticket
  app.patch("/api/tickets/:id/status", (req, res) => {
    const ticketId = String(req.params.id ?? "").trim();
    const status = typeof req.body?.status === "string" ? req.body.status.trim() : "";

    if (!VALID_STATUSES.includes(status as TicketStatus)) {
      res.status(400).json({ error: "Invalid ticket status selected." });
      return;
    }

    const tickets = loadTickets();
    const target = tickets.find((t) => t.id === ticketId);

    if (!target) {
      res.status(404).json({ error: `Ticket ${ticketId} was not found.` });
      return;
    }

    target.status = status as TicketStatus;
    saveTickets(tickets);

    res.json({
      ticket: target,
      counts: getDashboardCounts(tickets),
    });
  });

  // DELETE /api/tickets/:id - delete an existing ticket
  app.delete("/api/tickets/:id", (req, res) => {
    const ticketId = String(req.params.id ?? "").trim();
    const tickets = loadTickets();
    const updatedTickets = tickets.filter((t) => t.id !== ticketId);

    if (updatedTickets.length === tickets.length) {
      res.status(404).json({ error: `Ticket ${ticketId} was not found.` });
      return;
    }

    saveTickets(updatedTickets);
    res.json({
      deletedId: ticketId,
      counts: getDashboardCounts(updatedTickets),
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HelpDesk Lite server running at http://localhost:${PORT}`);
  });
}

startServer();
