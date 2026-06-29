import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, Chip, Button, Alert,
  Table, TableHead, TableRow, TableCell, TableBody, Select,
  MenuItem, FormControl, InputLabel, CircularProgress, TextField,
  TableContainer, useMediaQuery, useTheme, Card, CardContent, Divider
} from "@mui/material";
import { getAllTickets, runScheduleNow } from "../../services/ticketService";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";

const statusColors = {
  pending: { bg: "#fff3e0", color: "#e65100" },
  scheduled: { bg: "#e3f2fd", color: "#1565c0" },
  completed: { bg: "#e8f5e9", color: "#2e7d32" },
  late: { bg: "#fff8e1", color: "#f57f17" },
  incomplete: { bg: "#fce4ec", color: "#c62828" },
  cancelled: { bg: "#f5f5f5", color: "#555" },
};

const serviceLabels = {
  result_card: "Result Card", degree: "Degree",
  general_query: "General Query", custom: "Custom",
};

function TicketCard({ t }) {
  const sc = statusColors[t.status] || { bg: "#f5f5f5", color: "#555" };
  return (
    <Card elevation={0} sx={{ mb: 1.5, border: "1px solid #eef2ff", borderRadius: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{t.student?.fullName}</Typography>
            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
              {t.tokenNumber ? `Token #${t.tokenNumber}` : "No token yet"}
            </Typography>
          </Box>
          <Chip label={t.status.toUpperCase()} size="small"
            sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }} />
        </Stack>
        <Divider sx={{ my: 1 }} />
        <Stack direction="row" flexWrap="wrap" gap={1.5}>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Roll No</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{t.student?.rollNo || "-"}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Service</Typography>
            <Chip label={serviceLabels[t.serviceType] || t.serviceType} size="small" variant="outlined" sx={{ fontSize: 11 }} /></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Booking</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.bookingDate || "-"}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Scheduled</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.scheduledDate || "-"}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Time</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.scheduledTime || "-"}</Typography></Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function AllTickets() {
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterService, setFilterService] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterStatus) params.status = filterStatus;
      if (filterDate) params.date = filterDate;
      if (filterService) params.serviceType = filterService;
      const data = await getAllTickets(params);
      setTickets(data.tickets || []);
      setTotal(data.total || 0);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, [filterStatus, filterDate, filterService]); // eslint-disable-line

  const handleScheduleNow = async () => {
    if (!window.confirm("Run the scheduling algorithm now for all pending tickets?")) return;
    try {
      setScheduling(true);
      const result = await runScheduleNow();
      setMsg({ type: "success", text: `Scheduling complete — ${result.scheduled} tickets scheduled` });
      fetchTickets();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Scheduling failed" });
    } finally { setScheduling(false); }
  };

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ mb: 3 }} spacing={1}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>All Tickets</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>Total: {total} tickets</Typography>
        </Box>
        <Button variant="contained" startIcon={<PlayArrowIcon />} onClick={handleScheduleNow} disabled={scheduling}
          sx={{ background: "linear-gradient(135deg, #1e3c72, #2a5298)", borderRadius: 2, alignSelf: { xs: "flex-start", sm: "auto" } }}>
          {scheduling ? "Running..." : "Run Scheduler"}
        </Button>
      </Stack>

      {msg.text && <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>{msg.text}</Alert>}

      {/* Filters */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} flexWrap="wrap" sx={{ mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Status</InputLabel>
          <Select value={filterStatus} label="Status" onChange={(e) => setFilterStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="scheduled">Scheduled</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
            <MenuItem value="late">Late</MenuItem>
            <MenuItem value="incomplete">Incomplete</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Service Type</InputLabel>
          <Select value={filterService} label="Service Type" onChange={(e) => setFilterService(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="result_card">Result Card</MenuItem>
            <MenuItem value="degree">Degree</MenuItem>
            <MenuItem value="general_query">General Query</MenuItem>
            <MenuItem value="custom">Custom</MenuItem>
          </Select>
        </FormControl>
        <TextField size="small" type="date" label="Scheduled Date" value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 170 }} />
        <Button variant="text" size="small" onClick={() => { setFilterStatus(""); setFilterDate(""); setFilterService(""); }}>
          Clear Filters
        </Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : isMobile ? (
        <Box>
          {tickets.length === 0
            ? <Typography sx={{ textAlign: "center", color: "text.secondary", py: 4 }}>No tickets found</Typography>
            : tickets.map(t => <TicketCard key={t._id} t={t} />)}
        </Box>
      ) : (
        <Paper sx={{ borderRadius: 2.5, overflow: "hidden", border: "1px solid #eef2ff" }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: "#f8faff" }}>
                <TableRow>
                  {["Token", "Student", "Roll No", "Service", "Booking Date", "Scheduled Date", "Time", "Status"].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700, fontSize: 13, color: "#1e3c72", whiteSpace: "nowrap" }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {tickets.map((t) => {
                  const sc = statusColors[t.status] || { bg: "#f5f5f5", color: "#555" };
                  return (
                    <TableRow key={t._id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{t.tokenNumber ? `#${t.tokenNumber}` : "-"}</TableCell>
                      <TableCell><Typography sx={{ fontWeight: 600, fontSize: 13 }}>{t.student?.fullName}</Typography></TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.student?.rollNo}</TableCell>
                      <TableCell><Chip label={serviceLabels[t.serviceType] || t.serviceType} size="small" variant="outlined" sx={{ fontSize: 11 }} /></TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.bookingDate || "-"}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.scheduledDate || "-"}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.scheduledTime || "-"}</TableCell>
                      <TableCell><Chip label={t.status.toUpperCase()} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }} /></TableCell>
                    </TableRow>
                  );
                })}
                {tickets.length === 0 && (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>No tickets found</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}

export default AllTickets;
