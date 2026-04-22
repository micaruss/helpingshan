ensureDefaults();

const slotsEl = document.getElementById("slots");
const allBookingsEl = document.getElementById("allBookings");
const clearBookingsBtn = document.getElementById("clearBookingsBtn");

const applicantNameEl = document.getElementById("applicantName");
const applicantEmailEl = document.getElementById("applicantEmail");

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderSlots() {
  const cards = [];
  for (const day of DAYS) {
    for (const hour of HOURS) {
      const available = getAvailableMentorsForSlot(day, hour);
      if (available.length < 2) continue;

      cards.push(`
        <div class="slotCard">
          <div class="title">${escapeHtml(day)} — ${escapeHtml(hourLabel(hour))}</div>
          <div class="muted small">Available mentors: ${escapeHtml(String(available.length))}</div>
          <div class="row gap" style="margin-top:10px;">
            <button class="btn" data-day="${escapeHtml(day)}" data-hour="${escapeHtml(String(hour))}">
              Book this time
            </button>
            <span class="badge">needs 2 mentors ✓</span>
          </div>
        </div>
      `);
    }
  }

  if (cards.length === 0) {
    slotsEl.innerHTML = `<div class="muted">No interview times currently have 2+ mentors available.</div>`;
    return;
  }

  slotsEl.innerHTML = cards.join("");

  // attach click handlers
  slotsEl.querySelectorAll("button[data-day]").forEach(btn => {
    btn.addEventListener("click", () => {
      const day = btn.dataset.day;
      const hour = Number(btn.dataset.hour);

      const applicantName = applicantNameEl.value.trim();
      const applicantEmail = applicantEmailEl.value.trim();

      if (!applicantName) {
        alert("Please enter your name first.");
        return;
      }

      const result = createBooking({ applicantName, applicantEmail, day, hour });
      if (!result.ok) {
        alert(result.error);
        renderSlots();
        renderAllBookings();
        return;
      }

      const b = result.booking;
      alert(`Booked!\n\n${day} ${hourLabel(hour)}\nMentors: ${b.mentors.join(", ")}`);
      renderSlots();
      renderAllBookings();
    });
  });
}

function renderAllBookings() {
  const bookings = getBookings().slice().reverse();
  if (bookings.length === 0) {
    allBookingsEl.innerHTML = `<div class="muted">No bookings yet.</div>`;
    return;
  }

  allBookingsEl.innerHTML = bookings.map(b => `
    <div class="item">
      <div class="top">
        <div><strong>${escapeHtml(b.applicantName || "Applicant")}</strong></div>
        <div class="badge">${escapeHtml(b.day)} ${escapeHtml(hourLabel(b.hour))}</div>
      </div>
      <div class="meta">
        Email: ${escapeHtml(b.applicantEmail || "—")}<br/>
        Mentors: ${(b.mentors || []).map(escapeHtml).join(", ")}<br/>
        Created: ${escapeHtml(new Date(b.createdAt).toLocaleString())}
      </div>
    </div>
  `).join("");
}

clearBookingsBtn.addEventListener("click", () => {
  if (!confirm("Clear ALL bookings?")) return;
  saveBookings([]);
  renderSlots();
  renderAllBookings();
});

(function init() {
  renderSlots();
  renderAllBookings();
})();