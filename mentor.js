ensureDefaults();

const mentorSelect = document.getElementById("mentorSelect");
const gridWrap = document.getElementById("grid");
const saveBtn = document.getElementById("saveBtn");
const statusEl = document.getElementById("status");
const bookingList = document.getElementById("bookingList");

const addMentorBtn = document.getElementById("addMentorBtn");
const addMentorArea = document.getElementById("addMentorArea");
const newMentorName = document.getElementById("newMentorName");
const saveNewMentorBtn = document.getElementById("saveNewMentorBtn");
const cancelNewMentorBtn = document.getElementById("cancelNewMentorBtn");
const clearMentorBtn = document.getElementById("clearMentorBtn");

let currentMentor = "";
let currentMap = {}; // slot -> boolean
let buttonsBySlot = {}; // slot -> button element

function fillMentorDropdown() {
  const mentors = getMentors();
  mentorSelect.innerHTML = mentors.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join("");
  currentMentor = mentorSelect.value || mentors[0] || "";
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildGrid() {
  const grid = document.createElement("div");
  grid.className = "grid";

  // headers
  grid.appendChild(cellHeader("Time"));
  for (const d of DAYS) grid.appendChild(cellHeader(d));

  buttonsBySlot = {};

  for (const h of HOURS) {
    const timeCell = document.createElement("div");
    timeCell.className = "timeLabel";
    timeCell.textContent = hourLabel(h);
    grid.appendChild(timeCell);

    for (const d of DAYS) {
      const slot = slotKey(d, h);
      const btn = document.createElement("div");
      btn.className = "slotBtn";
      btn.textContent = "Available";
      btn.dataset.slot = slot;

      btn.addEventListener("click", () => {
        currentMap[slot] = !currentMap[slot];
        renderSlotButton(slot);
      });

      buttonsBySlot[slot] = btn;
      grid.appendChild(btn);
    }
  }

  gridWrap.innerHTML = "";
  gridWrap.appendChild(grid);
}

function cellHeader(text) {
  const div = document.createElement("div");
  div.className = "cellHeader";
  div.textContent = text;
  return div;
}

function loadCurrentMentor() {
  const all = getAvailability();
  currentMap = all[currentMentor] ? { ...all[currentMentor] } : {};
  for (const d of DAYS) for (const h of HOURS) renderSlotButton(slotKey(d, h));
  renderBookingsForMentor();
}

function renderSlotButton(slot) {
  const btn = buttonsBySlot[slot];
  if (!btn) return;
  const on = !!currentMap[slot];
  btn.classList.toggle("on", on);
  btn.textContent = on ? "Available" : "—";
}

function renderBookingsForMentor() {
  const bookings = getBookings().filter(b => (b.mentors || []).includes(currentMentor));
  if (bookings.length === 0) {
    bookingList.innerHTML = `<div class="muted">No bookings for ${escapeHtml(currentMentor)} yet.</div>`;
    return;
  }

  bookingList.innerHTML = bookings
    .slice()
    .reverse()
    .map(b => `
      <div class="item">
        <div class="top">
          <div><strong>${escapeHtml(b.applicantName || "Applicant")}</strong></div>
          <div class="badge">${escapeHtml(b.day)} ${escapeHtml(hourLabel(b.hour))}</div>
        </div>
        <div class="meta">
          Email: ${escapeHtml(b.applicantEmail || "—")}<br/>
          Mentors: ${(b.mentors || []).map(escapeHtml).join(", ")}
        </div>
      </div>
    `).join("");
}

mentorSelect.addEventListener("change", () => {
  currentMentor = mentorSelect.value;
  loadCurrentMentor();
});

saveBtn.addEventListener("click", () => {
  if (!currentMentor) return;
  setMentorAvailability(currentMentor, currentMap);
  statusEl.textContent = `Saved for ${currentMentor} ✓`;
  setTimeout(() => (statusEl.textContent = ""), 1500);
});

addMentorBtn.addEventListener("click", () => {
  addMentorArea.classList.remove("hidden");
  newMentorName.value = "";
  newMentorName.focus();
});

cancelNewMentorBtn.addEventListener("click", () => {
  addMentorArea.classList.add("hidden");
});

saveNewMentorBtn.addEventListener("click", () => {
  const ok = addMentor(newMentorName.value);
  if (!ok) {
    alert("Could not add mentor (blank or already exists).");
    return;
  }
  addMentorArea.classList.add("hidden");
  fillMentorDropdown();
  buildGrid();
  loadCurrentMentor();
});

clearMentorBtn.addEventListener("click", () => {
  if (!currentMentor) return;
  if (!confirm(`Clear ALL availability for ${currentMentor}?`)) return;
  clearMentorAvailability(currentMentor);
  currentMap = {};
  for (const d of DAYS) for (const h of HOURS) renderSlotButton(slotKey(d, h));
  statusEl.textContent = `Cleared for ${currentMentor}`;
  setTimeout(() => (statusEl.textContent = ""), 1500);
});

(function init() {
  fillMentorDropdown();
  buildGrid();
  loadCurrentMentor();
})();