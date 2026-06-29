import { useState, useEffect } from "react";
import {
  Box, Typography, Paper, Stack, TextField, Button, Avatar,
  Divider, Alert, CircularProgress, Chip, Grid
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import LockIcon from "@mui/icons-material/Lock";
import BadgeIcon from "@mui/icons-material/Badge";
import { getMyProfile, updateMyProfile } from "../../services/profileService";

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });

  const [form, setForm] = useState({ fullName: "", fatherName: "", phone: "" });
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirmNew: "" });

  useEffect(() => {
    getMyProfile()
      .then((d) => {
        setProfile(d.user);
        setForm({ fullName: d.user.fullName, fatherName: d.user.fatherName || "", phone: d.user.phone || "" });
      })
      .catch(() => setMsg({ type: "error", text: "Failed to load profile" }))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      setMsg({ type: "", text: "" });
      const res = await updateMyProfile({ fullName: form.fullName, fatherName: form.fatherName, phone: form.phone });
      setProfile(res.user);
      setEditing(false);
      setMsg({ type: "success", text: "Profile updated successfully!" });
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Update failed" });
    } finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (pwdForm.newPassword !== pwdForm.confirmNew) {
      return setMsg({ type: "error", text: "New passwords do not match" });
    }
    try {
      setSaving(true);
      setMsg({ type: "", text: "" });
      await updateMyProfile({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      setChangingPwd(false);
      setPwdForm({ currentPassword: "", newPassword: "", confirmNew: "" });
      setMsg({ type: "success", text: "Password changed successfully!" });
    } catch (e) {
      setMsg({ type: "error", text: e.response?.data?.message || "Password change failed" });
    } finally { setSaving(false); }
  };

  const getInitials = (name) => name?.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) || "S";

  if (loading) return <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 800, color: "#1e3c72", mb: 0.5 }}>My Profile</Typography>
      <Typography sx={{ color: "text.secondary", fontSize: 13, mb: 3 }}>
        View and manage your account information
      </Typography>

      {msg.text && (
        <Alert severity={msg.type || "info"} onClose={() => setMsg({ type: "", text: "" })} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      {/* Profile Header Card */}
      <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #eef2ff", mb: 3 }}>
        <Stack direction="row" spacing={2.5} alignItems="center">
          <Avatar
            sx={{
              width: 72, height: 72, fontSize: 28, fontWeight: 800,
              background: "linear-gradient(135deg, #1e3c72 0%, #4f8ef7 100%)",
              boxShadow: "0 4px 16px rgba(30,60,114,0.3)",
            }}
          >
            {getInitials(profile?.fullName)}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, color: "#1e3c72" }}>{profile?.fullName}</Typography>
            <Typography sx={{ color: "text.secondary", fontSize: 13 }}>{profile?.email}</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip label={`Roll: ${profile?.rollNo}`} size="small" sx={{ bgcolor: "#eef2ff", color: "#1e3c72", fontWeight: 600, fontSize: 11 }} />
              <Chip
                label={profile?.isVerified ? "Verified ✓" : "Unverified"}
                size="small"
                sx={{
                  bgcolor: profile?.isVerified ? "#e8f5e9" : "#fce4ec",
                  color: profile?.isVerified ? "#2e7d32" : "#c62828",
                  fontWeight: 600, fontSize: 11
                }}
              />
            </Stack>
          </Box>
          {!editing && (
            <Button
              startIcon={<EditIcon />}
              variant="outlined"
              size="small"
              onClick={() => setEditing(true)}
              sx={{ borderColor: "#1e3c72", color: "#1e3c72", borderRadius: 2 }}
            >
              Edit
            </Button>
          )}
        </Stack>
      </Paper>

      {/* Personal Info */}
      <Paper sx={{ p: 3, borderRadius: 3, border: "1px solid #eef2ff", mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
          <BadgeIcon sx={{ color: "#1e3c72", fontSize: 20 }} />
          <Typography sx={{ fontWeight: 700, color: "#1e3c72" }}>Personal Information</Typography>
        </Stack>
        <Divider sx={{ mb: 2.5 }} />

        {!editing ? (
          <Grid container spacing={2}>
            {[
              { label: "Full Name", value: profile?.fullName },
              { label: "Father's Name", value: profile?.fatherName || "—" },
              { label: "Roll Number", value: profile?.rollNo },
              { label: "CNIC", value: profile?.cnic },
              { label: "Email", value: profile?.email },
              { label: "Phone", value: profile?.phone || "—" },
              { label: "Member Since", value: profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "—" },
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
          <Stack spacing={2}>
            <TextField
              label="Full Name" size="small" fullWidth
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <TextField
              label="Father's Name" size="small" fullWidth
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
            />
            <TextField
              label="Phone Number" size="small" fullWidth
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+92 300 0000000"
            />
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="contained" startIcon={<SaveIcon />}
                onClick={handleSaveProfile} disabled={saving}
                sx={{ bgcolor: "#1e3c72", borderRadius: 2 }}
              >
                {saving ? "Saving..." : "Save Changes"}
              </Button>
              <Button
                variant="outlined" startIcon={<CancelIcon />}
                onClick={() => { setEditing(false); setForm({ fullName: profile.fullName, fatherName: profile.fatherName || "", phone: profile.phone || "" }); }}
                sx={{ borderRadius: 2 }}
              >
                Cancel
              </Button>
            </Stack>
          </Stack>
        )}
      </Paper>

      {/* Change Password */}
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
            Password last changed: account creation. For security, change your password regularly.
          </Typography>
        ) : (
          <Stack spacing={2} sx={{ maxWidth: 400 }}>
            <TextField
              label="Current Password" type="password" size="small" fullWidth
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
            />
            <TextField
              label="New Password" type="password" size="small" fullWidth
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
            />
            <TextField
              label="Confirm New Password" type="password" size="small" fullWidth
              value={pwdForm.confirmNew}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmNew: e.target.value })}
            />
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="contained" onClick={handleChangePassword} disabled={saving}
                sx={{ bgcolor: "#1e3c72", borderRadius: 2 }}
              >
                {saving ? "Updating..." : "Update Password"}
              </Button>
              <Button
                variant="outlined" onClick={() => { setChangingPwd(false); setPwdForm({ currentPassword: "", newPassword: "", confirmNew: "" }); }}
                sx={{ borderRadius: 2 }}
              >
                Cancel
              </Button>
            </Stack>
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
