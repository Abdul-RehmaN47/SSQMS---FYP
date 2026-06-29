import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Table, TableHead, TableRow, TableCell,
  TableBody, Chip, Stack, CircularProgress, Alert, TextField,
  InputAdornment, Avatar, IconButton, Tooltip, Dialog,
  DialogTitle, DialogContent, DialogActions, Button, TextField as MuiTextField, TableContainer
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search"; 
import PersonIcon from "@mui/icons-material/Person";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import API from "../../services/api";

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });

  // Dialog state
  const [dialog, setDialog] = useState({ open: false, student: null });
  const [reason, setReason] = useState("");
  const [toggling, setToggling] = useState(false);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await API.get("/auth/students");
      setStudents(res.data.students || []);
    } catch (e) {
      setError("Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, []);

  const filtered = students.filter(
    (s) =>
      !search ||
      s.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNo?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase())
  );

  const openDialog = (student) => {
    setDialog({ open: true, student });
    setReason("");
  };

  const handleToggle = async () => {
    const student = dialog.student;
    // If deactivating, reason is optional but we allow it
    // If reactivating, no reason needed
    try {
      setToggling(true);
      await API.patch(`/auth/students/${student._id}/toggle-status`, {
        reason: reason.trim(),
      });

      // Update local state immediately without refetch
      setStudents((prev) =>
        prev.map((s) =>
          s._id === student._id
            ? {
                ...s,
                isActive: !s.isActive,
                suspendedReason: !s.isActive ? "" : reason.trim(),
              }
            : s
        )
      );

      setMsg({
        type: "success",
        text: student.isActive
          ? `${student.fullName}'s account has been deactivated.`
          : `${student.fullName}'s account has been reactivated.`,
      });
      setDialog({ open: false, student: null });
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Action failed" });
    } finally {
      setToggling(false);
    }
  };

  const activeCount   = students.filter((s) => s.isActive !== false).length;
  const inactiveCount = students.filter((s) => s.isActive === false).length;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>
            Students
          </Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            {students.length} total · {activeCount} active · {inactiveCount} deactivated
          </Typography>
        </Box>
      </Stack>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <TextField
        placeholder="Search by name, roll no, or email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        size="small" fullWidth sx={{ mb: 2 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: "#aaa" }} />
            </InputAdornment>
          ),
        }}
      />

      <Paper sx={{ borderRadius: 3, border: "1px solid #eef0f8", overflow: "hidden" }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: 'auto' }}><Table sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: "#fafbff" }}>
                <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Student</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Roll No</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Registered</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((s, i) => {
                const isActive = s.isActive !== false; // treat undefined as true for old records
                return (
                  <TableRow
                    key={s._id}
                    hover
                    sx={{ opacity: isActive ? 1 : 0.55 }}
                  >
                    <TableCell sx={{ color: "text.secondary", fontSize: 13 }}>{i + 1}</TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Avatar
                          sx={{
                            width: 34, height: 34,
                            bgcolor: isActive ? "#1e3c72" : "#9e9e9e",
                            fontSize: 13, fontWeight: 700,
                          }}
                        >
                          {s.fullName?.charAt(0)?.toUpperCase() || "S"}
                        </Avatar>
                        <Box>
                          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                            {s.fullName}
                          </Typography>
                          {!isActive && s.suspendedReason && (
                            <Typography sx={{ fontSize: 11, color: "#e53935" }}>
                              Reason: {s.suspendedReason}
                            </Typography>
                          )}
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600, color: "#2a5298" }}>{s.rollNo || "—"}</TableCell>
                    <TableCell sx={{ fontSize: 13, color: "text.secondary" }}>{s.email}</TableCell>
                    <TableCell>
                      <Chip
                        label={isActive ? "Active" : "Deactivated"}
                        size="small"
                        sx={{
                          bgcolor: isActive ? "#e8f5e9" : "#fce4ec",
                          color: isActive ? "#2e7d32" : "#c62828",
                          fontWeight: 700, fontSize: 11,
                          border: `1px solid ${isActive ? "#a5d6a7" : "#ef9a9a"}`,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell>
                      <Tooltip title={isActive ? "Deactivate Account" : "Reactivate Account"}>
                        <IconButton
                          size="small"
                          onClick={() => openDialog(s)}
                          sx={{
                            color: isActive ? "#e53935" : "#2e7d32",
                            bgcolor: isActive ? "#fce4ec" : "#e8f5e9",
                            borderRadius: 1.5,
                            "&:hover": {
                              bgcolor: isActive ? "#ffcdd2" : "#c8e6c9",
                            },
                          }}
                        >
                          {isActive
                            ? <BlockIcon sx={{ fontSize: 17 }} />
                            : <CheckCircleIcon sx={{ fontSize: 17 }} />
                          }
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                    <PersonIcon sx={{ fontSize: 40, color: "#ccc", mb: 1, display: "block", mx: "auto" }} />
                    <Typography sx={{ color: "text.secondary" }}>
                      {search ? "No students match your search" : "No students registered yet"}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Confirm Dialog */}
      <Dialog
        open={dialog.open}
        onClose={() => setDialog({ open: false, student: null })}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#1e3c72" }}>
          {dialog.student?.isActive !== false ? "Deactivate Account" : "Reactivate Account"}
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 14, color: "text.secondary", mb: 2 }}>
            {dialog.student?.isActive !== false
              ? `This will prevent ${dialog.student?.fullName} from logging in. Their data will be preserved.`
              : `This will restore ${dialog.student?.fullName}'s access to the portal.`}
          </Typography>

          {/* Only show reason field when deactivating */}
          {dialog.student?.isActive !== false && (
            <MuiTextField
              label="Reason (optional)"
              placeholder="e.g. Graduated, duplicate account, suspended..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              size="small"
              fullWidth
              multiline
              rows={2}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDialog({ open: false, student: null })}
            sx={{ color: "text.secondary" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleToggle}
            disabled={toggling}
            sx={{
              bgcolor: dialog.student?.isActive !== false ? "#e53935" : "#2e7d32",
              borderRadius: 2,
              "&:hover": {
                bgcolor: dialog.student?.isActive !== false ? "#c62828" : "#1b5e20",
              },
            }}
          >
            {toggling
              ? "Processing..."
              : dialog.student?.isActive !== false
              ? "Yes, Deactivate"
              : "Yes, Reactivate"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}