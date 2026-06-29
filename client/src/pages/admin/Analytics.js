// import { useState, useEffect } from "react";
// import {
//   Box, Typography, Grid, Paper, CircularProgress, Alert, Stack, Button
// } from "@mui/material";
// import {
//   BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
//   PieChart, Pie, Cell, LineChart, Line, Legend
// } from "recharts";
// import { getAnalytics } from "../../services/ticketService";
// import { getFineStats } from "../../services/fineService";
// import { getComplaintStats } from "../../services/complaintService";
// import RefreshIcon from "@mui/icons-material/Refresh";
// import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
// import TrendingUpIcon from "@mui/icons-material/TrendingUp";
// import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
// import ReportProblemIcon from "@mui/icons-material/ReportProblem";

// const COLORS = ["#4f8ef7", "#34d399", "#f97316", "#f43f5e", "#a78bfa", "#06b6d4"];
// const STATUS_COLORS = {
//   pending: "#f97316", scheduled: "#4f8ef7", completed: "#34d399",
//   late: "#fbbf24", incomplete: "#f43f5e", cancelled: "#94a3b8",
// };

// const StatCard = ({ title, value, sub, icon, color = "#2a5298" }) => (
//   <Paper elevation={0} sx={{
//     p: 2.5, borderRadius: 3,
//     border: `1px solid ${color}20`,
//     background: `linear-gradient(135deg, ${color}0d 0%, #fff 100%)`,
//   }}>
//     <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
//       <Box>
//         <Typography sx={{ fontSize: 11, color: "text.secondary", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.9, mb: 0.8 }}>
//           {title}
//         </Typography>
//         <Typography variant="h4" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>
//           {value ?? "—"}
//         </Typography>
//         {sub && <Typography sx={{ fontSize: 12, color: "#999", mt: 0.5 }}>{sub}</Typography>}
//       </Box>
//       <Box sx={{
//         width: 42, height: 42, borderRadius: "12px",
//         bgcolor: color + "15",
//         display: "flex", alignItems: "center", justifyContent: "center",
//         color, flexShrink: 0,
//       }}>
//         {icon}
//       </Box>
//     </Stack>
//   </Paper>
// );

// const ChartCard = ({ title, subtitle, children }) => (
//   <Paper elevation={0} sx={{
//     p: 2.5, borderRadius: 3,
//     border: "1px solid #f0f0f8",
//     height: "100%",
//     background: "#fff",
//   }}>
//     <Box sx={{ mb: 2 }}>
//       <Typography sx={{ fontWeight: 700, fontSize: 14, color: "#1a2340" }}>{title}</Typography>
//       {subtitle && <Typography sx={{ fontSize: 12, color: "#999", mt: 0.2 }}>{subtitle}</Typography>}
//     </Box>
//     {children}
//   </Paper>
// );

// // Custom label for pie charts — shows only inside when space allows
// const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, name, value }) => {
//   if (value === 0) return null;
//   const RADIAN = Math.PI / 180;
//   const radius = outerRadius + 22;
//   const x = cx + radius * Math.cos(-midAngle * RADIAN);
//   const y = cy + radius * Math.sin(-midAngle * RADIAN);
//   return (
//     <text x={x} y={y} fill="#555" textAnchor={x > cx ? "start" : "end"} dominantBaseline="central" fontSize={11} fontWeight={600}>
//       {`${name} (${value})`}
//     </text>
//   );
// };

// export default function Analytics() {
//   const [analytics, setAnalytics] = useState(null);
//   const [fineStats, setFineStats] = useState(null);
//   const [complaintStats, setComplaintStats] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   const fetchAll = async () => {
//     try {
//       setLoading(true); setError("");
//       const [a, f, c] = await Promise.all([getAnalytics(), getFineStats(), getComplaintStats()]);
//       setAnalytics(a); setFineStats(f); setComplaintStats(c);
//     } catch (e) { setError("Failed to load analytics data."); }
//     finally { setLoading(false); }
//   };

//   useEffect(() => { fetchAll(); }, []);

