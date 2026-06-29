import { useEffect, useMemo, useState } from "react";
import {
  Box, Grid, Paper, Typography, Button, Stack,
  CircularProgress, Alert
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { getTodayTickets, runScheduleNow } from "../../services/ticketService";
import { getFineStats } from "../../services/fineService";
import { getComplaintStats } from "../../services/complaintService";
import ScheduleIcon from "@mui/icons-material/Schedule";
import BarChartIcon from "@mui/icons-material/BarChart";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";

const StatCard = ({ title, value, sub, color = "#1e3c72", onClick }) => (
  <Paper
    elevation={0}
    onClick={onClick}
    sx={{
      p: 2.5, borderRadius: 3, border: "1px solid #eef2ff",
      background: `linear-gradient(135deg, ${color}10 0%, white 100%)`,
      cursor: onClick ? "pointer" : "default",
      transition: "transform 0.15s, box-shadow 0.15s",
      "&:hover": onClick ? { transform: "translateY(-2px)", boxShadow: "0 6px 20px rgba(0,0,0,0.08)" } : {},
    }}
  >
    <Typography sx={{ color: "text.secondary", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.8 }}>
      {title}
    </Typography>
    <Typography variant="h4" sx={{ fontWeight: 800, color, mt: 0.5 }}>{value}</Typography>
    {sub && <Typography sx={{ fontSize: 12, color: "text.secondary", mt: 0.3 }}>{sub}</Typography>}
  </Paper>
);

function AdminDashboard() {
  const navigate = useNavigate();
  const [date, setDate] = useState("");
  const [tickets, setTickets] = useState([]);
  const [fineStats, setFineStats] = useState({});
  const [complaintStats, setComplaintStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [error, setError] = useState("");
  const [schedMsg, setSchedMsg] = useState("");

  const fetchAll = async () => {
    try {
      setLoading(true);
      setError("");
      const [ticketData, fines, complaints] = await Promise.all([
        getTodayTickets(),
        getFineStats(),
        getComplaintStats(),
      ]);
      setDate(ticketData.date || "");
      setTickets(ticketData.tickets || []);
      setFineStats(fines);
      setComplaintStats(complaints);
    } catch (err) {
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const stats = useMemo(() => {
    const total = tickets.length;
    const pending = tickets.filter((t) => t.status === "pending").length;
    const scheduled = tickets.filter((t) => t.status === "scheduled").length;
    const completed = tickets.filter((t) => t.status === "completed").length;
    const lateIncomplete = tickets.filter((t) => ["late", "incomplete"].includes(t.status)).length;
    const completionRate = scheduled > 0 ? Math.round((completed / (scheduled + completed)) * 100) : 0;
    return { total, pending, scheduled, completed, lateIncomplete, completionRate };
  }, [tickets]);

  const handleScheduleNow = async () => {
    try {
      setScheduling(true);
      const result = await runScheduleNow();
      setSchedMsg(`✅ Scheduling complete — ${result.scheduled} tickets assigned`);
      fetchAll();
    } catch (e) {
      setSchedMsg("❌ Scheduling failed");
    } finally {
      setScheduling(false);
    }
  };

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  return (
    <Box>
      {/* Header */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5, borderRadius: 3, mb: 3,
          background: "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)",
          color: "white",
        }}
      >
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>Admin Dashboard</Typography>
            <Typography sx={{ opacity: 0.85, fontSize: 13, mt: 0.3 }}>
              Welcome back, {user.fullName} · Today: {date || "—"}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              startIcon={<PlayArrowIcon />}
              onClick={handleScheduleNow}
              disabled={scheduling}
              sx={{ bgcolor: "rgba(255,255,255,0.2)", "&:hover": { bgcolor: "rgba(255,255,255,0.3)" } }}
            >
              {scheduling ? "Scheduling..." : "Run Scheduler"}
            </Button>
            <Button variant="outlined" onClick={fetchAll} disabled={loading}
              sx={{ color: "white", borderColor: "rgba(255,255,255,0.4)", "&:hover": { borderColor: "white" } }}>
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {schedMsg && <Alert severity="info" onClose={() => setSchedMsg("")} sx={{ mb: 2 }}>{schedMsg}</Alert>}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
      ) : (
        <>
          {/* Today's Stats */}
          <Typography sx={{ fontWeight: 700, color: "text.secondary", fontSize: 12, mb: 1.5, textTransform: "uppercase", letterSpacing: 1 }}>
            Today's Schedule
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <StatCard title="Total Today" value={stats.total} sub="Scheduled appointments" color="#1e3c72" onClick={() => navigate("/admin/schedule")} />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Completed" value={stats.completed} sub={`${stats.completionRate}% completion rate`} color="#2e7d32" />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Pending" value={stats.pending} sub="Awaiting scheduling" color="#e65100" />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Late / No Show" value={stats.lateIncomplete} sub="Fines issued" color="#c62828" onClick={() => navigate("/admin/fines")} />
            </Grid>
          </Grid>

          {/* System Stats */}
          <Typography sx={{ fontWeight: 700, color: "text.secondary", fontSize: 12, mb: 1.5, textTransform: "uppercase", letterSpacing: 1 }}>
            System Overview
          </Typography>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6} md={3}>
              <StatCard title="Unpaid Fines" value={fineStats.unpaidFines || 0} sub={`Rs. ${fineStats.unpaidAmount || 0} outstanding`} color="#d32f2f" onClick={() => navigate("/admin/fines")} />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Fine Collected" value={`Rs. ${fineStats.collectedAmount || 0}`} sub="All time" color="#2e7d32" />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Open Complaints" value={complaintStats.open || 0} sub={`${complaintStats.highPriority || 0} high priority`} color="#e65100" onClick={() => navigate("/admin/complaints")} />
            </Grid>
            <Grid item xs={6} md={3}>
              <StatCard title="Resolved" value={complaintStats.resolved || 0} sub="Complaints closed" color="#1e3c72" />
            </Grid>
          </Grid>

          {/* Quick Actions */}
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 3, border: "1px solid #eef2ff" }}>
            <Typography sx={{ fontWeight: 700, mb: 2, color: "#1e3c72" }}>Quick Actions</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} flexWrap="wrap">
              <Button variant="contained" startIcon={<ScheduleIcon />} onClick={() => navigate("/admin/schedule")}
                sx={{ background: "#1e3c72", borderRadius: 2 }}>
                View Today's Schedule
              </Button>
              <Button variant="outlined" startIcon={<BarChartIcon />} onClick={() => navigate("/admin/analytics")}
                sx={{ borderRadius: 2 }}>
                Analytics
              </Button>
              <Button variant="outlined" startIcon={<AccountBalanceIcon />} onClick={() => navigate("/admin/fines")}
                sx={{ borderRadius: 2 }}>
                Manage Fines
              </Button>
              <Button variant="outlined" startIcon={<ReportProblemIcon />} onClick={() => navigate("/admin/complaints")}
                sx={{ borderRadius: 2 }}>
                View Complaints
              </Button>
            </Stack>
          </Paper>
        </>
      )}
    </Box>
  );
}

export default AdminDashboard;
