export const VALID_CATEGORIES = ["Hardware", "Software", "Network", "Other"] as const;
export const VALID_PRIORITIES = ["Low", "Medium", "High"] as const;
export const VALID_STATUSES = ["Open", "In Progress", "Resolved"] as const;

export type TicketCategory = (typeof VALID_CATEGORIES)[number];
export type TicketPriority = (typeof VALID_PRIORITIES)[number];
export type TicketStatus = (typeof VALID_STATUSES)[number];

export interface Ticket {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  created_at: string;
}

export interface DashboardCounts {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
}

export type ActivePage = "dashboard" | "create" | "tickets";