//   if (loading) return <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}><CircularProgress /></Box>;
//   if (error) return <Alert severity="error" sx={{ borderRadius: 3 }}>{error}</Alert>;

//   const serviceData = (analytics?.serviceBreakdown || []).map(s => ({
//     name: (s._id || "unknown").replace(/_/g, " "),
//     Tickets: s.count,
//   }));

//   const statusData = (analytics?.statusBreakdown || [])
//     .filter(s => s.count > 0)
//     .map(s => ({ name: s._id || "unknown", value: s.count }));

//   const last7 = (analytics?.last7Days || []).map(d => ({
//     date: (d._id || "").slice(5),
//     Tickets: d.count,
//   }));

//   const fineChartData = [
//     { name: "Unpaid", value: fineStats?.unpaidFines || 0 },
//     { name: "Paid", value: fineStats?.paidFines || 0 },
//   ].filter(d => d.value > 0);

//   const complaintChartData = [
//     { name: "Open", value: complaintStats?.open || 0 },
//     { name: "In Review", value: complaintStats?.inReview || 0 },
//     { name: "Resolved", value: complaintStats?.resolved || 0 },
//     { name: "Rejected", value: complaintStats?.rejected || 0 },
//   ].filter(d => d.value > 0);

//   return (
//     <Box>
//       {/* Header */}
//       <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
//         <Box>
//           <Typography variant="h5" sx={{ fontWeight: 800, color: "#1a2340" }}>Analytics & Reports</Typography>
//           <Typography sx={{ color: "#999", fontSize: 13 }}>System-wide statistics and performance overview</Typography>
//         </Box>
//         <Button
//           variant="outlined" startIcon={<RefreshIcon />} onClick={fetchAll}
//           sx={{ borderRadius: 2.5, borderColor: "#e0e0e0", color: "#555", "&:hover": { borderColor: "#2a5298", color: "#2a5298" } }}
//         >
//           Refresh
//         </Button>
//       </Stack>

//       {/* ── Stat Cards ─────────────────────────────────────────────── */}
//       <Grid container spacing={2} sx={{ mb: 3 }}>
//         <Grid item xs={6} md={3}>
//           <StatCard title="Total Tickets" value={analytics?.overview?.totalTickets} icon={<ConfirmationNumberIcon />} color="#4f8ef7" sub={`${analytics?.overview?.todayTotal || 0} today`} />
//         </Grid>
//         <Grid item xs={6} md={3}>
//           <StatCard title="Today Completed" value={analytics?.overview?.todayCompleted} icon={<TrendingUpIcon />} color="#34d399" sub={`${analytics?.overview?.todayPending || 0} pending`} />
//         </Grid>
//         <Grid item xs={6} md={3}>
//           <StatCard title="Total Fines" value={fineStats?.totalFines} icon={<AccountBalanceIcon />} color="#f97316" sub={`Rs. ${fineStats?.unpaidAmount || 0} unpaid`} />
//         </Grid>
//         <Grid item xs={6} md={3}>
//           <StatCard title="Open Complaints" value={complaintStats?.open} icon={<ReportProblemIcon />} color="#f43f5e" sub={`${complaintStats?.resolved || 0} resolved`} />
//         </Grid>
//       </Grid>

//       {/* ── Row 1: 7-day line chart ─────────────────────────────────── */}
//       <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
//         <Grid item xs={12}>
//           <ChartCard title="Ticket Activity — Last 7 Days" subtitle="Daily booking trend">
//             <Box sx={{ height: 210 }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <LineChart data={last7} margin={{ top: 5, right: 20, left: 0, bottom: 0 }}>
//                   <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
//                   <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#888" }} />
//                   <YAxis tick={{ fontSize: 12, fill: "#888" }} allowDecimals={false} width={30} />
//                   <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #eee", fontSize: 13 }} />
//                   <Line type="monotone" dataKey="Tickets" stroke="#4f8ef7" strokeWidth={2.5} dot={{ r: 4, fill: "#4f8ef7" }} activeDot={{ r: 6 }} />
//                 </LineChart>
//               </ResponsiveContainer>
//             </Box>
//           </ChartCard>
//         </Grid>
//       </Grid>

