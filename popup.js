const DEFAULT_SORT = "priority DESC, duedate ASC";
const FIELDS = "summary,priority,duedate,status";

document.addEventListener("DOMContentLoaded", async () => {
  const ticketsDiv = document.getElementById("tickets");
  const message = document.getElementById("message");
  const sortSelect = document.getElementById("sortSelect");
  const sortBtn = document.getElementById("sortBtn");
  const statusBtn = document.getElementById("statusBtn");
  const statusOptions = document.getElementById("statusOptions");

  const stored = await chrome.storage.local.get([
    "settings", "tickets", "selectedStatuses", "sortOrder", "viewedTickets",
  ]);
  const settings = stored.settings;
  let allTickets = stored.tickets || [];
  let selectedStatuses = stored.selectedStatuses || [];
  const viewedTickets = stored.viewedTickets || {};
  sortSelect.value = stored.sortOrder || DEFAULT_SORT;

  document.getElementById("settingsBtn").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });

  if (!settings) {
    statusBtn.disabled = sortBtn.disabled = sortSelect.disabled = true;
    message.textContent = "Open Settings to connect your Jira account.";
    return;
  }

  statusBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    statusOptions.classList.toggle("hidden");
  });
  statusOptions.addEventListener("click", (event) => event.stopPropagation());
  document.addEventListener("click", () => statusOptions.classList.add("hidden"));
  sortBtn.addEventListener("click", fetchTickets);

  // Show the saved tickets right away, then refresh them.
  if (allTickets.length > 0) render();
  fetchTickets();

  async function fetchTickets() {
    message.textContent = "Updating...";
    const jql = `assignee = currentUser() AND statusCategory != Done ORDER BY ${sortSelect.value}`;
    const url = `${settings.url}/rest/api/3/search/jql?jql=${encodeURIComponent(jql)}&fields=${FIELDS}`;

    try {
      const response = await fetch(url, {
        headers: { Authorization: `Basic ${btoa(`${settings.email}:${settings.token}`)}` },
      });
      if (response.status === 401 || response.status === 403) {
        throw new Error("Jira rejected the login. Check your email and API token in Settings.");
      }
      if (!response.ok) throw new Error(`Jira returned an error (${response.status}).`);

      const data = await response.json();
      allTickets = data.issues || [];

      // Keep the chosen filters, or select every status when none are left.
      const current = statusNames();
      selectedStatuses = selectedStatuses.filter((status) => current.includes(status));
      if (selectedStatuses.length === 0) selectedStatuses = current;

      message.textContent = "";
      save();
      render();
    } catch (error) {
      message.textContent = error.message;
    }
  }

  function statusNames() {
    return [...new Set(allTickets.map((ticket) => ticket.fields.status.name))].sort();
  }

  function save() {
    chrome.storage.local.set({
      tickets: allTickets,
      selectedStatuses,
      sortOrder: sortSelect.value,
      viewedTickets,
    });
  }

  function render() {
    renderStatusOptions();
    renderStatusLabel();
    renderTickets();
  }

  function renderStatusOptions() {
    statusOptions.replaceChildren(
      ...statusNames().map((status) => {
        const checkbox = element("input");
        checkbox.type = "checkbox";
        checkbox.checked = selectedStatuses.includes(status);
        checkbox.addEventListener("change", () => {
          selectedStatuses = checkbox.checked
            ? [...selectedStatuses, status]
            : selectedStatuses.filter((name) => name !== status);
          save();
          renderStatusLabel();
          renderTickets();
        });
        const label = element("label");
        label.append(checkbox, status);
        return label;
      }),
    );
  }

  function renderStatusLabel() {
    const count = selectedStatuses.length;
    if (count === 0) statusBtn.textContent = "None Selected";
    else if (count === statusNames().length) statusBtn.textContent = "All Statuses";
    else if (count === 1) statusBtn.textContent = selectedStatuses[0];
    else statusBtn.textContent = `${count} Statuses`;
  }

  function renderTickets() {
    const visible = allTickets.filter((ticket) => selectedStatuses.includes(ticket.fields.status.name));
    if (visible.length === 0) {
      ticketsDiv.replaceChildren(element("p", "No tickets to show."));
      return;
    }
    ticketsDiv.replaceChildren(...visible.map(ticketRow));
  }

  function ticketRow(issue, index) {
    const { summary, priority, status, duedate } = issue.fields;
    const ticket = element("div", "", "ticket");
    ticket.classList.toggle("viewed", Boolean(viewedTickets[issue.key]));

    const seenBtn = element("button", "✓", "seen-btn");
    seenBtn.title = "Mark as seen";
    seenBtn.setAttribute("aria-label", `Mark ${issue.key} as seen`);
    seenBtn.addEventListener("click", () => {
      viewedTickets[issue.key] = !viewedTickets[issue.key];
      ticket.classList.toggle("viewed", viewedTickets[issue.key]);
      save();
    });

    const link = element("a");
    link.href = `${settings.url}/browse/${issue.key}`;
    link.target = "_blank";
    link.append(element("strong", `${index + 1}. ${issue.key}`), ` - ${summary}`);

    const content = element("div", "", "ticket-content");
    content.append(
      link,
      detail("Priority", priority?.name || "None"),
      detail("Status", status.name),
      detail("Due", duedate || "Not set"),
    );

    const row = element("div", "", "ticket-row");
    row.append(seenBtn, content);
    ticket.append(row);
    return ticket;
  }

  function detail(name, value) {
    const line = element("p");
    line.append(element("strong", `${name}:`), ` ${value}`);
    return line;
  }

  // Ticket text is always added as text, never as HTML.
  function element(tag, text = "", className = "") {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
});
