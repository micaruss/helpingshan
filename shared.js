// shared.js — common helpers + localStorage "database"

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const START_HOUR = 9;   // 9:00
const END_HOUR = 17;    // 5:00 (end)
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

const LS_KEYS = {
  mentors: "pm_mentors",
  availability: "pm_availability", // { mentorName: { "Mon-9": true, ... } }
  bookings: "pm_bookings"          // array of bookings
};

function pad2(n) { return String(n).padStart(2, "0"); }

function hourLabel(h) {
  const suffix = h >= 12 ? "PM" : "AM";
  const hr12 = ((h + 11) % 12) + 1;
  return `${hr12}:00 ${suffix}`;
}

function slotKey(day, hour) {
  return `${day}-${hour}`; // e.g., "Mon-9"
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function ensureDefaults() {
  // Default mentors (edit this list anytime)
  const defaultMentors = [
    "Mentor A",
    "Mentor B",
    "Mentor C"
  ];

  const mentors = loadJson(LS_KEYS.mentors, null);
  if (!mentors) saveJson(LS_KEYS.mentors, defaultMentors);

  const avail = loadJson(LS_KEYS.availability, null);
  if (!avail) saveJson(LS_KEYS.availability, {});

  const bookings = loadJson(LS_KEYS.bookings, null);
  if (!bookings) saveJson(LS_KEYS.bookings, []);
}

function getMentors() {
  ensureDefaults();
  return loadJson(LS_KEYS.mentors, []);
}

function addMentor(name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return false;
  const mentors = getMentors();
  if (mentors.includes(trimmed)) return false;
  mentors.push(trimmed);
  saveJson(LS_KEYS.mentors, mentors);
  return true;
}

function getAvailability() {
  ensureDefaults();
  return loadJson(LS_KEYS.availability, {});
}

function setMentorAvailability(mentorName, mentorMap) {
  const all = getAvailability();
  all[mentorName] = mentorMap;
  saveJson(LS_KEYS.availability, all);
}

function clearMentorAvailability(mentorName) {
  const all = getAvailability();
  delete all[mentorName];
  saveJson(LS_KEYS.availability, all);
}

function getBookings() {
  ensureDefaults();
  return loadJson(LS_KEYS.bookings, []);
}

function saveBookings(bookings) {
  saveJson(LS_KEYS.bookings, bookings);
}

function resetAllData() {
  Object.values(LS_KEYS).forEach(k => localStorage.removeItem(k));
  ensureDefaults();
}

// Returns mentors available for a slot, excluding mentors already booked in that slot.
function getAvailableMentorsForSlot(day, hour) {
  const slot = slotKey(day, hour);
  const avail = getAvailability();
  const mentors = getMentors();
  const bookings = getBookings();

  const bookedMentors = new Set();
  for (const b of bookings) {
    if (b.day === day && b.hour === hour) {
      (b.mentors || []).forEach(m => bookedMentors.add(m));
    }
  }

  return mentors.filter(m => {
    const map = avail[m] || {};
    return !!map[slot] && !bookedMentors.has(m);
  });
}

// Creates a booking if at least 2 mentors available.
function createBooking({ applicantName, applicantEmail, day, hour }) {
  const availableMentors = getAvailableMentorsForSlot(day, hour);
  if (availableMentors.length < 2) {
    return { ok: false, error: "Not enough mentors available for that time." };
  }

  const mentorsAssigned = availableMentors.slice(0, 2);

  const booking = {
    id: crypto?.randomUUID ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
    applicantName: (applicantName || "").trim(),
    applicantEmail: (applicantEmail || "").trim(),
    day,
    hour,
    mentors: mentorsAssigned
  };

  const bookings = getBookings();
  bookings.push(booking);
  saveBookings(bookings);

  return { ok: true, booking };
}