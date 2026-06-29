import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box, Typography, Paper, Grid, Button, Alert, Stack, Chip, CircularProgress
} from "@mui/material";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import DescriptionIcon from "@mui/icons-material/Description";
import SchoolIcon from "@mui/icons-material/School";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import { bookTicket } from "../../services/ticketService";

const services = [
  {
    id: "result_card", label: "Result Card", duration: "15 min",
    desc: "Collect your semester result card or transcript",
    icon: <DescriptionIcon sx={{ fontSize: 32 }} />, color: "#2a5298",
  },
  {
    id: "degree", label: "Degree", duration: "30 min",
    desc: "Apply for or collect your degree certificate",
    icon: <SchoolIcon sx={{ fontSize: 32 }} />, color: "#6a1b9a",
  },
  {
    id: "general_query", label: "General Query", duration: "10 min",
    desc: "Ask any administrative question or get assistance",
    icon: <HelpOutlineIcon sx={{ fontSize: 32 }} />, color: "#00838f",
  },
  {
    id: "fee_clearance", label: "Fee Clearance", duration: "10-15 min",
    desc: "Get your fee clearance certificate or resolve fee-related issues",
    icon: <AccountBalanceWalletIcon sx={{ fontSize: 32 }} />, color: "#2e7d32",
  },
];

export default function BookTicket() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [err, setErr] = useState("");

  const handleBook = async () => {
    if (!selected) { setErr("Please select a service type"); return; }
    try {
      setLoading(true); setErr(""); setSuccess("");
      await bookTicket(selected);
      setSuccess("🎉 Ticket booked! You'll receive an email with your scheduled time after 2 PM today.");
      setTimeout(() => navigate("/student/my-tickets"), 2500);
    } catch (e) {
      setErr(e.response?.data?.message || "Failed to book ticket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>Book Appointment</Typography>
        <Typography sx={{ color: "text.secondary", fontSize: 13, mt: 0.5 }}>
          Select a service type. Appointments are scheduled daily at 2:00 PM.
        </Typography>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {err && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErr("")}>{err}</Alert>}

      {/* Info Box */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2.5, bgcolor: "#e8f4fd", border: "1px solid #b3d9f7" }}>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {[
            "📅 You can book 1 ticket per day",
            "🕑 Scheduling runs daily at 2 PM",
            "📧 Email notification sent after scheduling",
            "⚠️ Unpaid fines block new bookings",
          ].map(t => <Chip key={t} label={t} size="small" sx={{ bgcolor: "transparent", fontSize: 12 }} />)}
        </Stack>
      </Paper>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {services.map(s => {
          const active = selected === s.id;
          return (
            <Grid item xs={12} sm={6} key={s.id}>
              <Paper
                onClick={() => setSelected(s.id)}
                elevation={active ? 4 : 1}
                sx={{
                  p: 2.5, borderRadius: 3, cursor: "pointer",
                  border: active ? `2.5px solid ${s.color}` : "2px solid #eee",
                  transition: "all 0.2s",
                  background: active ? s.color + "0a" : "#fff",
                  "&:hover": { border: `2px solid ${s.color}80`, transform: "translateY(-2px)" },
                  position: "relative", overflow: "hidden",
                }}
              >
                {active && (
                  <Box sx={{ position: "absolute", top: 10, right: 10 }}>
                    <Chip label="Selected" size="small" sx={{ bgcolor: s.color, color: "white", fontWeight: 700, fontSize: 11 }} />
                  </Box>
                )}
                <Box sx={{ color: s.color, mb: 1.5 }}>{s.icon}</Box>
                <Typography sx={{ fontWeight: 700, fontSize: 15, color: "#1e3c72" }}>{s.label}</Typography>
                <Typography sx={{ fontSize: 13, color: "text.secondary", mb: 1 }}>{s.desc}</Typography>
                <Chip label={`⏱ ${s.duration}`} size="small" sx={{ bgcolor: s.color + "15", color: s.color, fontWeight: 600, fontSize: 11 }} />
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          variant="contained" size="large"
          onClick={handleBook}
          disabled={!selected || loading}
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <EventAvailableIcon />}
          sx={{
            background: "linear-gradient(135deg, #1e3c72, #2a5298)",
            borderRadius: 2, px: 4, fontWeight: 700,
            "&:hover": { background: "linear-gradient(135deg, #16305c, #1e3c72)" },
          }}
        >
          {loading ? "Booking..." : "Confirm Booking"}
        </Button>
        <Button variant="outlined" size="large" onClick={() => navigate("/student/dashboard")} sx={{ borderRadius: 2 }}>
          Cancel
        </Button>
      </Stack>
    </Box>
  );
}