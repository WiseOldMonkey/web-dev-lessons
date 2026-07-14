// --- Fill these in from Supabase: Project Settings → API ---
const SUPABASE_URL = "https://YOUR-PROJECT-REF.supabase.co";
const SUPABASE_ANON_KEY = "YOUR-ANON-PUBLIC-KEY";
// The anon key is meant to be public and safe to commit — Supabase enforces
// what it can actually do through the Row Level Security policies in
// schema.sql, not by keeping this key secret. Never put the "service_role"
// key (found on the same settings page) in frontend code like this.

// Demo mode: if the placeholder keys above haven't been replaced yet, fall
// back to fake in-memory data instead of talking to Supabase. This exists so
// the page is viewable before a real Supabase project is set up — remove
// this whole block once real keys are in place above.
const DEMO_MODE = SUPABASE_URL.includes("YOUR-PROJECT-REF");

// Named db, not supabase — the CDN library above already defines a global
// called `supabase`, and redeclaring that name here would be a SyntaxError.
const db = DEMO_MODE ? createDemoClient() : window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function createDemoClient() {
  const demoTaken = [
    { slot_date: demoDateOffset(1), slot_time: "10:00 AM" },
    { slot_date: demoDateOffset(2), slot_time: "1:00 PM" },
  ];
  return {
    from(table) {
      return {
        async select() {
          if (table !== "available_slots") return { data: [], error: null };
          await demoDelay();
          return { data: demoTaken, error: null };
        },
        async insert(row) {
          if (table !== "bookings") return { error: null };
          await demoDelay();
          const alreadyTaken = demoTaken.some(
            (r) => r.slot_date === row.slot_date && r.slot_time === row.slot_time
          );
          if (alreadyTaken) return { error: { code: "23505", message: "duplicate" } };
          demoTaken.push({ slot_date: row.slot_date, slot_time: row.slot_time });
          return { error: null };
        },
      };
    },
  };
}

function demoDateOffset(weekdaysAhead) {
  return formatDate(nextWeekdays(weekdaysAhead)[weekdaysAhead - 1]);
}

function demoDelay() {
  return new Promise((resolve) => setTimeout(resolve, 300));
}

const TIMES = ["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM"];

function nextWeekdays(count) {
  const days = [];
  const cursor = new Date();
  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const isWeekend = cursor.getDay() === 0 || cursor.getDay() === 6;
    if (!isWeekend) days.push(new Date(cursor));
  }
  return days;
}

function formatDate(date) {
  return date.toISOString().slice(0, 10); // YYYY-MM-DD
}

function label(date, time) {
  const niceDate = date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  return `${niceDate}, ${time}`;
}

let selected = null;

async function loadSlots() {
  const slotsEl = document.getElementById("slots");
  const days = nextWeekdays(5);

  const { data: taken, error } = await db.from("available_slots").select("slot_date, slot_time");
  if (error) {
    slotsEl.innerHTML = `<p class="status">Couldn't load slots: ${error.message}</p>`;
    return;
  }
  const takenSet = new Set(taken.map((r) => `${r.slot_date}|${r.slot_time}`));

  slotsEl.innerHTML = "";
  for (const day of days) {
    const dateStr = formatDate(day);
    for (const time of TIMES) {
      const isTaken = takenSet.has(`${dateStr}|${time}`);
      const btn = document.createElement("button");
      btn.className = "slot-btn" + (isTaken ? " taken" : "");
      btn.textContent = label(day, time);
      btn.disabled = isTaken;
      if (!isTaken) {
        btn.addEventListener("click", () => selectSlot(dateStr, time, btn.textContent));
      }
      slotsEl.appendChild(btn);
    }
  }
}

function selectSlot(dateStr, time, text) {
  selected = { dateStr, time };
  document.getElementById("chosen-slot").textContent = text;
  document.getElementById("booking-form").classList.remove("hidden");
  document.getElementById("form-message").textContent = "";
}

async function submitBooking(event) {
  event.preventDefault();
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const messageEl = document.getElementById("form-message");

  const { error } = await db.from("bookings").insert({
    name,
    email,
    slot_date: selected.dateStr,
    slot_time: selected.time,
  });

  if (error) {
    // Error code 23505 = the "unique (slot_date, slot_time)" constraint from
    // schema.sql fired, meaning someone else booked this slot first.
    if (error.code === "23505") {
      messageEl.textContent = "Sorry — that slot was just taken. Pick another below.";
    } else {
      messageEl.textContent = `Something went wrong: ${error.message}`;
    }
    await loadSlots();
    return;
  }

  messageEl.textContent = "Booked! Confirmation would normally be emailed here.";
  document.getElementById("name").value = "";
  document.getElementById("email").value = "";
  await loadSlots();
}

document.getElementById("booking-form").addEventListener("submit", submitBooking);
loadSlots();
