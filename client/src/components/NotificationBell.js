import { useState, useEffect } from "react";
import {
  IconButton, Badge, Popover, Box, Typography, List, ListItem,
  ListItemText, Button, Divider, Chip, CircularProgress
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from "../services/complaintService";
import { useNavigate } from "react-router-dom";

const typeColors = {
  ticket: "#2a5298",
  fine: "#c62828",
  complaint: "#e65100",
  schedule: "#2e7d32",
  system: "#555",
};

// Map student-side links to admin-side links when admin clicks notification
const adminLinkMap = {
  "/student/my-tickets": "/admin/tickets",
  "/student/fines": "/admin/fines",
  "/student/complaints": "/admin/complaints",
};

export default function NotificationBell({ role }) {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const data = await getMyNotifications();
      setNotifications(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleOpen = (e) => {
    setAnchor(e.currentTarget);
    fetchNotifications();
  };

  const handleClose = () => setAnchor(null);

  const handleClick = async (n) => {
    if (!n.isRead) {
      await markNotificationRead(n._id);
      fetchNotifications();
    }
    if (n.link) {
      // If admin, remap student links to admin links
      const resolvedLink = role === "admin" ? (adminLinkMap[n.link] || n.link) : n.link;
      navigate(resolvedLink);
      handleClose();
    }
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead();
    fetchNotifications();
  };

  const open = Boolean(anchor);

  return (
    <>
      <IconButton
        onClick={handleOpen}
        sx={{
          color: "#555",
          bgcolor: "transparent",
          border: "1px solid #e0e0e0",
          width: 36, height: 36,
          borderRadius: "10px",
          "&:hover": { bgcolor: "#f5f5f5" },
        }}
      >
        <Badge badgeContent={unread} color="error" sx={{ "& .MuiBadge-badge": { fontSize: 10, height: 16, minWidth: 16 } }}>
          <NotificationsIcon sx={{ fontSize: 19 }} />
        </Badge>
      </IconButton>

      <Popover
        open={open}
        anchorEl={anchor}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          sx: {
            width: 370, maxHeight: 500, borderRadius: 3,
            boxShadow: "0 12px 40px rgba(0,0,0,0.15)",
            border: "1px solid #eee",
            mt: 1,
          }
        }}
      >
        {/* Header */}
        <Box sx={{ px: 2.5, py: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 15, color: "#1a2340" }}>Notifications</Typography>
            {unread > 0 && (
              <Typography sx={{ fontSize: 12, color: "#888" }}>{unread} unread</Typography>
            )}
          </Box>
          {unread > 0 && (
            <Button
              size="small" onClick={handleReadAll}
              startIcon={<CheckCircleOutlineIcon sx={{ fontSize: 15 }} />}
              sx={{ fontSize: 12, color: "#2a5298", fontWeight: 600, borderRadius: 2 }}
            >
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
            <CircularProgress size={22} />
          </Box>
        ) : notifications.length === 0 ? (
          <Box sx={{ p: 4, textAlign: "center" }}>
            <NotificationsIcon sx={{ fontSize: 36, color: "#e0e0e0", mb: 1 }} />
            <Typography sx={{ color: "text.secondary", fontSize: 14 }}>No notifications yet</Typography>
          </Box>
        ) : (
          <List sx={{ p: 0, overflow: "auto", maxHeight: 380 }}>
            {notifications.map((n) => (
              <ListItem
                key={n._id}
                button
                onClick={() => handleClick(n)}
                sx={{
                  background: n.isRead ? "transparent" : "linear-gradient(135deg, #f0f4ff 0%, #f8f9ff 100%)",
                  borderBottom: "1px solid #f5f5f5",
                  py: 1.5, px: 2.5,
                  cursor: "pointer",
                  "&:hover": { bgcolor: "#f8f9ff" },
                  transition: "background 0.15s",
                  position: "relative",
                }}
              >
                {/* Unread dot */}
                {!n.isRead && (
                  <Box sx={{
                    position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)",
                    width: 6, height: 6, borderRadius: "50%",
                    bgcolor: typeColors[n.type] || "#2a5298",
                  }} />
                )}
                <ListItemText
                  primary={
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.3 }}>
                      <Typography sx={{ fontWeight: n.isRead ? 500 : 700, fontSize: 13, flex: 1, color: "#1a2340" }}>
                        {n.title}
                      </Typography>
                      <Chip
                        label={n.type}
                        size="small"
                        sx={{
                          fontSize: 9.5, height: 17, fontWeight: 700,
                          bgcolor: (typeColors[n.type] || "#555") + "18",
                          color: typeColors[n.type] || "#555",
                          textTransform: "capitalize",
                        }}
                      />
                    </Box>
                  }
                  secondary={
                    <Typography sx={{ fontSize: 12, color: "#888", lineHeight: 1.4 }}>
                      {n.message}
                    </Typography>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </Popover>
    </>
  );
}
