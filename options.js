const form = document.getElementById("form");
const message = document.getElementById("message");
const fields = ["url", "email", "token"].map((id) => document.getElementById(id));

chrome.storage.local.get("settings").then(({ settings }) => {
  if (settings) fields.forEach((field) => (field.value = settings[field.id]));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const [url, email, token] = fields.map((field) => field.value.trim());
  const site = new URL(url);

  if (site.protocol !== "https:" || !site.hostname.endsWith(".atlassian.net")) {
    message.textContent = "Use your Jira Cloud address, such as https://your-team.atlassian.net";
    return;
  }

  // Ask for access to this one Jira site only.
  const allowed = await chrome.permissions.request({ origins: [`${site.origin}/*`] });
  if (!allowed) {
    message.textContent = "The extension needs access to your Jira site to load tickets.";
    return;
  }

  // Remove tickets saved from a previous account.
  await chrome.storage.local.remove(["tickets", "selectedStatuses", "viewedTickets"]);
  await chrome.storage.local.set({ settings: { url: site.origin, email, token } });
  message.textContent = "Saved. Open the extension to see your tickets.";
});
