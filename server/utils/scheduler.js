/**
 * ─────────────────────────────────────────────────────────────────────────────
 * SMART STUDENT QUEUE SYSTEM — Scheduling Engine
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Confirmed workflow (from project owner):
 *
 *   OFFICE HOURS      : 09:00 – 14:00 (PKT)  ← appointment slots live here
 *   SCHEDULER FIRES   : Daily at 14:00 PKT, Mon–Fri (cron)
 *   WHAT IT DOES      : Collects ALL pending tickets and schedules them on the
 *                       NEXT available working day, starting from 09:00.
 *   SLOT WINDOW       : 09:00 – 14:00 (slots must END by 14:00)
 *   OVERFLOW          : If a day fills up before all tickets are placed, the
 *                       remaining tickets roll over to the day after, and so on.
 *   PAST-TIME SAFETY  : Appointments are ALWAYS on a future date (never today,
 *                       never a past date), so no slot can ever be in the past.
 *   MANUAL RUN        : When admin clicks "Run Scheduler" at any hour, the same
 *                       rule applies — target is always the next working day
 *                       (never today), so past-time assignment is impossible.
 *
 * Example (from project owner):
 *   Monday 10:00 AM  → Student A books ticket  (pending)
 *   Monday 1:30 PM   → Student B books ticket  (pending)
 *   Monday 2:00 PM   → Scheduler fires
 *   Result: Both tickets scheduled on TUESDAY, starting from 09:00
 *           Student A → Tuesday 09:00, Token #1
 *           Student B → Tuesday 09:10, Token #2  (general_query = 10 min)
 *
 * Timezone : Asia/Karachi (PKT = UTC+5)
 * ─────────────────────────────────────────────────────────────────────────────
 */

import cron         from "node-cron";
import Ticket       from "../models/Ticket.js";
import User         from "../models/User.js";
import sendEmail    from "./sendEmail.js";
import Notification from "../models/Notification.js";

// ── Office-hours window ───────────────────────────────────────────────────────

const SLOT_START = { h: 9,  m: 0 };   // 09:00 — first appointment of the day
const SLOT_END   = { h: 14, m: 0 };   // 14:00 — no slot may END after this

// ── Pure utility helpers ──────────────────────────────────────────────────────

/** Returns "YYYY-MM-DD" for any Date object, evaluated in UTC
 *  (we always build PKT dates as UTC midnight + offset). */
const toDateStr = (d) => {
  const y   = d.getUTCFullYear();
  const mo  = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
};

