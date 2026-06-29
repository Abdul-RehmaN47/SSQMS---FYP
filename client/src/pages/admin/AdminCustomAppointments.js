import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, Button, TextField, Select, MenuItem,
  FormControl, InputLabel, Chip, Alert, CircularProgress, Table, TableHead,
  TableRow, TableCell, TableBody, TableContainer, IconButton, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogActions, Divider
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import {
  getAllCustomAppointments,
  getCustomAppointmentStats,
  approveCustomAppointment,
  rejectCustomAppointment,
  completeCustomAppointment,
} from "../../services/customAppointmentService";

const PURPOSE_LABELS = {
  degree: "Degree Certificate",
  dmc: "DMC",
  transcript: "Transcript",
  migration_certificate: "Migration Cert.",
  character_certificate: "Character Cert.",
  general_query: "General Query",
  other: "Other",
};

const STATUS_COLORS = {
  pending:     { bg: "#fff8e1", color: "#f57c00" },
  approved:    { bg: "#e8f5e9", color: "#2e7d32" },
  rejected:    { bg: "#fce4ec", color: "#c62828" },
  rescheduled: { bg: "#e3f2fd", color: "#1565c0" },
  completed:   { bg: "#f3e5f5", color: "#6a1b9a" },
  cancelled:   { bg: "#f5f5f5", color: "#757575" },
};

