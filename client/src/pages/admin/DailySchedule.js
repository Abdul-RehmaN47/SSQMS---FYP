/**
 * Daily Schedule — Admin Page
 *
 * Per the FYP report (§3.1.7): 
 *   "Administrators can mark tickets as completed, late, or incomplete."
 *
 * Per §1.2.4 / 4.7.3:
 *   Scheduling is fully automated. The admin can trigger it manually via
 *   "Run Scheduler". There is NO manual "Assign Slot" or "Reschedule" option
 *   on standard tickets — those are removed per design intent.
 *
 * Custom appointments (separate module) handle special-case scheduling.
 */

import { useEffect, useState } from "react";
import {
  Box, Paper, Typography, Table, TableHead, TableContainer, TableRow, TableCell, TableBody,
  Chip, Button, Stack, Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, CircularProgress, Tooltip, Tab, Tabs
} from "@mui/material";
import WarningAmberIcon   from "@mui/icons-material/WarningAmber";
import CheckCircleIcon    from "@mui/icons-material/CheckCircle";
import AccessTimeIcon     from "@mui/icons-material/AccessTime";
import CancelIcon         from "@mui/icons-material/Cancel";
import RefreshIcon        from "@mui/icons-material/Refresh";
import PlayArrowIcon      from "@mui/icons-material/PlayArrow";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import {
  getTodayTickets,
  markCompleted,
  markLate,
  markIncomplete,
  getTicketsByDate,
  getAllTickets,
  runScheduleNow,
} from "../../services/ticketService";
import TextField from "@mui/material/TextField";

const statusConfig = {
  pending:    { bg: "#fff8e1", color: "#f57c00", label: "Pending" },
  scheduled:  { bg: "#e3f2fd", color: "#1565c0", label: "Scheduled" },
  completed:  { bg: "#e8f5e9", color: "#2e7d32", label: "Completed" },
  late:       { bg: "#fff3e0", color: "#e65100", label: "Late" },
  incomplete: { bg: "#fce4ec", color: "#c62828", label: "No Show" },
  cancelled:  { bg: "#f5f5f5", color: "#757575", label: "Cancelled" },
};

const serviceLabels = {
  result_card:   "Result Card",
  degree:        "Degree",
  general_query: "General Query",
  custom:        "Custom / Special",
};