/** Returns "HH:MM" */
const toTimeStr = (h, m) =>
  `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;

/** Parses "HH:MM" → { h, m }.  Falls back to SLOT_START on bad input. */
const parseTimeStr = (s) => {
  const parts = (s || "").split(":").map(Number);
  const h = parts[0], m = parts[1];
  return {
    h: Number.isFinite(h) ? h : SLOT_START.h,
    m: Number.isFinite(m) ? m : SLOT_START.m,
  };
};

/** Adds `mins` minutes to (h, m). Returns { h, m }. */
const addMins = (h, m, mins) => {
  const total = h * 60 + m + mins;
  return { h: Math.floor(total / 60), m: total % 60 };
};

/** True when time A (h1,m1) ≤ time B (h2,m2) */
const timeLte = (h1, m1, h2, m2) =>
  h1 < h2 || (h1 === h2 && m1 <= m2);

const isWeekend = (d) => {
  const day = d.getUTCDay();   // UTC day because our dates are UTC midnight
  return day === 0 || day === 6; // Sun = 0, Sat = 6
};

const getServiceLabel = (serviceType) =>
  ({
    result_card:   "Result Card",
    degree:        "Degree",
    general_query: "General Query",
    custom:        "Custom / Special Case",
  })[serviceType] ?? "General Service";

// ── PKT "today" helper ────────────────────────────────────────────────────────

/**
 * Returns a Date representing midnight (00:00 UTC) of the CURRENT date
 * in Asia/Karachi (PKT = UTC+5).
 * We store it as a UTC date-object whose calendar date equals the PKT calendar
 * date, which keeps toDateStr() and getUTCDay() consistent.
 */
const pktToday = () => {
  const now       = new Date();
  // Shift to PKT by adding 5 hours
  const pktMs     = now.getTime() + 5 * 60 * 60 * 1000;
  const pktDate   = new Date(pktMs);
  // Zero out the time portion so we have a clean "date" value
  pktDate.setUTCHours(0, 0, 0, 0);
  return pktDate;
};

// ── First target day ──────────────────────────────────────────────────────────

/**
 * Returns a Date for the NEXT working day after today (PKT).
 *
 * "Next working day" means:
 *   - At least 1 calendar day in the future (never today).
 *   - Not a Saturday or Sunday.
 *
 * This is always safe: appointments are on a future date, so they can
 * never be in the past no matter what time the scheduler fires.
 */
const getNextWorkingDay = () => {
  const d = pktToday();
  // Start from tomorrow
  d.setUTCDate(d.getUTCDate() + 1);
  // Advance past any weekend days
  while (isWeekend(d)) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d;
};

// ── Slot-state cache ──────────────────────────────────────────────────────────

/**
 * Reads all already-scheduled tickets from the DB for dates ≥ firstDateStr,
 * and builds an in-memory Map:
 *
 *   dateStr  →  { token: <next token number>, h: <next slot hour>, m: <next slot minute> }
 *
 * After every ticket is placed during a scheduling run, the cache entry for
 * that date is updated immediately, so subsequent tickets in the same run
 * always see the correct cursor without re-querying the DB.
 */
const buildSlotCache = async (fromDateStr) => {
  const existing = await Ticket.find({
    scheduledDate: { $gte: fromDateStr },
    status: { $in: ["scheduled", "completed", "late", "incomplete"] },
  })
    .sort({ scheduledDate: 1, tokenNumber: 1 })
    .select("scheduledDate scheduledTime slotMinutes tokenNumber");

  const cache = new Map();

  for (const t of existing) {
    const ds         = t.scheduledDate;
    const { h, m }   = parseTimeStr(t.scheduledTime);
    const next       = addMins(h, m, t.slotMinutes || 10);
    // Each iteration overwrites the previous entry for `ds`, so after the loop
    // the map holds the state AFTER the last existing ticket on that date.
    cache.set(ds, { token: (t.tokenNumber ?? 0) + 1, h: next.h, m: next.m });
  }

  return cache;
};

/** Gets (or initialises) the cursor for a given date. */
const getSlotState = (cache, dateStr) => {
  if (!cache.has(dateStr)) {
    cache.set(dateStr, { token: 1, h: SLOT_START.h, m: SLOT_START.m });
  }
  return cache.get(dateStr);
};

/** Advances the cursor after placing a ticket. */
const consumeSlot = (cache, dateStr, slotMins, tokenUsed) => {
  const cur  = cache.get(dateStr);
  const next = addMins(cur.h, cur.m, slotMins);
  cache.set(dateStr, { token: tokenUsed + 1, h: next.h, m: next.m });
};

// ── Main scheduling function ──────────────────────────────────────────────────

export const runDailyScheduling = async () => {
  // Fetch all pending standard tickets — oldest first (FIFO / first-come-first-served)
  const pending = await Ticket.find({
    status:            "pending",
    customSlotRequest: { $ne: true },
  }).sort({ createdAt: 1 });

  if (!pending.length) {
    console.log("[SCHEDULER] No pending tickets to schedule.");
    return { scheduled: 0, total: 0, message: "No pending tickets found." };
  }

  console.log(`[SCHEDULER] Found ${pending.length} pending ticket(s). Targeting next working day.`);

  // Target: the next working day (never today — past-time assignment is impossible)
  const firstTargetDay = getNextWorkingDay();
  const firstDateStr   = toDateStr(firstTargetDay);

  // Load existing scheduled tickets from that date onward
  const slotCache = await buildSlotCache(firstDateStr);

  // currentDateObj is a plain UTC-midnight date we increment when days fill up
  let currentDateObj = new Date(firstTargetDay);
  let scheduledCount = 0;
  const MAX_DAYS     = 90; // hard safety limit (prevents infinite loop)

  for (const ticket of pending) {
    let placed    = false;
    let safeGuard = 0;

    while (!placed && safeGuard < MAX_DAYS) {
      safeGuard++;

      // Always skip weekends
      if (isWeekend(currentDateObj)) {
        currentDateObj = new Date(currentDateObj);
        currentDateObj.setUTCDate(currentDateObj.getUTCDate() + 1);
        continue;
      }

      const dateStr          = toDateStr(currentDateObj);
      const { token, h, m }  = getSlotState(slotCache, dateStr);

      // Verify the cursor hasn't somehow drifted below SLOT_START
      // (can happen if an existing ticket on this date was manually placed
      //  before 09:00 — we just clamp it back up)
      let slotH = h, slotM = m;
      if (!timeLte(SLOT_START.h, SLOT_START.m, slotH, slotM)) {
        slotH = SLOT_START.h;
        slotM = SLOT_START.m;
        slotCache.set(dateStr, { token, h: slotH, m: slotM });
      }

      // Check: does this slot END at or before 14:00?
      const slotEnd = addMins(slotH, slotM, ticket.slotMinutes || 10);
      const dayFull = !timeLte(slotEnd.h, slotEnd.m, SLOT_END.h, SLOT_END.m);

      if (dayFull) {
        // Day is full — advance to the next calendar day
        currentDateObj = new Date(currentDateObj);
        currentDateObj.setUTCDate(currentDateObj.getUTCDate() + 1);
        continue;
      }

      // ── Place the ticket ────────────────────────────────────────────────────
      ticket.scheduledDate = dateStr;
      ticket.scheduledTime = toTimeStr(slotH, slotM);
      ticket.tokenNumber   = token;
      ticket.status        = "scheduled";

      await ticket.save();
      consumeSlot(slotCache, dateStr, ticket.slotMinutes || 10, token);

      console.log(
        `[SCHEDULER] ✓ Ticket ${ticket._id} → ${ticket.scheduledDate} ` +
        `${ticket.scheduledTime}  Token #${ticket.tokenNumber}`
      );

      // ── Notify the student ──────────────────────────────────────────────────
      try {
        const student = await User.findById(ticket.student).select("fullName email");
        if (student?.email) {
          const label = getServiceLabel(ticket.serviceType);

          await sendEmail(
            student.email,
            "Your Appointment Has Been Scheduled — Smart Queue System",
            `Dear ${student.fullName},\n\n` +
            `Your appointment has been successfully scheduled.\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
            `  Service      : ${label}\n` +
            `  Date         : ${ticket.scheduledDate}\n` +
            `  Time         : ${ticket.scheduledTime}\n` +
            `  Token Number : #${ticket.tokenNumber}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `Please arrive on time. Missing your slot may result in a Rs. 200 fine.\n\n` +
            `Thank you,\nSmart Student Queue System`
          );

          await Notification.create({
            user:    student._id,
            title:   "Appointment Scheduled",
            message: `Your ${label} appointment is on ${ticket.scheduledDate} at ${ticket.scheduledTime}. Token #${ticket.tokenNumber}.`,
            type:    "schedule",
            link:    "/student/my-tickets",
          });
        }
      } catch (notifyErr) {
        // A notification failure must never stop the scheduling loop
        console.error("[SCHEDULER] Notification error (non-fatal):", notifyErr.message);
      }

      scheduledCount++;
      placed = true;
    }

    if (!placed) {
      console.warn(
        `[SCHEDULER] Could not place ticket ${ticket._id} within ${MAX_DAYS} days — skipped.`
      );
    }
  }

  const message =
    `${scheduledCount} of ${pending.length} ticket(s) scheduled successfully.` +
    (scheduledCount < pending.length
      ? ` ${pending.length - scheduledCount} could not be placed.`
      : "");

  console.log(`[SCHEDULER] Done — ${message}`);
  return { scheduled: scheduledCount, total: pending.length, message };
};

