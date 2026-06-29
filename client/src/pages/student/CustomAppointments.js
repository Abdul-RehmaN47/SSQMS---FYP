import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, Button, TextField, Select, MenuItem,
  FormControl, InputLabel, Chip, Alert, CircularProgress,
  IconButton, Tooltip, 
  Table, TableContainer, TableHead, TableRow, TableCell, TableBody
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EventNoteIcon from "@mui/icons-material/EventNote";
import CancelIcon from "@mui/icons-material/Cancel";
import {
  requestCustomAppointment,
  myCustomAppointments,
  cancelCustomAppointment,
} from "../../services/customAppointmentService";

const PURPOSE_LABELS = {
  degree: "Degree Certificate",
  dmc: "DMC / Detailed Marks Certificate",
  transcript: "Transcript",
  migration_certificate: "Migration Certificate",
  character_certificate: "Character Certificate",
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

const getMinDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

export default function CustomAppointments() {
  const [appts, setAppts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [form, setForm] = useState({
    purpose: "",
    purposeDetail: "",
    preferredSlots: [{ date: "", time: "" }],
  });

  const fetchAppts = async () => {
    try {
      setLoading(true);
      const data = await myCustomAppointments();
      setAppts(data.appointments || []);
    } catch (e) {
      setMsg({ type: "error", text: "Failed to load appointments" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppts(); }, []);

  const addSlot = () => {
    if (form.preferredSlots.length >= 3) return;
    setForm({ ...form, preferredSlots: [...form.preferredSlots, { date: "", time: "" }] });
  };

  const removeSlot = (i) => {
    const slots = form.preferredSlots.filter((_, idx) => idx !== i);
    setForm({ ...form, preferredSlots: slots });
  };

  const updateSlot = (i, field, val) => {
    const slots = [...form.preferredSlots];
    slots[i] = { ...slots[i], [field]: val };
    setForm({ ...form, preferredSlots: slots });
  };

  const handleSubmit = async () => {
    if (!form.purpose) return setMsg({ type: "error", text: "Please select a purpose" });
    const validSlots = form.preferredSlots.filter((s) => s.date && s.time);
    if (validSlots.length === 0) return setMsg({ type: "error", text: "Please provide at least one preferred slot" });

    try {
      setSaving(true);
      setMsg({ type: "", text: "" });
      await requestCustomAppointment({ ...form, preferredSlots: validSlots });
      setMsg({ type: "success", text: "Custom appointment request submitted! Admin will confirm shortly." });
      setShowForm(false);
      setForm({ purpose: "", purposeDetail: "", preferredSlots: [{ date: "", time: "" }] });
      fetchAppts();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Submission failed" });
    } finally { setSaving(false); }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this appointment request?")) return;
    try {
      await cancelCustomAppointment(id);
      setMsg({ type: "success", text: "Appointment cancelled" });
      fetchAppts();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Failed to cancel" });
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>Custom Appointments</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            For degree, DMC, transcripts, or special queries — choose your preferred time slots
          </Typography>
        </Box>
        <Button
          startIcon={<AddIcon />} variant="contained"
          onClick={() => setShowForm(!showForm)}
          sx={{ bgcolor: "#1e3c72", borderRadius: 2, boxShadow: "0 4px 12px rgba(30,60,114,0.3)" }}
        >
          New Request
        </Button>
      </Stack>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      {/* Request Form */}
      {showForm && (
        <Paper sx={{ p: 3, borderRadius: 3, border: "2px solid #1e3c72", mb: 3 }}>
          <Typography sx={{ fontWeight: 700, color: "#1e3c72", mb: 2 }}>New Custom Appointment Request</Typography>
          <Stack spacing={2.5}>
            <FormControl size="small" fullWidth>
              <InputLabel>Purpose of Visit</InputLabel>
              <Select
                value={form.purpose}
                label="Purpose of Visit"
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              >
                {Object.entries(PURPOSE_LABELS).map(([k, v]) => (
                  <MenuItem key={k} value={k}>{v}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              label="Additional Details (optional)" multiline rows={2} size="small" fullWidth
              value={form.purposeDetail}
              onChange={(e) => setForm({ ...form, purposeDetail: e.target.value })}
              placeholder="E.g. Year of passing, registration number, specific documents needed..."
            />

            <Box>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography sx={{ fontWeight: 600, fontSize: 14, color: "#1e3c72" }}>
                  Preferred Time Slots ({form.preferredSlots.length}/3)
                </Typography>
                {form.preferredSlots.length < 3 && (
                  <Button size="small" startIcon={<AddIcon />} onClick={addSlot} sx={{ color: "#1e3c72" }}>
                    Add Slot
                  </Button>
                )}
              </Stack>
              <Typography sx={{ fontSize: 12, color: "text.secondary", mb: 1.5 }}>
                Provide up to 3 preferred dates/times. Admin will confirm the most suitable one.
              </Typography>
              <Stack spacing={1.5}>
                {form.preferredSlots.map((slot, i) => (
                  <Stack key={i} direction="row" spacing={1.5} alignItems="center">
                    <Typography sx={{ fontSize: 12, color: "text.secondary", minWidth: 50 }}>Slot {i + 1}</Typography>
                    <TextField
                      type="date" size="small" label="Date"
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: getMinDate() }}
                      value={slot.date}
                      onChange={(e) => updateSlot(i, "date", e.target.value)}
                      sx={{ flex: 1 }}
                    />
                    <TextField
                      type="time" size="small" label="Time"
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ min: "09:00", max: "14:00" }}
                      value={slot.time}
                      onChange={(e) => updateSlot(i, "time", e.target.value)}
                      sx={{ flex: 1 }}
                    />
                    {form.preferredSlots.length > 1 && (
                      <Tooltip title="Remove slot">
                        <IconButton size="small" onClick={() => removeSlot(i)} color="error">
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                ))}
              </Stack>
            </Box>

            <Stack direction="row" spacing={1.5}>
              <Button variant="contained" onClick={handleSubmit} disabled={saving}
                sx={{ bgcolor: "#1e3c72", borderRadius: 2 }}>
                {saving ? "Submitting..." : "Submit Request"}
              </Button>
              <Button variant="outlined" onClick={() => setShowForm(false)} sx={{ borderRadius: 2 }}>
                Cancel
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}

      {/* Appointments List */}
      <Paper sx={{ borderRadius: 3, border: "1px solid #eef2ff", overflow: "hidden" }}>
        <Box sx={{ px: 3, py: 2, borderBottom: "1px solid #eef2ff" }}>
          <Typography sx={{ fontWeight: 700, color: "#1e3c72" }}>My Custom Appointment Requests</Typography>
        </Box>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
        ) : appts.length === 0 ? (
          <Box sx={{ py: 8, textAlign: "center" }}>
            <EventNoteIcon sx={{ fontSize: 48, color: "#ccc", mb: 1 }} />
            <Typography sx={{ color: "text.secondary" }}>No custom appointments yet</Typography>
            <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
              Click "New Request" to schedule a custom appointment
            </Typography>
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 600 }}>
            <TableHead sx={{ bgcolor: "#f8faff" }}>
              <TableRow>
                {["Purpose", "Preferred Slots", "Confirmed Slot", "Status", "Admin Note", "Actions"].map((h) => (
                  <TableCell key={h} sx={{ fontWeight: 700, fontSize: 12, color: "#1e3c72" }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {appts.map((a) => (
                <TableRow key={a._id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{PURPOSE_LABELS[a.purpose] || a.purpose}</Typography>
                    {a.purposeDetail && (
                      <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{a.purposeDetail}</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Stack spacing={0.3}>
                      {a.preferredSlots.map((s, i) => (
                        <Typography key={i} sx={{ fontSize: 11, color: "text.secondary" }}>
                          {i + 1}. {s.date} @ {s.time}
                        </Typography>
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {a.confirmedDate ? (
                      <Box>
                        <Typography sx={{ fontWeight: 700, fontSize: 13, color: "#2e7d32" }}>{a.confirmedDate}</Typography>
                        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>@ {a.confirmedTime}</Typography>
                        {a.tokenNumber && <Chip label={`Token #${a.tokenNumber}`} size="small" sx={{ mt: 0.5, bgcolor: "#eef2ff", color: "#1e3c72", fontWeight: 700, fontSize: 10 }} />}
                      </Box>
                    ) : (
                      <Typography sx={{ fontSize: 12, color: "text.secondary" }}>Pending admin</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                      size="small"
                      sx={{
                        bgcolor: STATUS_COLORS[a.status]?.bg || "#f5f5f5",
                        color: STATUS_COLORS[a.status]?.color || "#333",
                        fontWeight: 700, fontSize: 11
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: 12, color: "text.secondary", maxWidth: 180 }}>
                    {a.adminNote || "—"}
                  </TableCell>
                  <TableCell>
                    {["pending", "rescheduled"].includes(a.status) && (
                      <Tooltip title="Cancel Request">
                        <IconButton size="small" color="error" onClick={() => handleCancel(a._id)}>
                          <CancelIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></TableContainer>
        )}
      </Paper>
    </Box>
  );
}
