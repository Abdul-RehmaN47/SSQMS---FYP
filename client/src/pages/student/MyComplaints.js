import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Button, TextField, MenuItem, Select, FormControl,
  InputLabel, Grid, Chip, Stack, Dialog, DialogTitle, DialogContent,
  DialogActions, Alert, IconButton, Tooltip, CircularProgress
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { submitComplaint, getMyComplaints, cancelComplaint } from "../../services/complaintService";

const categoryLabels = {
  scheduling: "Scheduling Issue",
  fine_dispute: "Fine Dispute",
  service_quality: "Service Quality",
  staff_behavior: "Staff Behavior",
  technical: "Technical Issue",
  other: "Other",
};

const statusColors = {
  open: { bg: "#e3f2fd", color: "#1565c0" },
  in_review: { bg: "#fff3e0", color: "#e65100" },
  resolved: { bg: "#e8f5e9", color: "#2e7d32" },
  rejected: { bg: "#fce4ec", color: "#c62828" },
};

const priorityColors = {
  low: "#4caf50",
  medium: "#ff9800",
  high: "#f44336",
};

function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openForm, setOpenForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const [form, setForm] = useState({
    subject: "", category: "", description: "", priority: "medium",
  });

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const data = await getMyComplaints();
      setComplaints(data.complaints || []);
    } catch (e) {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComplaints(); }, []);

  const handleSubmit = async () => {
    if (!form.subject || !form.category || !form.description) {
      setErrMsg("Please fill all required fields");
      return;
    }
    try {
      setSubmitting(true);
      setErrMsg("");
      await submitComplaint(form);
      setSuccessMsg("Complaint submitted successfully!");
      setOpenForm(false);
      setForm({ subject: "", category: "", description: "", priority: "medium" });
      fetchComplaints();
    } catch (e) {
      setErrMsg(e.response?.data?.message || "Failed to submit complaint");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Cancel this complaint?")) return;
    try {
      await cancelComplaint(id);
      fetchComplaints();
    } catch (e) {
      alert(e.response?.data?.message || "Failed to cancel");
    }
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>My Complaints</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            Submit and track your complaints
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpenForm(true)}
          sx={{ background: "linear-gradient(135deg, #1e3c72, #2a5298)", borderRadius: 2 }}>
          New Complaint
        </Button>
      </Stack>

      {successMsg && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMsg("")}>{successMsg}</Alert>}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress />
        </Box>
      ) : complaints.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: "center", borderRadius: 3, border: "1px dashed #ddd" }}>
          <Typography sx={{ color: "text.secondary", fontSize: 15 }}>
            No complaints submitted yet.
          </Typography>
          <Button variant="contained" sx={{ mt: 2 }} onClick={() => setOpenForm(true)}>
            Submit First Complaint
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {complaints.map((c) => {
            const sc = statusColors[c.status] || { bg: "#f5f5f5", color: "#555" };
            return (
              <Grid item xs={12} key={c._id}>
                <Paper sx={{ p: 2.5, borderRadius: 2.5, border: "1px solid #eee" }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                    <Box sx={{ flex: 1, mr: 2 }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.8 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{c.subject}</Typography>
                        <Chip
                          label={c.status.replace("_", " ").toUpperCase()}
                          size="small"
                          sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }}
                        />
                        <Chip
                          label={c.priority}
                          size="small"
                          sx={{ bgcolor: priorityColors[c.priority] + "20", color: priorityColors[c.priority], fontWeight: 600, fontSize: 11 }}
                        />
                        <Chip label={categoryLabels[c.category] || c.category} size="small" variant="outlined" sx={{ fontSize: 11 }} />
                      </Stack>

                      <Typography sx={{ color: "text.secondary", fontSize: 13, mb: 1 }}>
                        {c.description}
                      </Typography>

                      {c.adminResponse && (
                        <Box sx={{ bgcolor: "#f0f7ff", borderRadius: 1.5, p: 1.5, border: "1px solid #cce0ff", mt: 1 }}>
                          <Typography sx={{ fontWeight: 700, fontSize: 12, color: "#1565c0", mb: 0.3 }}>
                            Admin Response:
                          </Typography>
                          <Typography sx={{ fontSize: 13, color: "#333" }}>{c.adminResponse}</Typography>
                          {c.respondedAt && (
                            <Typography sx={{ fontSize: 11, color: "text.secondary", mt: 0.5 }}>
                              Responded: {new Date(c.respondedAt).toLocaleDateString()}
                            </Typography>
                          )}
                        </Box>
                      )}
                    </Box>

                    <Box sx={{ textAlign: "right", flexShrink: 0 }}>
                      <Typography sx={{ fontSize: 11, color: "text.secondary" }}>
                        {new Date(c.createdAt).toLocaleDateString()}
                      </Typography>
                      {c.status === "open" && (
                        <Tooltip title="Cancel complaint">
                          <IconButton size="small" color="error" onClick={() => handleCancel(c._id)} sx={{ mt: 0.5 }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Box>
                  </Stack>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Submit Dialog */}
      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ fontWeight: 700 }}>Submit a Complaint</DialogTitle>
        <DialogContent>
          {errMsg && <Alert severity="error" sx={{ mb: 2 }}>{errMsg}</Alert>}
          <TextField
            fullWidth label="Subject *" margin="normal"
            value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Category *</InputLabel>
            <Select value={form.category} label="Category *" onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {Object.entries(categoryLabels).map(([v, l]) => (
                <MenuItem key={v} value={v}>{l}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth margin="normal">
            <InputLabel>Priority</InputLabel>
            <Select value={form.priority} label="Priority" onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth label="Description *" margin="normal" multiline rows={4}
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Please describe your complaint in detail..."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => { setOpenForm(false); setErrMsg(""); }}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit Complaint"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default MyComplaints;
