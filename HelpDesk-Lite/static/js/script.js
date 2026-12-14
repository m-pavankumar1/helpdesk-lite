document.addEventListener("DOMContentLoaded", function () {
  // 1. Client-side validation for the Create Ticket form
  const createForm = document.getElementById("createTicketForm");
  if (createForm) {
    createForm.addEventListener("submit", function (event) {
      const titleInput = document.getElementById("title");
      const descriptionInput = document.getElementById("description");

      let isValid = true;

      if (!titleInput.value.trim()) {
        titleInput.classList.add("is-invalid");
        isValid = false;
      } else {
        titleInput.classList.remove("is-invalid");
      }

      if (!descriptionInput.value.trim()) {
        descriptionInput.classList.add("is-invalid");
        isValid = false;
      } else {
        descriptionInput.classList.remove("is-invalid");
      }

      if (!isValid) {
        event.preventDefault();
        event.stopPropagation();
      }
    });
  }

  // 2. Populate the Delete Confirmation Modal safely using textContent
  const deleteModal = document.getElementById("deleteTicketModal");
  if (deleteModal) {
    deleteModal.addEventListener("show.bs.modal", function (event) {
      const triggerButton = event.relatedTarget;
      if (!triggerButton) return;

      const ticketId = triggerButton.getAttribute("data-ticket-id") || "";
      const ticketTitle = triggerButton.getAttribute("data-ticket-title") || "";
      const deleteUrl = triggerButton.getAttribute("data-delete-url") || "";

      const modalIdEl = document.getElementById("modalTicketId");
      const modalTitleEl = document.getElementById("modalTicketTitle");
      const deleteForm = document.getElementById("deleteTicketForm");

      if (modalIdEl) modalIdEl.textContent = ticketId;
      if (modalTitleEl) modalTitleEl.textContent = ticketTitle;
      if (deleteForm && deleteUrl) {
        deleteForm.setAttribute("action", deleteUrl);
      }
    });
  }

  // 3. Auto-dismiss flash alerts after 4 seconds
  const alerts = document.querySelectorAll(".alert-dismissible");
  alerts.forEach(function (alertEl) {
    setTimeout(function () {
      if (window.bootstrap && window.bootstrap.Alert) {
        const bsAlert = window.bootstrap.Alert.getOrCreateInstance(alertEl);
        bsAlert.close();
      }
    }, 4000);
  });
});