//       {/* ── Row 2: Status Pie + Service Bar ────────────────────────── */}
//       <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
//         {/* Status Pie — fixed spacing */}
//         <Grid item xs={12} md={5}>
//           <ChartCard title="Ticket Status Breakdown" subtitle="All-time distribution">
//             <Box sx={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <PieChart margin={{ top: 20, right: 30, left: 30, bottom: 20 }}>
//                   <Pie
//                     data={statusData}
//                     cx="50%"
//                     cy="50%"
//                     outerRadius={90}
//                     dataKey="value"
//                     labelLine={{ stroke: "#ccc", strokeWidth: 1 }}
//                     label={renderCustomLabel}
//                   >
//                     {statusData.map((entry, i) => (
//                       <Cell key={i} fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]} />
//                     ))}
//                   </Pie>
//                   <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #eee", fontSize: 13 }} />
//                   <Legend
//                     wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
//                     formatter={(value) => <span style={{ color: "#555", fontWeight: 600 }}>{value}</span>}
//                   />
//                 </PieChart>
//               </ResponsiveContainer>
//             </Box>
//           </ChartCard>
//         </Grid>

//         {/* Service Bar */}
//         <Grid item xs={12} md={7}>
//           <ChartCard title="Tickets by Service Type" subtitle="Which services are most requested">
//             <Box sx={{ height: 280 }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <BarChart data={serviceData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
//                   <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
//                   <XAxis type="number" tick={{ fontSize: 12, fill: "#888" }} allowDecimals={false} />
//                   <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: "#555" }} width={130} />
//                   <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #eee", fontSize: 13 }} />
//                   <Bar dataKey="Tickets" radius={[0, 6, 6, 0]}>
//                     {serviceData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
//                   </Bar>
//                 </BarChart>
//               </ResponsiveContainer>
//             </Box>
//           </ChartCard>
//         </Grid>
//       </Grid>

//       {/* ── Row 3: Fine Pie + Complaint Pie ────────────────────────── */}
//       <Grid container spacing={2.5}>
//         {/* Fine Pie */}
//         <Grid item xs={12} md={5}>
//           <ChartCard title="Fine Collection Status" subtitle="Paid vs outstanding fines">
//             <Box sx={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <PieChart margin={{ top: 10, right: 30, left: 30, bottom: 10 }}>
//                   <Pie
//                     data={fineChartData}
//                     cx="50%"
//                     cy="50%"
//                     outerRadius={85}
//                     innerRadius={40}
//                     dataKey="value"
//                     paddingAngle={4}
//                     label={({ name, value }) => `${name}: ${value}`}
//                     labelLine={true}
//                   >
//                     <Cell fill="#f43f5e" />
//                     <Cell fill="#34d399" />
//                   </Pie>
//                   <Tooltip
//                     contentStyle={{ borderRadius: 10, border: "1px solid #eee", fontSize: 13 }}
//                     formatter={(v, n) => [`${v} fines`, n]}
//                   />
//                   <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
//                 </PieChart>
//               </ResponsiveContainer>
//             </Box>

//             {/* Fine amount summary */}
//             <Stack direction="row" spacing={3} sx={{ mt: 1, px: 1 }}>
//               <Box sx={{ flex: 1, textAlign: "center", p: 1.5, bgcolor: "#fef2f2", borderRadius: 2 }}>
//                 <Typography sx={{ fontSize: 11, color: "#888" }}>Pending</Typography>
//                 <Typography sx={{ fontWeight: 800, color: "#f43f5e", fontSize: 16 }}>Rs. {fineStats?.unpaidAmount || 0}</Typography>
//               </Box>
//               <Box sx={{ flex: 1, textAlign: "center", p: 1.5, bgcolor: "#f0fdf4", borderRadius: 2 }}>
//                 <Typography sx={{ fontSize: 11, color: "#888" }}>Collected</Typography>
//                 <Typography sx={{ fontWeight: 800, color: "#34d399", fontSize: 16 }}>Rs. {fineStats?.collectedAmount || 0}</Typography>
//               </Box>
//             </Stack>
//           </ChartCard>
//         </Grid>

