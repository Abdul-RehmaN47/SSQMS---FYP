import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  Typography, Box, IconButton, useMediaQuery, useTheme
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ConfirmationNumberIcon from "@mui/icons-material/ConfirmationNumber";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ScheduleIcon from "@mui/icons-material/Schedule";
import BarChartIcon from "@mui/icons-material/BarChart";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import PeopleIcon from "@mui/icons-material/People";
import ForumIcon from "@mui/icons-material/Forum";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import ListAltIcon from "@mui/icons-material/ListAlt";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import CloseIcon from "@mui/icons-material/Close";

const DRAWER_WIDTH = 240;
const SIDEBAR_BG = "linear-gradient(160deg, #0f1f45 0%, #1a3468 60%, #1e3c72 100%)";

function Sidebar({ role, mobileOpen, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const isActive = (path) => location.pathname === path;

  const studentMenu = [
    { text: "Dashboard", path: "/student/dashboard", icon: <DashboardIcon sx={{ fontSize: 19 }} /> },
    { text: "Book Appointment", path: "/student/book", icon: <EventAvailableIcon sx={{ fontSize: 19 }} /> },
    { text: "My Tickets", path: "/student/my-tickets", icon: <ConfirmationNumberIcon sx={{ fontSize: 19 }} /> },
    { text: "Custom Appointments", path: "/student/custom-appointments", icon: <ScheduleIcon sx={{ fontSize: 19 }} /> },
    { text: "My Fines", path: "/student/fines", icon: <ReceiptLongIcon sx={{ fontSize: 19 }} /> },
    { text: "My Complaints", path: "/student/complaints", icon: <ForumIcon sx={{ fontSize: 19 }} /> },
    { text: "My Profile", path: "/student/profile", icon: <AccountCircleIcon sx={{ fontSize: 19 }} /> },
  ];

  const adminMenu = [
    { section: "Overview" },
    { text: "Dashboard", path: "/admin/dashboard", icon: <DashboardIcon sx={{ fontSize: 19 }} /> },
    { text: "Analytics", path: "/admin/analytics", icon: <BarChartIcon sx={{ fontSize: 19 }} /> },
    { section: "Queue" },
    { text: "Daily Schedule", path: "/admin/schedule", icon: <ScheduleIcon sx={{ fontSize: 19 }} /> },
    { text: "All Tickets", path: "/admin/tickets", icon: <ListAltIcon sx={{ fontSize: 19 }} /> },
    { section: "Financial" },
    { text: "Fine Management", path: "/admin/fines", icon: <AccountBalanceIcon sx={{ fontSize: 19 }} /> },
    { section: "Support" },
    { text: "Complaints", path: "/admin/complaints", icon: <ReportProblemIcon sx={{ fontSize: 19 }} /> },
    { section: "System" },
    { text: "Students", path: "/admin/students", icon: <PeopleIcon sx={{ fontSize: 19 }} /> },
    { text: "Custom Appointments", path: "/admin/custom-appointments", icon: <ScheduleIcon sx={{ fontSize: 19 }} /> },
    { text: "My Profile", path: "/admin/profile", icon: <AccountCircleIcon sx={{ fontSize: 19 }} /> },
  ];

  const menu = role === "admin" ? adminMenu : studentMenu;

  const handleNav = (path) => {
    navigate(path);
    if (isMobile) onClose();
  };

  const drawerContent = (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", background: SIDEBAR_BG }}>
      {/* Logo area */}
      <Box sx={{ px: 2.5, pt: 3, pb: 2.5 }}>
        {/* Close button for mobile */}
        {isMobile && (
          <Box sx={{ display: "flex", justifyContent: "flex-end", mb: 1 }}>
            <IconButton onClick={onClose} sx={{ color: "rgba(255,255,255,0.6)", p: 0.5 }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
        )}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, mb: 0.5 }}>
          <Box sx={{
            width: 36, height: 36, borderRadius: "10px",
            background: "linear-gradient(135deg, #4f8ef7 0%, #a78bfa 100%)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, boxShadow: "0 4px 12px rgba(79,142,247,0.4)",
          }}>
            🎓
          </Box>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 14, color: "white", lineHeight: 1.2, letterSpacing: 0.2 }}>
              Smart Queue
            </Typography>
            <Typography sx={{ fontSize: 10.5, color: "rgba(255,255,255,0.45)", letterSpacing: 0.3 }}>
              {role === "admin" ? "Admin Panel" : "Student Portal"}
            </Typography>
          </Box>
        </Box>

        {/* Role pill */}
        <Box sx={{
          mt: 1.8, px: 1.5, py: 0.5, borderRadius: "20px",
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.1)",
          backdropFilter: "blur(8px)",
          display: "inline-flex", alignItems: "center", gap: 0.8,
        }}>
          <Box sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: role === "admin" ? "#f87171" : "#4ade80" }} />
          <Typography sx={{ fontSize: 11, color: "rgba(255,255,255,0.7)", fontWeight: 600 }}>
            {role === "admin" ? "Administrator" : "Student"}
          </Typography>
        </Box>
      </Box>

      {/* Separator */}
      <Box sx={{ mx: 2, mb: 1, height: "1px", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent)" }} />

      {/* Menu */}
      <List sx={{ px: 1.5, py: 0.5, flex: 1, overflowY: "auto" }}>
        {menu.map((item, idx) => {
          if (item.section) {
            return (
              <Typography key={`section-${idx}`} sx={{
                px: 1.5, pt: 2, pb: 0.8,
                fontSize: 9.5, fontWeight: 800,
                color: "rgba(255,255,255,0.35)",
                textTransform: "uppercase", letterSpacing: 1.4,
              }}>
                {item.section}
              </Typography>
            );
          }

          const active = isActive(item.path);
          return (
            <ListItemButton
              key={item.text}
              onClick={() => handleNav(item.path)}
              sx={{
                borderRadius: "12px", mb: 0.4, px: 1.5, py: 0.9,
                position: "relative", overflow: "hidden",
                transition: "all 0.2s cubic-bezier(.4,0,.2,1)",
                background: active
                  ? "linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.1) 100%)"
                  : "transparent",
                backdropFilter: active ? "blur(10px)" : "none",
                border: active ? "1px solid rgba(255,255,255,0.15)" : "1px solid transparent",
                boxShadow: active ? "0 4px 15px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.15)" : "none",
                "&:hover": {
                  background: "rgba(255,255,255,0.1)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  transform: "translateX(3px)",
                },
              }}
            >
              {active && (
                <Box sx={{
                  position: "absolute", left: 0, top: "50%", transform: "translateY(-50%)",
                  width: 3, height: "60%", borderRadius: "0 3px 3px 0",
                  background: "linear-gradient(180deg, #4f8ef7, #a78bfa)",
                  boxShadow: "0 0 8px rgba(79,142,247,0.6)",
                }} />
              )}
              <ListItemIcon sx={{ color: "white", minWidth: 36, opacity: active ? 1 : 0.6 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                primaryTypographyProps={{
                  sx: {
                    fontWeight: active ? 700 : 500, fontSize: 13,
                    color: active ? "white" : "rgba(255,255,255,0.75)",
                    letterSpacing: 0.1,
                  },
                }}
              />
            </ListItemButton>
          );
        })}
      </List>

      {/* Bottom version tag */}
      <Box sx={{ px: 2.5, py: 2 }}>
        <Typography sx={{ fontSize: 10, color: "rgba(255,255,255,0.2)", textAlign: "center" }}>
          Smart Queue v2.0
        </Typography>
      </Box>
    </Box>
  );

  return (
    <>
      {/* Mobile/Tablet: temporary drawer */}
      {isMobile ? (
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={onClose}
          ModalProps={{ keepMounted: true }}
          sx={{
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              border: "none",
              boxShadow: "4px 0 24px rgba(0,0,0,0.35)",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      ) : (
        /* Desktop: permanent drawer */
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              background: SIDEBAR_BG,
              borderRight: "none",
              boxShadow: "4px 0 24px rgba(0,0,0,0.25)",
              overflowX: "hidden",
            },
          }}
        >
          {drawerContent}
        </Drawer>
      )}
    </>
  );
}

export default Sidebar;