// ── Fine Confirmation Dialog ───────────────────────────────────────────────────
function FineConfirmDialog({ open, type, ticket, onConfirm, onCancel }) {
  if (!ticket) return null;
  const isLate = type === "late";

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ textAlign: "center", pt: 3 }}>
        <Box sx={{ mb: 1 }}>
          {isLate
            ? <AccessTimeIcon sx={{ fontSize: 44, color: "#e65100" }} />
            : <CancelIcon     sx={{ fontSize: 44, color: "#c62828" }} />}
        </Box>
        <Typography sx={{ fontWeight: 800, fontSize: 17 }}>
          {isLate ? "Mark as Late — Rs. 200 Fine" : "Mark as No Show — Rs. 200 Fine"}
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Paper sx={{ p: 2, borderRadius: 2, bgcolor: "#f8faff", border: "1px solid #e0e8ff", mb: 2 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{ticket.student?.fullName}</Typography>
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            {ticket.student?.rollNo} · Token #{ticket.tokenNumber ?? "—"}
          </Typography>
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
            {serviceLabels[ticket.serviceType] || ticket.serviceType} — {ticket.scheduledTime ?? "—"}
          </Typography>
        </Paper>

        <Paper sx={{ p: 2, borderRadius: 2, bgcolor: "#fff8e1", border: "1px solid #ffe082" }}>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <WarningAmberIcon sx={{ color: "#f57c00", fontSize: 20, mt: 0.2 }} />
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: 13, color: "#e65100", mb: 0.5 }}>
                What will happen:
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#7c4d00", lineHeight: 1.8 }}>
                • Status → <b>{isLate ? "Late" : "No Show"}</b><br />
                • Fine of <b>Rs. 200</b> added to student's account<br />
                • Student <b>cannot book</b> until fine is paid<br />
                • Student notified via email + in-app
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
        <Button variant="outlined" onClick={onCancel} fullWidth>Cancel</Button>
        <Button
          variant="contained" fullWidth onClick={onConfirm}
          sx={{
            bgcolor: isLate ? "#e65100" : "#c62828",
            "&:hover": { bgcolor: isLate ? "#bf360c" : "#b71c1c" },
          }}
        >
          Confirm — Apply Fine
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function DailySchedule() {
  const [tab, setTab]                     = useState(0);
  const [filterDate, setFilterDate]       = useState("");
  const [date, setDate]                   = useState("");
  const [tickets, setTickets]             = useState([]);
  const [pendingTickets, setPendingTickets] = useState([]);
  const [loading, setLoading]             = useState(false);
  const [scheduling, setScheduling]       = useState(false);
  const [error, setError]                 = useState("");
  const [message, setMessage]             = useState("");
  const [fineDialog, setFineDialog]       = useState({ open: false, type: null, ticket: null });

  const fetchScheduled = async (byDate) => {
    try {
      setLoading(true); setError("");
      const res = byDate ? await getTicketsByDate(byDate) : await getTodayTickets();
      setDate(res.date || byDate || "");
      setTickets(res.tickets || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load schedule.");
    } finally { setLoading(false); }
  };

  const fetchPending = async () => {
    try {
      const res = await getAllTickets({ status: "pending", limit: 100 });
      setPendingTickets(res.tickets || []);
    } catch { /* non-critical */ }
  };

  useEffect(() => { fetchScheduled(); fetchPending(); }, []);

  const refresh = () => {
    fetchScheduled(filterDate || undefined);
    fetchPending();
  };

  const doAction = async (fn, id, successMsg) => {
    try {
      setMessage(""); setError("");
      await fn(id);
      setMessage(successMsg);
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Action failed.");
    }
  };

  const confirmFine = async () => {
    const { type, ticket } = fineDialog;
    setFineDialog({ open: false, type: null, ticket: null });
    if (type === "late") {
      await doAction(markLate, ticket._id,
        `${ticket.student?.fullName} — marked Late, Rs. 200 fine issued.`);
    } else {
      await doAction(markIncomplete, ticket._id,
        `${ticket.student?.fullName} — marked No Show, Rs. 200 fine issued.`);
    }
  };

  const handleRunScheduler = async () => {
    if (!window.confirm(
      "Run the scheduler now?\n\nThis will assign time slots to all pending tickets."
    )) return;

    try {
      setScheduling(true); setMessage(""); setError("");
      const result = await runScheduleNow();
      setMessage(
        result.message +
        (result.overdueMarked > 0
          ? ` | ${result.overdueMarked} overdue ticket(s) auto-marked as No Show.`
          : "")
      );
      refresh();
    } catch (err) {
      setError(err.response?.data?.message || "Scheduler failed.");
    } finally { setScheduling(false); }
  };

  const counts = {
    scheduled: tickets.filter(t => t.status === "scheduled").length,
    completed: tickets.filter(t => t.status === "completed").length,
    fined:     tickets.filter(t => t.status === "late" || t.status === "incomplete").length,
  };

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        sx={{ mb: 3 }}
        spacing={2}
      >
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>
            Daily Schedule
          </Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            {filterDate
              ? `Appointments for ${filterDate}`
              : "Today's appointments"} — {date || "—"}
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} flexWrap="wrap" alignItems="center">
          <TextField
            type="date" size="small" value={filterDate} label="View by Date"
            onChange={e => { setFilterDate(e.target.value); fetchScheduled(e.target.value || undefined); }}
            InputLabelProps={{ shrink: true }}
            sx={{ width: 180 }}
          />
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={refresh}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={scheduling
              ? <CircularProgress size={14} color="inherit" />
              : <PlayArrowIcon />}
            onClick={handleRunScheduler}
            disabled={scheduling}
            sx={{ bgcolor: "#1e3c72", "&:hover": { bgcolor: "#162d5a" } }}
          >
            {scheduling ? "Running…" : "Run Scheduler"}
          </Button>
        </Stack>
      </Stack>

      {error   && <Alert severity="error"   sx={{ mb: 2 }} onClose={() => setError("")}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage("")}>{message}</Alert>}

      {/* Info panel */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 2.5, bgcolor: "#f0f4ff", border: "1px solid #c5cef7" }}>
        <Typography sx={{ fontWeight: 700, fontSize: 13, color: "#1e3c72", mb: 0.5 }}>
          How ticket management works
        </Typography>
        <Typography sx={{ fontSize: 12, color: "#3a4a7a", lineHeight: 1.8 }}>
          <b>Run Scheduler</b> assigns time slots (starting 2:30 PM) to all pending tickets — slots are always
          in the future, never in the past. &nbsp;|&nbsp;
          <b>Done</b> — student attended on time, no fine. &nbsp;|&nbsp;
          <b>Late</b> — student arrived late → Rs. 200 fine. &nbsp;|&nbsp;
          <b>No Show</b> — student did not come → Rs. 200 fine and new bookings blocked. &nbsp;|&nbsp;
          Overdue tickets are auto-marked as No Show at 9:05 AM each working day.
        </Typography>
      </Paper>

      {/* Summary cards */}
      <Stack direction="row" spacing={2} sx={{ mb: 2 }} flexWrap="wrap">
        {[
          { label: "Scheduled Today", value: counts.scheduled,          color: "#1565c0", bg: "#e3f2fd" },
          { label: "Completed Today", value: counts.completed,          color: "#2e7d32", bg: "#e8f5e9" },
          { label: "Fined Today",     value: counts.fined,              color: "#c62828", bg: "#fce4ec" },
          { label: "Pending (Queue)", value: pendingTickets.length,     color: "#f57c00", bg: "#fff8e1" },
        ].map(s => (
          <Paper
            key={s.label}
            sx={{
              px: 2.5, py: 1.2, borderRadius: 2,
              border: `1px solid ${s.bg}`, bgcolor: s.bg,
              textAlign: "center", minWidth: 100,
            }}
          >
            <Typography sx={{ fontWeight: 800, fontSize: 22, color: s.color }}>{s.value}</Typography>
            <Typography sx={{ fontSize: 10, color: s.color, opacity: 0.85 }}>{s.label}</Typography>
          </Paper>
        ))}
      </Stack>

      {/* Tabs */}
      <Paper sx={{ borderRadius: 3, border: "1px solid #eef0f8", overflow: "hidden" }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: "1px solid #eee", px: 2 }}
        >
          <Tab label={`Scheduled / Actioned (${tickets.length})`} />
          <Tab
            label={
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <HourglassEmptyIcon sx={{ fontSize: 16 }} />
                <span>Pending Queue ({pendingTickets.length})</span>
              </Stack>
            }
          />
        </Tabs>

        {/* ── TAB 0: Today's scheduled tickets ───────────────────────────── */}
        {tab === 0 && (
          loading
            ? <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
            : (
              <TableContainer sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 600 }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#fafbff" }}>
                    {["Token", "Student", "Roll No", "Service", "Time", "Status", "Actions"].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tickets.map(t => {
                    const sc     = statusConfig[t.status] || { bg: "#f5f5f5", color: "#555", label: t.status };
                    const canAct = t.status === "scheduled";

                    return (
                      <TableRow
                        key={t._id}
                        hover
                        sx={{ opacity: ["completed", "late", "incomplete"].includes(t.status) ? 0.78 : 1 }}
                      >
                        <TableCell>
                          <Typography sx={{ fontWeight: 800, color: "#1e3c72", fontSize: 18 }}>
                            #{t.tokenNumber ?? "—"}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{t.student?.fullName || "—"}</TableCell>
                        <TableCell sx={{ fontSize: 13, color: "#2a5298", fontWeight: 600 }}>
                          {t.student?.rollNo || "—"}
                        </TableCell>
                        <TableCell sx={{ fontSize: 13 }}>
                          {serviceLabels[t.serviceType] || t.serviceType}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700, color: "#1e3c72" }}>
                          {t.scheduledTime || "—"}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={sc.label}
                            size="small"
                            sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }}
                          />
                        </TableCell>
                        <TableCell>
                          {canAct ? (
                            <Stack direction="row" spacing={0.8}>
                              <Tooltip title="Student attended on time — no fine">
                                <Button
                                  size="small" variant="contained"
                                  startIcon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                                  onClick={() =>
                                    doAction(markCompleted, t._id,
                                      `${t.student?.fullName} — marked as Completed.`)}
                                  sx={{
                                    bgcolor: "#2e7d32",
                                    "&:hover": { bgcolor: "#1b5e20" },
                                    fontSize: 11, borderRadius: 1.5,
                                  }}
                                >
                                  Done
                                </Button>
                              </Tooltip>

                              <Tooltip title="Student arrived late — Rs. 200 fine">
                                <Button
                                  size="small" variant="outlined" color="warning"
                                  startIcon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => setFineDialog({ open: true, type: "late", ticket: t })}
                                  sx={{ fontSize: 11, borderRadius: 1.5 }}
                                >
                                  Late
                                </Button>
                              </Tooltip>

                              <Tooltip title="Student did not come — Rs. 200 fine">
                                <Button
                                  size="small" variant="outlined" color="error"
                                  startIcon={<CancelIcon sx={{ fontSize: 14 }} />}
                                  onClick={() => setFineDialog({ open: true, type: "noshow", ticket: t })}
                                  sx={{ fontSize: 11, borderRadius: 1.5 }}
                                >
                                  No Show
                                </Button>
                              </Tooltip>
                            </Stack>
                          ) : (
                            <Chip
                              label={sc.label}
                              size="small"
                              variant="outlined"
                              sx={{ color: sc.color, borderColor: sc.color, fontSize: 11 }}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {tickets.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Typography sx={{ color: "text.secondary", mb: 1 }}>
                          No scheduled appointments for {filterDate || "today"}.
                        </Typography>
                        {pendingTickets.length > 0 && (
                          <Box>
                            <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 1 }}>
                              There are <b>{pendingTickets.length}</b> pending ticket(s) in the queue.
                            </Typography>
                            <Button
                              size="small" variant="contained"
                              onClick={handleRunScheduler}
                              disabled={scheduling}
                              sx={{ bgcolor: "#1e3c72" }}
                            >
                              Run Scheduler Now
                            </Button>
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table></TableContainer>
            )
        )}

        {/* ── TAB 1: Pending / unscheduled tickets ───────────────────────── */}
        {tab === 1 && (
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: "#fffde7" }}>
                {["Student", "Roll No", "Service", "Booked On", "Type"].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingTickets.map(t => (
                <TableRow key={t._id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{t.student?.fullName || "—"}</TableCell>
                  <TableCell sx={{ fontSize: 13, color: "#2a5298", fontWeight: 600 }}>
                    {t.student?.rollNo || "—"}
                  </TableCell>
                  <TableCell>{serviceLabels[t.serviceType] || t.serviceType}</TableCell>
                  <TableCell sx={{ fontSize: 13 }}>{t.bookingDate || "—"}</TableCell>
                  <TableCell>
                    {t.customSlotRequest
                      ? (
                        <Chip
                          label="Custom Request"
                          size="small"
                          sx={{ bgcolor: "#e3f2fd", color: "#1565c0", fontWeight: 700, fontSize: 11 }}
                        />
                      ) : (
                        <Chip
                          label="Standard"
                          size="small"
                          sx={{ bgcolor: "#f5f5f5", color: "#555", fontSize: 11 }}
                        />
                      )}
                  </TableCell>
                </TableRow>
              ))}

              {pendingTickets.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                    <CheckCircleIcon sx={{ fontSize: 36, color: "#ccc", mb: 1 }} />
                    <Typography sx={{ color: "text.secondary" }}>
                      All caught up — no pending tickets in the queue.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </Paper>

      {/* Fine Confirmation Dialog */}
      <FineConfirmDialog
        open={fineDialog.open}
        type={fineDialog.type}
        ticket={fineDialog.ticket}
        onConfirm={confirmFine}
        onCancel={() => setFineDialog({ open: false, type: null, ticket: null })}
      />
    </Box>
  );
}