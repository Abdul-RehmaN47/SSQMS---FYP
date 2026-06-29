import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Typography, Grid, Paper, Button, Chip, Stack, Divider, CircularProgress, Alert
} from "@mui/material";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ForumIcon from "@mui/icons-material/Forum";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { getMyTickets } from "../../services/ticketService";
import { getMyFines } from "../../services/fineService";

const serviceLabels = {
  result_card: "Result Card", degree: "Degree",
  general_query: "General Query", custom: "Custom / Special",
};
const statusConfig = {
  pending: { bg: "#fff8e1", color: "#f57c00" },
  scheduled: { bg: "#e3f2fd", color: "#1565c0" },
  completed: { bg: "#e8f5e9", color: "#2e7d32" },
  late: { bg: "#fce4ec", color: "#c62828" },
  incomplete: { bg: "#fce4ec", color: "#c62828" },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [tickets, setTickets] = useState([]);
  const [fineData, setFineData] = useState({ fines: [], totalUnpaid: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [t, f] = await Promise.all([getMyTickets(), getMyFines()]);
        setTickets(t.tickets || []);
        setFineData({ fines: f.fines || [], totalUnpaid: f.totalUnpaid || 0 });
      } catch (e) { /* silent */ }
      finally { setLoading(false); }
    };
    fetchAll();
  }, []);

  const latestTicket = useMemo(() =>
    tickets.length ? [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] : null
  , [tickets]);

  const unpaidFines = fineData.fines.filter(f => f.status === "unpaid").length;
  const sc = latestTicket ? (statusConfig[latestTicket.status] || { bg: "#f5f5f5", color: "#555" }) : null;

  const quickLinks = [
    { label: "Book Appointment", path: "/student/book", icon: <EventAvailableIcon />, color: "#2a5298" },
    { label: "My Tickets", path: "/student/my-tickets", icon: <ConfirmationNumberIcon />, color: "#6a1b9a" },
    { label: "My Fines", path: "/student/fines", icon: <ReceiptLongIcon />, color: unpaidFines > 0 ? "#c62828" : "#2e7d32" },
    { label: "My Complaints", path: "/student/complaints", icon: <ForumIcon />, color: "#00838f" },
  ];

  return (
    <Box>
      {/* Welcome Header */}
      <Paper elevation={0} sx={{
        p: 3, mb: 2.5, borderRadius: 3,
        background: "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)", color: "white",
      }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>Welcome back, {user?.fullName?.split(" ")[0]}! 👋</Typography>
        <Typography sx={{ opacity: 0.85, mt: 0.5, fontSize: 14 }}>
          {user?.rollNo} • {user?.email}
        </Typography>
      </Paper>

      {/* Fine Warning */}
      {unpaidFines > 0 && (
        <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}
          action={<Button color="inherit" size="small" onClick={() => navigate("/student/fines")}>Pay Now</Button>}>
          You have {unpaidFines} unpaid fine(s) — Rs. {fineData.totalUnpaid} total. Clear them to book new tickets.
        </Alert>
      )}

      {/* Quick Links */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        {quickLinks.map(q => (
          <Grid item xs={6} sm={3} key={q.label}>
            <Paper
              onClick={() => navigate(q.path)}
              sx={{
                p: 2, borderRadius: 2.5, cursor: "pointer", textAlign: "center",
                border: "2px solid #eee", transition: "all 0.2s",
                "&:hover": { border: `2px solid ${q.color}`, transform: "translateY(-2px)" },
              }}
            >
              <Box sx={{ color: q.color, mb: 0.5 }}>{q.icon}</Box>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: "#333" }}>{q.label}</Typography>
              {q.label === "My Fines" && unpaidFines > 0 && (
                <Chip label={unpaidFines} size="small" sx={{ bgcolor: "#fce4ec", color: "#c62828", fontWeight: 700, mt: 0.5, height: 18, fontSize: 10 }} />
              )}
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Current Appointment */}
      <Paper sx={{ p: 2.5, borderRadius: 3, border: "1px solid #eef0f8" }} elevation={0}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e3c72" }}>Current Appointment</Typography>
          <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate("/student/my-tickets")}
            sx={{ color: "#2a5298", fontWeight: 600 }}>
            View All
          </Button>
        </Stack>
        <Divider sx={{ mb: 2 }} />

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}><CircularProgress size={28} /></Box>
        ) : !latestTicket ? (
          <Box sx={{ textAlign: "center", py: 3 }}>
            <Typography sx={{ color: "text.secondary", mb: 2 }}>No appointments yet.</Typography>
            <Button variant="contained" onClick={() => navigate("/student/book")}
              sx={{ background: "linear-gradient(135deg,#1e3c72,#2a5298)", borderRadius: 2 }}>
              Book First Appointment
            </Button>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {[
              { label: "Status", content: <Chip label={latestTicket.status} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700 }} /> },
              { label: "Service", content: serviceLabels[latestTicket.serviceType] || latestTicket.serviceType },
              { label: "Booking Date", content: latestTicket.bookingDate || "—" },
              { label: "Scheduled Date", content: latestTicket.scheduledDate || "Pending (after 2 PM)" },
              { label: "Scheduled Time", content: latestTicket.scheduledTime || "—" },
              { label: "Token Number", content: latestTicket.tokenNumber ? `#${latestTicket.tokenNumber}` : "—" },
            ].map(item => (
              <Grid item xs={6} sm={4} md={2} key={item.label}>
                <Typography sx={{ fontSize: 12, color: "text.secondary", mb: 0.3 }}>{item.label}</Typography>
                {typeof item.content === "string"
                  ? <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{item.content}</Typography>
                  : item.content}
              </Grid>
            ))}
          </Grid>
        )}
      </Paper>
    </Box>
  );
}
