import json
import os
import secrets
from datetime import datetime
from flask import Flask, flash, redirect, render_template, request, url_for

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(24)

# Path to the JSON file used to store ticket records
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TICKETS_FILE = os.path.join(BASE_DIR, "tickets.json")

# Allowed field values for input validation
VALID_CATEGORIES = ["Hardware", "Software", "Network", "Other"]
VALID_PRIORITIES = ["Low", "Medium", "High"]
VALID_STATUSES = ["Open", "In Progress", "Resolved"]


def load_tickets():
    """Read tickets safely from tickets.json. Returns an empty list if missing or invalid."""
    if not os.path.exists(TICKETS_FILE):
        return []

    try:
        with open(TICKETS_FILE, "r", encoding="utf-8") as file:
            content = file.read().strip()
            if not content:
                return []
            data = json.loads(content)
            return data if isinstance(data, list) else []
    except (json.JSONDecodeError, OSError):
        return []


def save_tickets(tickets):
    """Write the list of ticket dictionaries safely to tickets.json."""
    with open(TICKETS_FILE, "w", encoding="utf-8") as file:
        json.dump(tickets, file, indent=2)


def generate_ticket_id(tickets):
    """Generate the next unique ticket ID (e.g., TKT-1001, TKT-1002)."""
    highest_number = 1000
    existing_ids = set()

    for ticket in tickets:
        ticket_id = str(ticket.get("id", ""))
        existing_ids.add(ticket_id)
        if ticket_id.startswith("TKT-"):
            number_part = ticket_id[4:]
            if number_part.isdigit():
                highest_number = max(highest_number, int(number_part))

    next_number = highest_number + 1
    new_id = f"TKT-{next_number}"
    while new_id in existing_ids:
        next_number += 1
        new_id = f"TKT-{next_number}"

    return new_id


def get_dashboard_counts(tickets):
    """Calculate summary counts for the dashboard cards."""
    return {
        "total": len(tickets),
        "open": sum(1 for t in tickets if t.get("status") == "Open"),
        "in_progress": sum(1 for t in tickets if t.get("status") == "In Progress"),
        "resolved": sum(1 for t in tickets if t.get("status") == "Resolved"),
    }


@app.route("/")
def dashboard():
    """Display the dashboard with ticket counts and recent tickets."""
    tickets = load_tickets()
    counts = get_dashboard_counts(tickets)
    recent_tickets = list(reversed(tickets))[:5]
    return render_template(
        "index.html",
        counts=counts,
        recent_tickets=recent_tickets,
        active_page="dashboard",
    )


@app.route("/create", methods=["GET", "POST"])
def create_ticket():
    """Display the ticket creation form and save new tickets to tickets.json."""
    form_data = {
        "title": "",
        "description": "",
        "category": "Hardware",
        "priority": "Medium",
    }

    if request.method == "POST":
        title = request.form.get("title", "").strip()
        description = request.form.get("description", "").strip()
        category = request.form.get("category", "").strip()
        priority = request.form.get("priority", "").strip()

        form_data = {
            "title": title,
            "description": description,
            "category": category,
            "priority": priority,
        }

        errors = []
        if not title:
            errors.append("Ticket title is required.")
        elif len(title) > 120:
            errors.append("Ticket title must be 120 characters or fewer.")

        if not description:
            errors.append("Issue description is required.")
        elif len(description) > 2000:
            errors.append("Issue description must be 2000 characters or fewer.")

        if category not in VALID_CATEGORIES:
            errors.append("Please select a valid category.")

        if priority not in VALID_PRIORITIES:
            errors.append("Please select a valid priority level.")

        if errors:
            for error in errors:
                flash(error, "danger")
            return render_template(
                "create_ticket.html",
                categories=VALID_CATEGORIES,
                priorities=VALID_PRIORITIES,
                form_data=form_data,
                active_page="create",
            )

        tickets = load_tickets()
        new_ticket = {
            "id": generate_ticket_id(tickets),
            "title": title,
            "description": description,
            "category": category,
            "priority": priority,
            "status": "Open",
            "created_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        }

        tickets.append(new_ticket)
        save_tickets(tickets)

        flash(f"Ticket {new_ticket['id']} created successfully.", "success")
        return redirect(url_for("view_tickets"))

    return render_template(
        "create_ticket.html",
        categories=VALID_CATEGORIES,
        priorities=VALID_PRIORITIES,
        form_data=form_data,
        active_page="create",
    )


@app.route("/tickets")
def view_tickets():
    """Display all tickets in a table with optional search by title or ticket ID."""
    tickets = load_tickets()
    search_query = request.args.get("search", "").strip()

    if search_query:
        query_lower = search_query.lower()
        filtered_tickets = [
            ticket
            for ticket in tickets
            if query_lower in str(ticket.get("title", "")).lower()
            or query_lower in str(ticket.get("id", "")).lower()
        ]
    else:
        filtered_tickets = tickets

    # Show newest tickets first
    filtered_tickets = list(reversed(filtered_tickets))

    return render_template(
        "tickets.html",
        tickets=filtered_tickets,
        total_tickets=len(tickets),
        search_query=search_query,
        statuses=VALID_STATUSES,
        active_page="tickets",
    )


@app.route("/update_status/<ticket_id>", methods=["POST"])
def update_status(ticket_id):
    """Update the status of an existing ticket."""
    new_status = request.form.get("status", "").strip()
    search_query = request.form.get("search", "").strip()

    if new_status not in VALID_STATUSES:
        flash("Invalid ticket status selected.", "danger")
        return redirect(
            url_for("view_tickets", search=search_query) if search_query else url_for("view_tickets")
        )

    tickets = load_tickets()
    ticket_found = False

    for ticket in tickets:
        if ticket.get("id") == ticket_id:
            ticket["status"] = new_status
            ticket_found = True
            break

    if ticket_found:
        save_tickets(tickets)
        flash(f"Status for {ticket_id} updated to {new_status}.", "success")
    else:
        flash(f"Ticket {ticket_id} was not found.", "warning")

    return redirect(
        url_for("view_tickets", search=search_query) if search_query else url_for("view_tickets")
    )


@app.route("/delete/<ticket_id>", methods=["POST"])
def delete_ticket(ticket_id):
    """Delete an existing ticket by its unique ticket ID."""
    search_query = request.form.get("search", "").strip()
    tickets = load_tickets()
    updated_tickets = [ticket for ticket in tickets if ticket.get("id") != ticket_id]

    if len(updated_tickets) < len(tickets):
        save_tickets(updated_tickets)
        flash(f"Ticket {ticket_id} has been deleted.", "success")
    else:
        flash(f"Ticket {ticket_id} was not found.", "warning")

    return redirect(
        url_for("view_tickets", search=search_query) if search_query else url_for("view_tickets")
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