//         {/* Complaint Pie */}
//         <Grid item xs={12} md={7}>
//           <ChartCard title="Complaints Overview" subtitle="Current status of all complaints">
//             <Box sx={{ height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
//               <ResponsiveContainer width="100%" height="100%">
//                 <PieChart margin={{ top: 10, right: 30, left: 30, bottom: 10 }}>
//                   <Pie
//                     data={complaintChartData}
//                     cx="50%"
//                     cy="50%"
//                     outerRadius={85}
//                     dataKey="value"
//                     labelLine={true}
//                     label={({ name, value }) => `${name}: ${value}`}
//                   >
//                     {complaintChartData.map((_, i) => <Cell key={i} fill={["#4f8ef7", "#f97316", "#34d399", "#f43f5e"][i % 4]} />)}
//                   </Pie>
//                   <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #eee", fontSize: 13 }} />
//                   <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
//                 </PieChart>
//               </ResponsiveContainer>
//             </Box>

//             {/* Complaint summary pills */}
//             <Stack direction="row" spacing={1.5} flexWrap="wrap" sx={{ mt: 1 }}>
//               {[
//                 { label: "Open", value: complaintStats?.open, color: "#4f8ef7" },
//                 { label: "In Review", value: complaintStats?.inReview, color: "#f97316" },
//                 { label: "Resolved", value: complaintStats?.resolved, color: "#34d399" },
//                 { label: "High Priority", value: complaintStats?.highPriority, color: "#f43f5e" },
//               ].map(s => (
//                 <Box key={s.label} sx={{ textAlign: "center", px: 1.5, py: 0.8, borderRadius: 2, bgcolor: s.color + "12", flex: 1 }}>
//                   <Typography sx={{ fontWeight: 800, fontSize: 18, color: s.color }}>{s.value ?? 0}</Typography>
//                   <Typography sx={{ fontSize: 11, color: "#888" }}>{s.label}</Typography>
//                 </Box>
//               ))}
//             </Stack>
//           </ChartCard>
//         </Grid>
//       </Grid>
//     </Box>
//   );
// }


import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, CircularProgress, Alert, Stack, Button, Divider,
} from "@mui/material";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";
import { getAnalytics } from "../../services/ticketService";
import { getFineStats } from "../../services/fineService";
import { getComplaintStats } from "../../services/complaintService";
import RefreshIcon from "@mui/icons-material/Refresh";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";

/* ─── Design Tokens ────────────────────────────────────────────────────────── */
const COLORS = ["#4f8ef7", "#34d399", "#f97316", "#f43f5e", "#a78bfa", "#06b6d4"];
const STATUS_COLORS = {
  pending: "#f97316",
  scheduled: "#4f8ef7",
  completed: "#34d399",
  late: "#fbbf24",
  incomplete: "#f43f5e",
  cancelled: "#94a3b8",
};
const FINE_COLORS = ["#f43f5e", "#34d399"];
const COMPLAINT_COLORS = ["#4f8ef7", "#f97316", "#34d399", "#f43f5e"];

/* ─── Tooltip shared style ──────────────────────────────────────────────────── */
const tooltipStyle = {
  contentStyle: {
    borderRadius: 10,
    border: "1px solid #e8eaf0",
    boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
    fontSize: 12,
    fontWeight: 600,
  },
};