// ── Auto-mark overdue ─────────────────────────────────────────────────────────

/**
 * Runs every working day at 09:05 PKT.
 * Any ticket whose scheduledDate is BEFORE today and is still "scheduled"
 * (i.e., the admin never actioned it) is automatically marked "incomplete"
 * and a Rs. 200 fine is issued.
 */
export const autoMarkOverdue = async () => {
  const todayStr = toDateStr(pktToday());

  const overdue = await Ticket.find({
    status:        "scheduled",
    scheduledDate: { $lt: todayStr },
  });

  if (!overdue.length) {
    console.log("[SCHEDULER] No overdue tickets to auto-mark.");
    return { marked: 0 };
  }

  console.log(`[SCHEDULER] Auto-marking ${overdue.length} overdue ticket(s).`);

  const Fine = (await import("../models/Fine.js")).default;
  let marked = 0;

  for (const t of overdue) {
    try {
      t.status = "incomplete";
      await t.save();

      await Fine.create({
        student: t.student,
        ticket:  t._id,
        reason:  "incomplete",
        amount:  200,
      });

      await Notification.create({
        user:    t.student,
        title:   "Missed Appointment — Fine Issued",
        message:
          `You missed your appointment on ${t.scheduledDate} ` +
          `(Token #${t.tokenNumber ?? "—"}). A Rs. 200 fine has been added. ` +
          `Please pay to book new tickets.`,
        type: "fine",
        link: "/student/fines",
      });

      marked++;
    } catch (err) {
      console.error(`[SCHEDULER] Auto-mark error for ticket ${t._id}:`, err.message);
    }
  }

  console.log(`[SCHEDULER] Auto-marked ${marked} overdue ticket(s) as incomplete.`);
  return { marked };
};

// ── Cron jobs ─────────────────────────────────────────────────────────────────

export const startScheduler = () => {
  // Runs every Monday–Friday at 14:00 PKT
  cron.schedule(
    "0 14 * * 1-5",
    async () => {
      console.log("[SCHEDULER] Cron fired — daily scheduling at 14:00 PKT.");
      try {
        await runDailyScheduling();
      } catch (err) {
        console.error("[SCHEDULER] runDailyScheduling error:", err.message);
      }
    },
    { timezone: "Asia/Karachi" }
  );

  // Runs every Monday–Friday at 09:05 PKT — auto-marks any still-scheduled
  // tickets from past dates as incomplete and issues fines
  cron.schedule(
    "5 9 * * 1-5",
    async () => {
      console.log("[SCHEDULER] Cron fired — auto-mark overdue at 09:05 PKT.");
      try {
        await autoMarkOverdue();
      } catch (err) {
        console.error("[SCHEDULER] autoMarkOverdue error:", err.message);
      }
    },
    { timezone: "Asia/Karachi" }
  );

  console.log(
    "[SCHEDULER] Started — " +
    "scheduling cron: Mon–Fri 14:00 PKT | " +
    "auto-mark overdue cron: Mon–Fri 09:05 PKT"
  );
};