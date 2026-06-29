import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, TextField, Button, Avatar,
  Divider, Alert, CircularProgress, Chip, Grid
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import LockIcon from "@mui/icons-material/Lock";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { getMyProfile, updateMyProfile } from "../../services/profileService";

export default function AdminProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [form, setForm] = useState({ fullName: "" });
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmNew: "" });

  useEffect(() => {
    getMyProfile()
      .then((d) => { setProfile(d.user); setForm({ fullName: d.user.fullName }); })
      .catch(() => setMsg({ type: "error", text: "Failed to load profile" }))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      setMsg({ type: "", text: "" });
      const res = await updateMyProfile({ fullName: form.fullName });
      setProfile(res.user);
      setEditing(false);
      setMsg({ type: "success", text: "Profile updated!" });
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Update failed" });
    } finally { setSaving(false); }
  };

  const handlePwd = async () => {
    if (pwdForm.newPassword !== pwdForm.confirmNew) {
      return setMsg({ type: "error", text: "New passwords do not match" });
    }
    try {
      setSaving(true);
      setMsg({ type: "", text: "" });
      await updateMyProfile({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      setChangingPwd(false);
      setPwdForm({ currentPassword: "", newPassword: "", confirmNew: "" });
      setMsg({ type: "success", text: "Password changed!" });
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Failed" });
    } finally { setSaving(false); }
  };

  const getInitials = (name) => name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "A";

  if (loading) return <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72" }}>Admin Profile</Typography>
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>Manage your administrator account</Typography>
        </Box>
        <AdminPanelSettingsIcon sx={{ fontSize: 40, color: "#1e3c72", opacity: 0.18 }} />
      </Stack>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      {/* Header */}
      <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #eef2ff", mb: 3,
        background: "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)" }}>
        <Stack direction="row" spacing={2.5} alignItems="center">
          <Avatar sx={{
            width: 72, height: 72, fontSize: 28, fontWeight: 800,
            background: "rgba(255,255,255,0.15)",
            border: "2px solid rgba(255,255,255,0.3)",
          }}>
            {getInitials(profile?.fullName)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "white" }}>{profile?.fullName}</Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.75)", fontSize: 13 }}>{profile?.email}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip label="Administrator" size="small" sx={{ bgcolor: "rgba(255,255,255,0.18)", color: "white", fontWeight: 700, fontSize: 11 }} />
              <Chip label="System Access" size="small" sx={{ bgcolor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)", fontSize: 11 }} />
            </Stack>
          </Box>
          {!editing && (
            <Button
              startIcon={<EditIcon />} variant="outlined" size="small"
              onClick={() => setEditing(true)}
              sx={{ borderColor: "rgba(255,255,255,0.5)", color: "white", borderRadius: 2,
                "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.1)" } }}
            >
              Edit
            </Button>
          )}
        </Stack>
      </Paper>

      {/* Info */}
      <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #eef2ff", mb: 3 }}>
        <Typography sx={{ fontWeight: 700, color: "#1e3c72", mb: 2 }}>Account Details</Typography>
        <Divider sx={{ mb: 2.5 }} />
        {!editing ? (
          <Grid container spacing={2}>
            {[
              { label: "Full Name", value: profile?.fullName },
              { label: "Email Address", value: profile?.email },
              { label: "Role", value: "Administrator" },
              { label: "Account Created", value: profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "—" },
            ].map((item) => (
              <Grid item xs={12} sm={6} key={item.label}>
                <Typography sx={{ fontSize: 11, color: "text.secondary", textTransform: "uppercase", letterSpacing: 0.5, mb: 0.3 }}>
                  {item.label}
                </Typography>
                <Typography sx={{ fontWeight: 600, color: "#1e3c72", fontSize: 14 }}>{item.value}</Typography>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Stack spacing={2} sx={{ maxWidth: 400 }}>
            <TextField
              label="Full Name" size="small" fullWidth
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <Stack direction="row" spacing={1.5}>
              <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSave} disabled={saving}
                sx={{ bgcolor: "#1e3c72", borderRadius: 2 }}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
              <Button variant="outlined" startIcon={<CancelIcon />}
                onClick={() => { setEditing(false); setForm({ fullName: profile.fullName }); }}
                sx={{ borderRadius: 2 }}>Cancel</Button>
            </Stack>
          </Stack>
        )}
      </Paper>

      {/* Password */}
      <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #eef2ff" }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LockIcon sx={{ color: "#1e3c72", fontSize: 20 }} />
            <Typography sx={{ fontWeight: 700, color: "#1e3c72" }}>Password & Security</Typography>
          </Stack>
          {!changingPwd && (
            <Button size="small" variant="outlined" onClick={() => setChangingPwd(true)} sx={{ borderRadius: 2 }}>
              Change Password
            </Button>
          )}
        </Stack>
        <Divider sx={{ mb: 2 }} />
        {!changingPwd ? (
          <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
            Keep your admin password secure and never share it with others.
          </Typography>
        ) : (
          <Stack spacing={2} sx={{ maxWidth: 400 }}>
            <TextField label="Current Password" type="password" size="small" fullWidth
              value={pwdForm.currentPassword} onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} />
            <TextField label="New Password" type="password" size="small" fullWidth
              value={pwdForm.newPassword} onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })} />
            <TextField label="Confirm New Password" type="password" size="small" fullWidth
              value={pwdForm.confirmNew} onChange={(e) => setPwdForm({ ...pwdForm, confirmNew: e.target.value })} />
            <Stack direction="row" spacing={1.5}>
              <Button variant="contained" onClick={handlePwd} disabled={saving}
                sx={{ bgcolor: "#1e3c72", borderRadius: 2 }}>{saving ? "Updating..." : "Update Password"}</Button>
              <Button variant="outlined" onClick={() => { setChangingPwd(false); setPwdForm({ currentPassword: "", newPassword: "", confirmNew: "" }); }}
                sx={{ borderRadius: 2 }}>Cancel</Button>
            </Stack>
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
