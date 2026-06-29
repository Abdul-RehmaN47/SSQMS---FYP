import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, Chip, Button, Alert,
  Table, TableHead, TableRow, TableCell, TableBody, TableContainer, Select,
  MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControl, InputLabel, CircularProgress, IconButton,
  Tooltip
} from "@mui/material";
import ReplyIcon from "@mui/icons-material/Reply";
import { getAllComplaints, respondToComplaint, getComplaintStats } from "../../services/complaintService";

const categoryLabels = {
  scheduling: "Scheduling", fine_dispute: "Fine Dispute",
  service_quality: "Service Quality", staff_behavior: "Staff Behavior",
  technical: "Technical", other: "Other",
};

const statusColors = {
  open: { bg: "#e3f2fd", color: "#1565c0" },
  in_review: { bg: "#fff3e0", color: "#e65100" },
  resolved: { bg: "#e8f5e9", color: "#2e7d32" },
  rejected: { bg: "#fce4ec", color: "#c62828" },
};

const priorityColors = { low: "#4caf50", medium: "#ff9800", high: "#f44336" };

function AdminComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [selected, setSelected] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [response, setResponse] = useState({ status: "", adminResponse: "", priority: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const filter = {};
      if (filterStatus) filter.status = filterStatus;
      const [d, s] = await Promise.all([getAllComplaints(filter), getComplaintStats()]);
      setComplaints(d.complaints || []);
      setStats(s);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filterStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const openRespond = (c) => {
    setSelected(c);
    setResponse({ status: c.status, adminResponse: c.adminResponse || "", priority: c.priority });
    setOpenDialog(true);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await respondToComplaint(selected._id, response);
      setMsg("Complaint updated successfully");
      setOpenDialog(false);
      fetchData();
    } catch (e) {
      setMsg(e.response?.data?.message || "Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const statCards = [
    { label: "Open", value: stats.open || 0, color: "#1565c0" },
    { label: "In Review", value: stats.inReview || 0, color: "#e65100" },
    { label: "Resolved", value: stats.resolved || 0, color: "#2e7d32" },
    { label: "High Priority", value: stats.highPriority || 0, color: "#c62828" },
  ];

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72", mb: 3 }}>
        Complaint Management
      </Typography>

      {/* Stat Row */}
      <Stack direction="row" spacing={2} sx={{ mb: 3, flexWrap: "wrap" }}>
        {statCards.map((s) => (
          <Paper key={s.label} sx={{ px: 3, py: 1.5, borderRadius: 2, border: "1px solid #eef2ff", flex: 1, minWidth: 100 }}>
            <Typography sx={{ fontSize: 11, color: "text.secondary", textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</Typography>
            <Typography sx={{ fontWeight: 800, fontSize: 22, color: s.color }}>{s.value}</Typography>
          </Paper>
        ))}
      </Stack>

      {msg && <Alert severity="success" onClose={() => setMsg("")} sx={{ mb: 2 }}>{msg}</Alert>}

      {/* Filter */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Filter by Status</InputLabel>
          <Select value={filterStatus} label="Filter by Status" onChange={(e) => setFilterStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="open">Open</MenuItem>
            <MenuItem value="in_review">In Review</MenuItem>
            <MenuItem value="resolved">Resolved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </Select>
        </FormControl>
        <Button variant="outlined" size="small" onClick={fetchData}>Refresh</Button>
      </Stack>

      <Paper sx={{ borderRadius: 2.5, overflow: "hidden", border: "1px solid #eef2ff" }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
        ) : (
          <TableContainer sx={{ overflowX: 'auto' }}><Table sx={{ minWidth: 650 }}>
            <TableHead sx={{ bgcolor: "#f8faff" }}>
              <TableRow>
                {["Student", "Subject", "Category", "Priority", "Status", "Date", "Actions"].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700, fontSize: 13, color: "#1e3c72" }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {complaints.map((c) => {
                const sc = statusColors[c.status] || { bg: "#f5f5f5", color: "#555" };
                return (
                  <TableRow key={c._id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{c.student?.fullName}</Typography>
                      <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{c.student?.rollNo}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontSize: 13, fontWeight: 500, maxWidth: 200 }}>{c.subject}</Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={categoryLabels[c.category] || c.category} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={c.priority}
                        size="small"
                        sx={{ bgcolor: priorityColors[c.priority] + "20", color: priorityColors[c.priority], fontWeight: 700, fontSize: 11 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={c.status.replace("_", " ").toUpperCase()}
                        size="small"
                        sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                      {new Date(c.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Respond">
                        <IconButton size="small" color="primary" onClick={() => openRespond(c)}>
                          <ReplyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {complaints.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: "text.secondary" }}>
                    No complaints found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table></TableContainer>
        )}
      </Paper>

      {/* Respond Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700 }}>Respond to Complaint</DialogTitle>
        <DialogContent>
          {selected && (
            <Box sx={{ mb: 2, p: 2, bgcolor: "#f8faff", borderRadius: 2 }}>
              <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{selected.subject}</Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{selected.description}</Typography>
            </Box>
          )}
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel>Update Status</InputLabel>
            <Select value={response.status} label="Update Status" onChange={(e) => setResponse({ ...response, status: e.target.value })}>
              <MenuItem value="open">Open</MenuItem>
              <MenuItem value="in_review">In Review</MenuItem>
              <MenuItem value="resolved">Resolved</MenuItem>
              <MenuItem value="rejected">Rejected</MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel>Priority</InputLabel>
            <Select value={response.priority} label="Priority" onChange={(e) => setResponse({ ...response, priority: e.target.value })}>
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth label="Admin Response" margin="normal" multiline rows={4}
            value={response.adminResponse}
            onChange={(e) => setResponse({ ...response, adminResponse: e.target.value })}
            placeholder="Write your response to the student..."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenDialog(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Response"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default AdminComplaints;