/* ─── Stat Card ─────────────────────────────────────────────────────────────── */
const StatCard = ({ title, value, sub, icon, color = "#2a5298" }) => (
  <Paper
    elevation={0}
    sx={{
      p: 2.5,
      borderRadius: "16px",
      border: "1px solid #f0f2f8",
      background: "#fff",
      position: "relative",
      overflow: "hidden",
      height: "100%",
      "&::before": {
        content: '""',
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "3px",
        background: color,
        borderRadius: "16px 16px 0 0",
      },
    }}
  >
    <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={1}>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 10,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: 1.1,
            color: "#9aa0b4",
            mb: 1,
          }}
        >
          {title}
        </Typography>
        <Typography
          sx={{ fontSize: 28, fontWeight: 800, color: "#1a2340", lineHeight: 1, mb: 0.5 }}
        >
          {value ?? "—"}
        </Typography>
        {sub && (
          <Typography sx={{ fontSize: 11, color: "#aab0c0", fontWeight: 500 }}>{sub}</Typography>
        )}
      </Box>
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: "12px",
          background: `${color}18`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color,
          flexShrink: 0,
          "& svg": { fontSize: 22 },
        }}
      >
        {icon}
      </Box>
    </Stack>
  </Paper>
);

/* ─── Chart Card ────────────────────────────────────────────────────────────── */
const ChartCard = ({ title, subtitle, children, action }) => (
  <Paper
    elevation={0}
    sx={{
      borderRadius: "16px",
      border: "1px solid #f0f2f8",
      background: "#fff",
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
    }}
  >
    <Box
      sx={{
        px: 2.5,
        pt: 2.5,
        pb: 1.5,
        borderBottom: "1px solid #f5f5fb",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
      }}
    >
      <Box>
        <Typography sx={{ fontWeight: 700, fontSize: 14, color: "#1a2340", lineHeight: 1.3 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 12, color: "#aab0c0", mt: 0.3, fontWeight: 500 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {action && action}
    </Box>
    <Box sx={{ p: 2.5, flex: 1, display: "flex", flexDirection: "column" }}>{children}</Box>
  </Paper>
);

/* ─── Custom Pie Label ───────────────────────────────────────────────────────── */
const renderPieLabel = ({ cx, cy, midAngle, outerRadius, name, value }) => {
  if (!value) return null;
  const RADIAN = Math.PI / 180;
  const r = outerRadius + 26;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="#888"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
    >
      {`${name} (${value})`}
    </text>
  );
};

/* ─── Summary Pill ───────────────────────────────────────────────────────────── */
const SummaryPill = ({ label, value, color }) => (
  <Box
    sx={{
      flex: 1,
      minWidth: 70,
      textAlign: "center",
      px: 1,
      py: 1,
      borderRadius: "10px",
      background: `${color}12`,
      border: `1px solid ${color}22`,
    }}
  >
    <Typography sx={{ fontWeight: 800, fontSize: 17, color, lineHeight: 1 }}>{value ?? 0}</Typography>
    <Typography sx={{ fontSize: 10, color: "#aab0c0", mt: 0.3, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>
      {label}
    </Typography>
  </Box>
);

/* ─── Main Component ─────────────────────────────────────────────────────────── */
export default function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [fineStats, setFineStats] = useState(null);
  const [complaintStats, setComplaintStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAll = async () => {
    try {
      setLoading(true);
      setError("");
      const [a, f, c] = await Promise.all([getAnalytics(), getFineStats(), getComplaintStats()]);
      setAnalytics(a);
      setFineStats(f);
      setComplaintStats(c);
    } catch {
      setError("Failed to load analytics data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  if (loading)
    return (
      <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", py: 12 }}>
        <CircularProgress size={40} thickness={4} />
      </Box>
    );

  if (error)
    return (
      <Alert severity="error" sx={{ borderRadius: "12px", fontSize: 13 }}>
        {error}
      </Alert>
    );

  /* ── Data transforms ── */
  const serviceData = (analytics?.serviceBreakdown || []).map((s) => ({
    name: (s._id || "unknown").replace(/_/g, " "),
    Tickets: s.count,
  }));

  const statusData = (analytics?.statusBreakdown || [])
    .filter((s) => s.count > 0)
    .map((s) => ({ name: s._id || "unknown", value: s.count }));

  const last7 = (analytics?.last7Days || []).map((d) => ({
    date: (d._id || "").slice(5),
    Tickets: d.count,
  }));

  const fineChartData = [
    { name: "Unpaid", value: fineStats?.unpaidFines || 0 },
    { name: "Paid", value: fineStats?.paidFines || 0 },
  ].filter((d) => d.value > 0);

  const complaintChartData = [
    { name: "Open", value: complaintStats?.open || 0 },
    { name: "In Review", value: complaintStats?.inReview || 0 },
    { name: "Resolved", value: complaintStats?.resolved || 0 },
    { name: "Rejected", value: complaintStats?.rejected || 0 },
  ].filter((d) => d.value > 0);

  return (
    <Box sx={{ width: "100%", maxWidth: 1400, mx: "auto", overflow: "hidden" }}>

      {/* ── Page Header ────────────────────────────────────────────── */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ mb: 3.5 }}
      >
        <Box>
          <Typography
            sx={{ fontSize: 22, fontWeight: 800, color: "#1a2340", letterSpacing: -0.3 }}
          >
            Analytics & Reports
          </Typography>
          <Typography sx={{ color: "#aab0c0", fontSize: 13, mt: 0.3, fontWeight: 500 }}>
            System-wide statistics and performance overview
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon sx={{ fontSize: 16 }} />}
          onClick={fetchAll}
          size="small"
          sx={{
            borderRadius: "10px",
            borderColor: "#e8eaf0",
            color: "#6b7280",
            fontSize: 13,
            fontWeight: 600,
            px: 2,
            py: 0.8,
            textTransform: "none",
            "&:hover": { borderColor: "#4f8ef7", color: "#4f8ef7", background: "#f0f6ff" },
          }}
        >
          Refresh
        </Button>
      </Stack>

      {/* ── Stat Cards ─────────────────────────────────────────────── */}
      <Box sx={{ display: "flex", gap: 2, mb: 5, flexWrap: "wrap" }}>
        {[
          {
            title: "Total Tickets",
            value: analytics?.overview?.totalTickets,
            icon: <ConfirmationNumberIcon />,
            color: "#4f8ef7",
            sub: `${analytics?.overview?.todayTotal || 0} created today`,
          },
          {
            title: "Today Completed",
            value: analytics?.overview?.todayCompleted,
            icon: <TrendingUpIcon />,
            color: "#34d399",
            sub: `${analytics?.overview?.todayPending || 0} still pending`,
          },
          {
            title: "Total Fines",
            value: fineStats?.totalFines,
            icon: <AccountBalanceIcon />,
            color: "#f97316",
            sub: `Rs. ${fineStats?.unpaidAmount || 0} unpaid`,
          },
          {
            title: "Open Complaints",
            value: complaintStats?.open,
            icon: <ReportProblemIcon />,
            color: "#f43f5e",
            sub: `${complaintStats?.resolved || 0} resolved`,
          },
        ].map((card) => (
          <Box key={card.title} sx={{ flex: "1 1 180px", minWidth: 0 }}>
            <StatCard {...card} />
          </Box>
        ))}
      </Box>

      {/* ── 7-Day Line Chart ───────────────────────────────────────── */}
      <Box sx={{ mb: 3, mt: 5 }}>
        <ChartCard
          title="Ticket Activity — Last 7 Days"
          subtitle="Daily booking trend"
        >
          <Box sx={{ width: "100%", height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={last7} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "#aab0c0", fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#aab0c0", fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  width={28}
                />
                <Tooltip {...tooltipStyle} />
                <Line
                  type="monotone"
                  dataKey="Tickets"
                  stroke="#4f8ef7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#fff", stroke: "#4f8ef7", strokeWidth: 2.5 }}
                  activeDot={{ r: 6, fill: "#4f8ef7" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </ChartCard>
      </Box>

      {/* ── Status Pie + Service Bar ───────────────────────────────── */}
      <Box sx={{ display: "flex", gap: 2.5, mb: 3, alignItems: "stretch" }}>
        {/* Status Breakdown Pie — no overflow:hidden on Paper so labels aren't clipped */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex" }}>
          <ChartCard title="Ticket Status Breakdown" subtitle="All-time distribution">
            {/* Extra horizontal padding so outside-pie labels have room */}
            <Box sx={{ width: "100%", height: 320, px: 3 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 20, right: 40, bottom: 20, left: 40 }}>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="46%"
                    outerRadius={85}
                    dataKey="value"
                    labelLine={{ stroke: "#dde0ee", strokeWidth: 1 }}
                    label={renderPieLabel}
                  >
                    {statusData.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{ fontSize: 11, fontWeight: 600, paddingTop: 4 }}
                    formatter={(v) => <span style={{ color: "#6b7280" }}>{v}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </ChartCard>
        </Box>

        {/* Tickets by Service Type */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex" }}>
          <ChartCard title="Tickets by Service Type" subtitle="Most requested services">
            <Box sx={{ width: "100%", height: 320 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={serviceData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 0, bottom: 4 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#aab0c0", fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fontSize: 11, fill: "#5a6380", fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    width={120}
                  />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="Tickets" radius={[0, 6, 6, 0]} maxBarSize={22}>
                    {serviceData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </ChartCard>
        </Box>
      </Box>

      {/* ── Fine Pie + Complaint Pie ───────────────────────────────── */}
      <Box sx={{ display: "flex", gap: 2.5, alignItems: "stretch" }}>
        {/* Fine Collection Status */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex" }}>
          <ChartCard title="Fine Collection Status" subtitle="Paid vs outstanding fines">
            <Box sx={{ width: "100%", height: 220, px: 2 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                  <Pie
                    data={fineChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={38}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={{ stroke: "#dde0ee", strokeWidth: 1 }}
                  >
                    {fineChartData.map((_, i) => (
                      <Cell key={i} fill={FINE_COLORS[i % FINE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v} fines`, n]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
                </PieChart>
              </ResponsiveContainer>
            </Box>

            <Divider sx={{ my: 1.5, borderColor: "#f5f5fb" }} />
            <Stack direction="row" spacing={1.5}>
              <Box sx={{ flex: 1, textAlign: "center", py: 1.5, px: 1, borderRadius: "10px", background: "#fff1f2", border: "1px solid #ffe4e6" }}>
                <Typography sx={{ fontSize: 10, color: "#aab0c0", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8 }}>Pending</Typography>
                <Typography sx={{ fontWeight: 800, color: "#f43f5e", fontSize: 17, mt: 0.3 }}>Rs. {fineStats?.unpaidAmount || 0}</Typography>
              </Box>
              <Box sx={{ flex: 1, textAlign: "center", py: 1.5, px: 1, borderRadius: "10px", background: "#f0fdf4", border: "1px solid #dcfce7" }}>
                <Typography sx={{ fontSize: 10, color: "#aab0c0", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8 }}>Collected</Typography>
                <Typography sx={{ fontWeight: 800, color: "#34d399", fontSize: 17, mt: 0.3 }}>Rs. {fineStats?.collectedAmount || 0}</Typography>
              </Box>
            </Stack>
          </ChartCard>
        </Box>

        {/* Complaints Overview */}
        <Box sx={{ flex: 1, minWidth: 0, display: "flex" }}>
          <ChartCard title="Complaints Overview" subtitle="Current status of all complaints">
            <Box sx={{ width: "100%", height: 220, px: 2 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 10, right: 30, bottom: 10, left: 30 }}>
                  <Pie
                    data={complaintChartData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    labelLine={{ stroke: "#dde0ee", strokeWidth: 1 }}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {complaintChartData.map((_, i) => (
                      <Cell key={i} fill={COMPLAINT_COLORS[i % COMPLAINT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
                </PieChart>
              </ResponsiveContainer>
            </Box>

            <Divider sx={{ my: 1.5, borderColor: "#f5f5fb" }} />
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {[
                { label: "Open", value: complaintStats?.open, color: "#4f8ef7" },
                { label: "In Review", value: complaintStats?.inReview, color: "#f97316" },
                { label: "Resolved", value: complaintStats?.resolved, color: "#34d399" },
                { label: "High Priority", value: complaintStats?.highPriority, color: "#f43f5e" },
              ].map((s) => (
                <SummaryPill key={s.label} {...s} />
              ))}
            </Stack>
          </ChartCard>
        </Box>
      </Box>
    </Box>
  );
}