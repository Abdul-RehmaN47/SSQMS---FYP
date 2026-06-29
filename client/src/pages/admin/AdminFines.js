import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, Chip, Button, Alert,
  Table, TableHead, TableRow, TableCell, TableBody, Select,
  MenuItem, FormControl, InputLabel, CircularProgress, IconButton,
  Tooltip, TableContainer, useMediaQuery, useTheme, Card, CardContent, Divider
} from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import { getAllFines, getFineStats, waiveFine } from "../../services/fineService";

const serviceLabels = {
  result_card: "Result Card", degree: "Degree",
  general_query: "General Query", custom: "Custom",
};

function FineCard({ f, onWaive }) {
  return (
    <Card elevation={0} sx={{ mb: 1.5, border: "1px solid #eef2ff", borderRadius: 2 }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{f.student?.fullName}</Typography>
            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>{f.student?.rollNo} · {f.student?.email}</Typography>
          </Box>
          <Chip
            label={f.status.toUpperCase()}
            size="small"
            sx={{
              bgcolor: f.status === "paid" ? "#e8f5e9" : "#fce4ec",
              color: f.status === "paid" ? "#2e7d32" : "#c62828",
              fontWeight: 700, fontSize: 11,
            }}
          />
        </Stack>
        <Divider sx={{ my: 1 }} />
        <Stack direction="row" flexWrap="wrap" gap={1.5}>
          <Box>
            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>Service</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{serviceLabels[f.ticket?.serviceType] || f.ticket?.serviceType || "-"}</Typography>
          </Box>
          <Box>
            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>Reason</Typography>
            <Chip label={f.reason} size="small"
              sx={{ bgcolor: f.reason === "late" ? "#fff3e0" : "#fce4ec", color: f.reason === "late" ? "#e65100" : "#c62828", fontWeight: 600, fontSize: 11 }} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>Amount</Typography>
            <Typography sx={{ fontSize: 14, fontWeight: 800, color: "#c62828" }}>Rs. {f.amount}</Typography>
          </Box>
          <Box>
            <Typography sx={{ fontSize: 11, color: "text.secondary" }}>Date</Typography>
            <Typography sx={{ fontSize: 13 }}>{new Date(f.createdAt).toLocaleDateString()}</Typography>
          </Box>
        </Stack>
        {f.status === "unpaid" && (
          <Button size="small" variant="outlined" color="warning" startIcon={<BlockIcon />}
            onClick={() => onWaive(f._id)} sx={{ mt: 1.5, borderRadius: 1.5, fontSize: 12 }}>
            Waive Fine
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function AdminFines() {
  const [fines, setFines] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [msg, setMsg] = useState({ type: "", text: "" });
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {};
      if (filterStatus) params.status = filterStatus;
      const [f, s] = await Promise.all([getAllFines(params), getFineStats()]);
      setFines(f.fines || []);
      setStats(s);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filterStatus]); // eslint-disable-line

  const handleWaive = async (id) => {
    if (!window.confirm("Waive this fine? The student will be notified.")) return;
    try {
      await waiveFine(id);
      setMsg({ type: "success", text: "Fine waived successfully" });
      fetchData();
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Failed to waive fine" });
    }
  };

  const statCards = [
    { label: "Total Fines", value: stats.totalFines || 0, color: "#1e3c72", prefix: "" },
    { label: "Unpaid Fines", value: stats.unpaidFines || 0, color: "#d32f2f", prefix: "" },
    { label: "Outstanding", value: stats.unpaidAmount || 0, color: "#d32f2f", prefix: "Rs. " },
    { label: "Collected", value: stats.collectedAmount || 0, color: "#2e7d32", prefix: "Rs. " },
  ];

  return (
    <Box>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} sx={{ mb: 3 }} spacing={1}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>Fine Management</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>View, track, and waive student fines</Typography>
        </Box>
        <AccountBalanceIcon sx={{ fontSize: 40, color: "#1e3c72", opacity: 0.2, display: { xs: "none", sm: "block" } }} />
      </Stack>

      {/* Stat Cards */}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4,1fr)" }, gap: 2, mb: 3 }}>
        {statCards.map((s) => (
          <Paper key={s.label} sx={{ px: { xs: 1.5, sm: 3 }, py: 2, borderRadius: 2.5, border: "1px solid #eef2ff" }}>
            <Typography sx={{ fontSize: 11, color: "text.secondary", textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</Typography>
            <Typography sx={{ fontWeight: 800, fontSize: { xs: 20, sm: 24 }, color: s.color, mt: 0.3 }}>
              {s.prefix}{s.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      {/* Filter */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }} flexWrap="wrap">
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Filter by Status</InputLabel>
          <Select value={filterStatus} label="Filter by Status" onChange={(e) => setFilterStatus(e.target.value)}>
            <MenuItem value="">All</MenuItem>
            <MenuItem value="unpaid">Unpaid</MenuItem>
            <MenuItem value="paid">Paid</MenuItem>
          </Select>
        </FormControl>
        <Button variant="outlined" size="small" onClick={fetchData}>Refresh</Button>
      </Stack>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : isMobile ? (
        /* Mobile: card view */
        <Box>
          {fines.length === 0 ? (
            <Typography sx={{ textAlign: "center", color: "text.secondary", py: 4 }}>No fines found</Typography>
          ) : (
            fines.map(f => <FineCard key={f._id} f={f} onWaive={handleWaive} />)
          )}
        </Box>
      ) : (
        /* Desktop/Tablet: table */
        <Paper sx={{ borderRadius: 2.5, overflow: "hidden", border: "1px solid #eef2ff" }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: "#f8faff" }}>
                <TableRow>
                  {["Student", "Roll No", "Service", "Reason", "Amount", "Status", "Date", "Actions"].map(h => (
                    <TableCell key={h} sx={{ fontWeight: 700, fontSize: 13, color: "#1e3c72", whiteSpace: "nowrap" }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {fines.map((f) => (
                  <TableRow key={f._id} hover>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600, fontSize: 13 }}>{f.student?.fullName}</Typography>
                      <Typography sx={{ fontSize: 11, color: "text.secondary" }}>{f.student?.email}</Typography>
                    </TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{f.student?.rollNo}</TableCell>
                    <TableCell sx={{ fontSize: 13 }}>{serviceLabels[f.ticket?.serviceType] || f.ticket?.serviceType || "-"}</TableCell>
                    <TableCell>
                      <Chip label={f.reason} size="small"
                        sx={{ bgcolor: f.reason === "late" ? "#fff3e0" : "#fce4ec", color: f.reason === "late" ? "#e65100" : "#c62828", fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 14 }}>Rs. {f.amount}</TableCell>
                    <TableCell>
                      <Chip label={f.status.toUpperCase()} size="small"
                        sx={{ bgcolor: f.status === "paid" ? "#e8f5e9" : "#fce4ec", color: f.status === "paid" ? "#2e7d32" : "#c62828", fontWeight: 700, fontSize: 11 }} />
                    </TableCell>
                    <TableCell sx={{ fontSize: 12, color: "text.secondary" }}>
                      {new Date(f.createdAt).toLocaleDateString()}
                      {f.paidAt && <Typography sx={{ fontSize: 11, color: "#2e7d32" }}>Paid: {new Date(f.paidAt).toLocaleDateString()}</Typography>}
                    </TableCell>
                    <TableCell>
                      {f.status === "unpaid" && (
                        <Tooltip title="Waive Fine">
                          <IconButton size="small" color="warning" onClick={() => handleWaive(f._id)}>
                            <BlockIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {fines.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>No fines found</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
}

export default AdminFines;
