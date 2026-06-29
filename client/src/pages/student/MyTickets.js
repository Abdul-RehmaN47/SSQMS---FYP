import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Table, TableHead, TableRow, TableCell, TableBody,
  Chip, Stack, Alert, CircularProgress, TextField, InputAdornment, Button,
  TableContainer, useMediaQuery, useTheme, Card, CardContent, Divider
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import { getMyTickets } from "../../services/ticketService";

const serviceLabels = {
  result_card: "Result Card", degree: "Degree",
  general_query: "General Query", custom: "Custom / Special",
};
const statusConfig = {
  pending: { bg: "#fff8e1", color: "#f57c00", label: "Pending" },
  scheduled: { bg: "#e3f2fd", color: "#1565c0", label: "Scheduled" },
  completed: { bg: "#e8f5e9", color: "#2e7d32", label: "Completed" },
  late: { bg: "#fce4ec", color: "#c62828", label: "Late" },
  incomplete: { bg: "#fce4ec", color: "#c62828", label: "Incomplete" },
  cancelled: { bg: "#f5f5f5", color: "#757575", label: "Cancelled" },
};

function TicketCard({ t, i }) {
  const sc = statusConfig[t.status] || { bg: "#f5f5f5", color: "#555", label: t.status };
  return (
    <Card elevation={0} sx={{ mb: 1.5, border: "1px solid #eef0f8", borderRadius: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography sx={{ fontWeight: 800, color: "#1e3c72", fontSize: 15 }}>
            {t.tokenNumber ? `#${t.tokenNumber}` : `Ticket ${i + 1}`}
          </Typography>
          <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }} />
        </Stack>
        <Divider sx={{ my: 1 }} />
        <Stack direction="row" flexWrap="wrap" gap={1.5}>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Service</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{serviceLabels[t.serviceType] || t.serviceType}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Booking Date</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.bookingDate || "—"}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Scheduled Date</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.scheduledDate || "Pending"}</Typography></Box>
          <Box><Typography sx={{ fontSize: 11, color: "text.secondary" }}>Time</Typography>
            <Typography sx={{ fontSize: 13 }}>{t.scheduledTime || "—"}</Typography></Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [err, setErr] = useState("");
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const fetchTickets = async () => {
    try {
      setLoading(true); setErr("");
      const data = await getMyTickets();
      setTickets(data.tickets || []);
    } catch (e) { setErr("Failed to load tickets"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, []);

  const filtered = tickets.filter(t =>
    !search ||
    t.bookingDate?.includes(search) ||
    t.scheduledDate?.includes(search) ||
    t.serviceType?.includes(search.toLowerCase()) ||
    (serviceLabels[t.serviceType] || "").toLowerCase().includes(search.toLowerCase()) ||
    t.status?.includes(search.toLowerCase()) ||
    String(t.tokenNumber || "").includes(search)
  );

  const counts = {
    total: tickets.length,
    scheduled: tickets.filter(t => t.status === "scheduled").length,
    completed: tickets.filter(t => t.status === "completed").length,
    pending: tickets.filter(t => t.status === "pending").length,
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>My Tickets</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>All your appointment bookings</Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchTickets} sx={{ borderRadius: 2 }}>
          Refresh
        </Button>
      </Stack>

      {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}

      {/* Mini Stats */}
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 1.5, mb: 2.5 }}>
        {[
          { label: "Total", value: counts.total, color: "#2a5298" },
          { label: "Pending", value: counts.pending, color: "#f57c00" },
          { label: "Scheduled", value: counts.scheduled, color: "#1565c0" },
          { label: "Completed", value: counts.completed, color: "#2e7d32" },
        ].map(s => (
          <Paper key={s.label} sx={{ px: 1.5, py: 1, borderRadius: 2, border: "1px solid #eee", textAlign: "center" }}>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: 18, sm: 20 }, color: s.color }}>{s.value}</Typography>
            <Typography sx={{ fontSize: { xs: 10, sm: 11 }, color: "text.secondary" }}>{s.label}</Typography>
          </Paper>
        ))}
      </Box>

      {/* Search */}
      <TextField
        placeholder="Search by date, service, status, token…"
        value={search} onChange={e => setSearch(e.target.value)}
        size="small" fullWidth sx={{ mb: 2 }}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: "#aaa" }} /></InputAdornment> }}
      />

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : isMobile ? (
        <Box>
          {filtered.length === 0
            ? <Typography sx={{ textAlign: "center", color: "text.secondary", py: 5 }}>
                {search ? "No tickets match your search" : "No tickets found. Book your first appointment!"}
              </Typography>
            : filtered.map((t, i) => <TicketCard key={t._id} t={t} i={i} />)}
        </Box>
      ) : (
        <Paper sx={{ borderRadius: 3, border: "1px solid #eef0f8", overflow: "hidden" }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: "#fafbff" }}>
                  {["#", "Token", "Service", "Booking Date", "Scheduled Date", "Time", "Status"].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((t, i) => {
                  const sc = statusConfig[t.status] || { bg: "#f5f5f5", color: "#555", label: t.status };
                  return (
                    <TableRow key={t._id} hover>
                      <TableCell sx={{ color: "text.secondary", fontSize: 13 }}>{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#1e3c72" }}>{t.tokenNumber ? `#${t.tokenNumber}` : "—"}</TableCell>
                      <TableCell>{serviceLabels[t.serviceType] || t.serviceType}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.bookingDate || "—"}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.scheduledDate || "Pending scheduling"}</TableCell>
                      <TableCell sx={{ fontSize: 13 }}>{t.scheduledTime || "—"}</TableCell>
                      <TableCell><Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 11 }} /></TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 5, color: "text.secondary" }}>
                    {search ? "No tickets match your search" : "No tickets found. Book your first appointment!"}
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}
