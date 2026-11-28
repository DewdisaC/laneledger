const STORAGE_KEY = "laneledger-expenses";
const CATEGORIES = ["Food", "Transport", "Study", "Rent", "Other"];

const monthTotal = document.getElementById("month-total");
const monthLabel = document.getElementById("month-label");
const entryCount = document.getElementById("entry-count");
const bars = document.getElementById("bars");
const list = document.getElementById("list");
const toast = document.getElementById("toast");
const apiStatus = document.getElementById("api-status");
const form = document.getElementById("entry-form");

let filter = "All";
let apiOn = false;
let freshId = "";

function money(value) {
  return "LKR " + Math.round(value).toLocaleString("en-LK");
}

function monthKey(date) {
  return date.slice(0, 7);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function seed() {
  const day = today();
  const month = day.slice(0, 8);
  return [
    { id: "LL-184201", note: "Room share", category: "Rent", amount: 18000, date: month + "02" },
    { id: "LL-184202", note: "Textbooks", category: "Study", amount: 4500, date: month + "08" },
    { id: "LL-184203", note: "Groceries", category: "Food", amount: 3200, date: month + "14" },
    { id: "LL-184204", note: "Bus pass", category: "Transport", amount: 1200, date: month + "18" }
  ];
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch { /* keep the seed */ }
  const initial = seed();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function save(entries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

let entries = load();

function thisMonth(entries) {
  const key = monthKey(today());
  return entries.filter((entry) => monthKey(entry.date) === key);
}

function render() {
  const month = thisMonth(entries);
  const total = month.reduce((sum, entry) => sum + entry.amount, 0);
  const label = new Date().toLocaleString("en-LK", { month: "long", year: "numeric" });
  monthLabel.textContent = label;
  monthTotal.textContent = money(total);
  entryCount.textContent = month.length + (month.length === 1 ? " entry" : " entries");

  const totals = Object.fromEntries(CATEGORIES.map((name) => [name, 0]));
  month.forEach((entry) => {
    totals[entry.category] = (totals[entry.category] || 0) + entry.amount;
  });
  const max = Math.max(1, ...Object.values(totals));
  bars.innerHTML = CATEGORIES.map((name) => {
    const width = Math.round((totals[name] / max) * 100);
    return `<div class="bar-row"><span>${name}</span><div class="track"><div class="fill ${name}" style="width:${width}%"></div></div><span class="amt">${money(totals[name])}</span></div>`;
  }).join("");

  const shown = entries
    .filter((entry) => filter === "All" || entry.category === filter)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  list.innerHTML = shown.length
    ? shown.map((entry) => `
        <li class="${entry.id === freshId ? "fresh" : ""}">
          <strong>${entry.note}</strong>
          <span class="money">${money(entry.amount)}</span>
          <span class="meta">${entry.category} · ${entry.date}</span>
          <span class="meta">${entry.id}</span>
        </li>`).join("")
    : `<li class="empty">No ${filter.toLowerCase()} entries yet.</li>`;
}

async function checkApi() {
  try {
    const response = await fetch("/api/health");
    if (!response.ok) throw new Error("offline");
    apiOn = true;
    apiStatus.textContent = "Node API connected";
    apiStatus.classList.add("on");
  } catch {
    apiOn = false;
    apiStatus.textContent = "Saved in this browser";
    apiStatus.classList.remove("on");
  }
}

async function syncEntry(entry) {
  if (!apiOn) return false;
  const response = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry)
  });
  return response.ok;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const note = document.getElementById("note").value.trim();
  const category = document.getElementById("category").value;
  const amount = Number(document.getElementById("amount").value);
  if (!note || !Number.isFinite(amount) || amount <= 0) return;

  const entry = {
    id: "LL-" + Date.now().toString().slice(-6),
    note,
    category,
    amount,
    date: today()
  };
  entries = [entry, ...entries];
  freshId = entry.id;
  save(entries);
  filter = "All";
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("on", chip.dataset.filter === "All");
  });
  render();
  document.getElementById("note").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("category").value = "Food";

  const posted = await syncEntry(entry);
  toast.textContent = posted
    ? `Saved ${entry.id} · Node API`
    : `Saved ${entry.id} in this browser`;
});

document.getElementById("filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  filter = button.dataset.filter;
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("on", chip === button);
  });
  render();
});

render();
checkApi();
