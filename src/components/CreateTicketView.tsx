import { useState, type FormEvent } from "react";
import {
  VALID_CATEGORIES,
  VALID_PRIORITIES,
  type TicketCategory,
  type TicketPriority,
} from "../types/ticket";

interface CreateTicketViewProps {
  onCreateTicket: (payload: {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
  }) => Promise<boolean>;
  onCancel: () => void;
}

export function CreateTicketView({ onCreateTicket, onCancel }: CreateTicketViewProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TicketCategory>("Hardware");
  const [priority, setPriority] = useState<TicketPriority>("Medium");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const nextErrors: { title?: string; description?: string } = {};

    if (!trimmedTitle) {
      nextErrors.title = "Please enter a ticket title.";
    } else if (trimmedTitle.length > 120) {
      nextErrors.title = "Ticket title must be 120 characters or fewer.";
    }

    if (!trimmedDescription) {
      nextErrors.description = "Please describe the IT issue.";
    } else if (trimmedDescription.length > 2000) {
      nextErrors.description = "Issue description must be 2000 characters or fewer.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const ok = await onCreateTicket({
        title: trimmedTitle,
        description: trimmedDescription,
        category,
        priority,
      });
      if (ok) {
        setTitle("");
        setDescription("");
        setCategory("Hardware");
        setPriority("Medium");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <h2 className="text-base font-bold text-slate-900">Submit a New IT Support Ticket</h2>
          <p className="mt-1 text-sm text-slate-500">
            Describe the issue below. A unique Ticket ID will be generated automatically.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" noValidate>
          <div>
            <label htmlFor="ticket-title" className="block text-sm font-medium text-slate-700">
              Ticket Title
            </label>
            <input
              id="ticket-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Laptop cannot connect to office Wi-Fi"
              className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                errors.title
                  ? "border-red-500 focus:border-red-500"
                  : "border-slate-300 focus:border-blue-600"
              }`}
              required
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="ticket-description" className="block text-sm font-medium text-slate-700">
              Issue Description
            </label>
            <textarea
              id="ticket-description"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder="Explain what happened, error messages seen, and when the issue started..."
              className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 ${
                errors.description
                  ? "border-red-500 focus:border-red-500"
                  : "border-slate-300 focus:border-blue-600"
              }`}
              required
            />
            {errors.description && (
              <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ticket-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {VALID_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ticket-priority" className="block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="ticket-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {VALID_PRIORITIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? "Submitting..." : "Submit Ticket"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