export default function AdminCustomAppointments() {
  const [appts, setAppts] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  // Approve dialog state
  const [approveDialog, setApproveDialog] = useState({ open: false, appt: null });
  const [approveForm, setApproveForm] = useState({ confirmedDate: "", confirmedTime: "", tokenNumber: "", adminNote: "" });

  // Reject dialog state
  const [rejectDialog, setRejectDialog] = useState({ open: false, appt: null });
  const [rejectNote, setRejectNote] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterStatus) params.status = filterStatus;
      const [d, s] = await Promise.all([
        getAllCustomAppointments(params),
        getCustomAppointmentStats(),
      ]);
      setAppts(d.appointments || []);
      setStats(s);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filterStatus]); // eslint-disable-line

  const handleApprove = async () => {
    if (!approveForm.confirmedDate || !approveForm.confirmedTime) {
      return setMsg({ type: "error", text: "Confirmed date and time are required" });
    }
    try {
      await approveCustomAppointment(approveDialog.appt._id, approveForm);
      setMsg({ type: "success", text: "Appointment approved and student notified!" });
      setApproveDialog({ open: false, appt: null });
      setApproveForm({ confirmedDate: "", confirmedTime: "", tokenNumber: "", adminNote: "" });
      fetchData();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Failed" });
    }
  };

  const handleReject = async () => {
    try {
      await rejectCustomAppointment(rejectDialog.appt._id, { adminNote: rejectNote });
      setMsg({ type: "success", text: "Appointment rejected" });
      setRejectDialog({ open: false, appt: null });
      setRejectNote("");
      fetchData();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Failed" });
    }
  };

  const handleComplete = async (id) => {
    try {
      await completeCustomAppointment(id);
      setMsg({ type: "success", text: "Marked as completed" });
      fetchData();
    } catch (e) {
      setMsg({ type: "error", text: "Failed" });
    }
  };

  const statCards = [
    { label: "Total", value: stats.total || 0, color: "#1e3c72" },
    { label: "Pending", value: stats.pending || 0, color: "#f57c00" },
    { label: "Approved", value: stats.approved || 0, color: "#2e7d32" },
    { label: "Completed", value: stats.completed || 0, color: "#6a1b9a" },
    { label: "Alumni Requests", value: stats.alumni || 0, color: "#1565c0" },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>Custom Appointments</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            Manage special appointments for degrees, DMC, transcripts and alumni queries
          </Typography>
        </Box>
        <EventAvailableIcon sx={{ fontSize: 40, color: "#1e3c72", opacity: 0.18 }} />
      </Stack>

      {/* Stats */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: "wrap" }}>
        {statCards.map((s) => (
          <Paper key={s.label} sx={{ px: 3, py: 2, borderRadius: 2.5, border: "1px solid #eef2ff", flex: 1, minWidth: 110 }}>
            <Typography sx={{ fontSize: 11, color: "text.secondary", textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</Typography>
            <Typography sx={{ fontWeight: 800, fontSize: 24, color: s.color, mt: 0.3 }}>{s.value}</Typography>
          </Paper>
        ))}
      </Stack>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      {/* Filter */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Filter by Status</InputLabel>
          <Select value={filterStatus} label="Filter by Status" onChange={(e) => setFilterStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="cancelled">Cancelled</MenuItem>
          </Select>
        </FormControl>
        <Button variant="outlined" size="small" onClick={fetchData}>Refresh</Button>
      </Stack>

      <Paper sx={{ borderRadius: 3, border: "1px solid #eef2ff", overflow: "hidden" }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
        ) : (
          <TableContainer sx={{ overflowX: 'auto' }}><Table sx={{ minWidth: 750 }}>
            <TableHead sx={{ bgcolor: "#f8faff" }}>
              <TableRow>
                {["Student / Alumni", "Purpose", "Preferred Slots", "Confirmed Slot", "Status", "Date", "Actions"].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 700, fontSize: 12, color: "#1e3c72" }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {appts.map((a) => (
                <TableRow key={a._id} hover>
                  <TableCell>
                    {a.isAlumni ? (
                      <Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{a.alumniName}</Typography>
                        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{a.alumniEmail}</Typography>
                        <Chip label="Alumni" size="small" sx={{ mt: 0.3, bgcolor: "#e3f2fd", color: "#1565c0", fontWeight: 700, fontSize: 10 }} />
                      </Box>
                    ) : (
                      <Box>
                        <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{a.student?.fullName || "—"}</Typography>
                        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{a.student?.rollNo}</Typography>
                        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{a.student?.email}</Typography>
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{PURPOSE_LABELS[a.purpose] || a.purpose}</Typography>
                    {a.purposeDetail && <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{a.purposeDetail}</Typography>}
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.2}>
                      {a.preferredSlots.map((s, i) => (
                        <Typography key={i} sx={{ fontSize: 11 }}>{i + 1}. {s.date} @ {s.time}</Typography>
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {a.confirmedDate ? (
                      <Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 13, color: "#2e7d32" }}>{a.confirmedDate}</Typography>
                        <Typography sx={{ fontSize: 11, color: "text.secondary" }}>@ {a.confirmedTime}</Typography>
                        {a.tokenNumber && <Chip label={`Token #${a.tokenNumber}`} size="small" sx={{ mt: 0.3, bgcolor: "#eef2ff", color: "#1e3c72", fontWeight: 700, fontSize: 10 }} />}
                      </Box>
                    ) : <Typography sx={{ fontSize: 12, color: "text.secondary" }}>—</Typography>}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                      size="small"
                      sx={{ bgcolor: STATUS_COLORS[a.status]?.bg, color: STATUS_COLORS[a.status]?.color, fontWeight: 700, fontSize: 11 }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                    {new Date(a.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5}>
                      {a.status === "pending" && (
                        <>
                          <Tooltip title="Approve & Assign Slot">
                            <IconButton size="small" color="success"
                              onClick={() => { setApproveDialog({ open: true, appt: a }); setApproveForm({ confirmedDate: a.preferredSlots[0]?.date || "", confirmedTime: a.preferredSlots[0]?.time || "", tokenNumber: "", adminNote: "" }); }}>
                              <CheckCircleIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reject">
                            <IconButton size="small" color="error"
                              onClick={() => { setRejectDialog({ open: true, appt: a }); setRejectNote(""); }}>
                              <CancelIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      {a.status === "approved" && (
                        <Tooltip title="Mark as Completed">
                          <IconButton size="small" color="secondary" onClick={() => handleComplete(a._id)}>
                            <DoneAllIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {appts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5, color: "text.secondary" }}>
                    No custom appointments found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table></TableContainer>
        )}
      </Paper>

      {/* Approve Dialog */}
      <Dialog open={approveDialog.open} onClose={() => setApproveDialog({ open: false, appt: null })} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: "#1e3c72" }}>
          Approve & Assign Slot
          {approveDialog.appt && (
            <Typography sx={{ fontSize: 13, color: "text.secondary", fontWeight: 400 }}>
              {approveDialog.appt.isAlumni ? approveDialog.appt.alumniName : approveDialog.appt.student?.fullName}
              {" — "}{PURPOSE_LABELS[approveDialog.appt?.purpose]}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {approveDialog.appt && (
            <Box sx={{ mt: 1 }}>
              <Typography sx={{ fontWeight: 600, fontSize: 13, mb: 1, color: "text.secondary" }}>
                Student's preferred slots:
              </Typography>
              {approveDialog.appt.preferredSlots.map((s, i) => (
                <Typography key={i} sx={{ fontSize: 13, mb: 0.3 }}>
                  {i + 1}. {s.date} @ {s.time}
                  <Button size="small" sx={{ ml: 1, fontSize: 10 }}
                    onClick={() => setApproveForm({ ...approveForm, confirmedDate: s.date, confirmedTime: s.time })}>
                    Use This
                  </Button>
                </Typography>
              ))}
              <Divider sx={{ my: 2 }} />
              <Stack spacing={2}>
                <TextField type="date" label="Confirmed Date" size="small" fullWidth InputLabelProps={{ shrink: true }}
                  value={approveForm.confirmedDate} onChange={(e) => setApproveForm({ ...approveForm, confirmedDate: e.target.value })} />
                <TextField type="time" label="Confirmed Time" size="small" fullWidth InputLabelProps={{ shrink: true }}
                  value={approveForm.confirmedTime} onChange={(e) => setApproveForm({ ...approveForm, confirmedTime: e.target.value })} />
                <TextField label="Token Number (optional)" size="small" fullWidth type="number"
                  value={approveForm.tokenNumber} onChange={(e) => setApproveForm({ ...approveForm, tokenNumber: e.target.value })} />
                <TextField label="Note to Student (optional)" size="small" fullWidth multiline rows={2}
                  value={approveForm.adminNote} onChange={(e) => setApproveForm({ ...approveForm, adminNote: e.target.value })}
                  placeholder="e.g. Please bring original documents, check room 201..." />
              </Stack>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setApproveDialog({ open: false, appt: null })}>Cancel</Button>
          <Button variant="contained" onClick={handleApprove} sx={{ bgcolor: "#2e7d32" }}>
            Approve & Notify
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialog.open} onClose={() => setRejectDialog({ open: false, appt: null })} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Reject Appointment</DialogTitle>
        <DialogContent>
          <TextField
            label="Reason (optional but recommended)" multiline rows={3} size="small" fullWidth sx={{ mt: 1 }}
            value={rejectNote} onChange={(e) => setRejectNote(e.target.value)}
            placeholder="e.g. Slot not available, please request again with different dates..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRejectDialog({ open: false, appt: null })}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReject}>Reject</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
