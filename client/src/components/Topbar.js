import {
  AppBar, Toolbar, Typography, Box, Button, Avatar, Chip, IconButton, useMediaQuery, useTheme
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import NotificationBell from "./NotificationBell";

function Topbar({ onMenuClick }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const isAdmin = user?.role === "admin";

  const handleLogout = () => {
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: "rgba(255,255,255,0.95)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(0,0,0,0.06)",
        zIndex: (theme) => theme.zIndex.drawer - 1,
      }}
    >
      <Toolbar sx={{ minHeight: { xs: 54, sm: 58 }, px: { xs: 1.5, sm: 3 }, gap: { xs: 1, sm: 2 } }}>

        {/* Hamburger — mobile/tablet only */}
        {isMobile && (
          <IconButton
            onClick={onMenuClick}
            sx={{ color: "#1a2340", mr: 0.5, p: 1 }}
            aria-label="open menu"
          >
            <MenuIcon />
          </IconButton>
        )}

        {/* Page context */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{
            fontWeight: 700, fontSize: { xs: 13, sm: 15 }, color: "#1a2340",
            letterSpacing: 0.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {isAdmin ? "Admin Control Panel" : "Student Portal"}
          </Typography>
          <Typography sx={{ fontSize: { xs: 10, sm: 11 }, color: "#888", display: { xs: "none", sm: "block" } }}>
            Smart Student Queue & Appointment System
          </Typography>
        </Box>

        {/* Role badge — hide on xs */}
        <Chip
          label={isAdmin ? "Administrator" : "Student"}
          size="small"
          sx={{
            fontWeight: 700, fontSize: 11,
            bgcolor: isAdmin ? "#fff0f0" : "#f0f4ff",
            color: isAdmin ? "#c62828" : "#2a5298",
            border: `1px solid ${isAdmin ? "#ffcdd2" : "#c5cae9"}`,
            display: { xs: "none", sm: "flex" },
          }}
        />

        {/* Notification Bell */}
        <NotificationBell role={user?.role} />

        {/* User info */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Avatar
            sx={{
              width: { xs: 30, sm: 34 }, height: { xs: 30, sm: 34 },
              background: "linear-gradient(135deg, #1e3c72, #2a5298)",
              fontSize: 13, fontWeight: 800,
              boxShadow: "0 2px 8px rgba(30,60,114,0.3)",
            }}
          >
            {user?.fullName?.charAt(0)?.toUpperCase() || "U"}
          </Avatar>
          <Box sx={{ display: { xs: "none", md: "block" } }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1a2340", lineHeight: 1.2 }}>
              {user?.fullName || "User"}
            </Typography>
            <Typography sx={{ fontSize: 11, color: "#888" }}>
              {user?.rollNo || user?.email?.split("@")[0] || ""}
            </Typography>
          </Box>
        </Box>

        {/* Divider */}
        <Box sx={{ width: "1px", height: 28, bgcolor: "#e0e0e0", display: { xs: "none", sm: "block" } }} />

        {/* Logout */}
        <Button
          variant="text"
          size="small"
          startIcon={<LogoutIcon sx={{ fontSize: 15 }} />}
          onClick={handleLogout}
          sx={{
            color: "#666", fontSize: { xs: 0, sm: 12 }, fontWeight: 600,
            borderRadius: 2, px: { xs: 0.5, sm: 1.5 }, minWidth: 0,
            "& .MuiButton-startIcon": { margin: { xs: 0, sm: undefined } },
            "&:hover": { bgcolor: "#fce4ec", color: "#c62828" },
          }}
        >
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>Logout</Box>
        </Button>
      </Toolbar>
    </AppBar>
  );
}

export default Topbar;
