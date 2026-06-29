import { useState } from "react";
import { verifyOTP, resendOTP } from "../services/authService";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
} from "@mui/material";
import SchoolIcon from "@mui/icons-material/School";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";

function VerifyOTP() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const validateOTP = (value) => {
    if (!value.trim()) return "OTP is required";
    if (!/^\d+$/.test(value)) return "OTP must contain only numbers";
    if (value.length !== 6) return "OTP must be exactly 6 digits";
    return "";
  };

  const handleChange = (e) => {
    const value = e.target.value;
    if (/^\d*$/.test(value) && value.length <= 6) {
      setOtp(value);
      if (error) setError(validateOTP(value));
    }
  };

  const handleVerify = async () => {
    const validationError = validateOTP(otp);
    if (validationError) { setError(validationError); return; }
    setLoading(true);
    setError("");
    try {
      await verifyOTP({ email, otp });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed. Please check your OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) { setError("Email not found. Please register again."); return; }
    setResending(true);
    setError("");
    setResendSuccess(false);
    try {
      await resendOTP({ email });
      setResendSuccess(true);
      setOtp("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend OTP. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <Box
      sx={{

        minHeight: "100vh",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(160deg, #0a1628 0%, #0f2147 40%, #162d5e 70%, #1a3570 100%)",
        overflow: "hidden",
        py: 0,
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          backgroundImage: `
            radial-gradient(ellipse at 20% 50%, rgba(30,60,114,0.4) 0%, transparent 60%),
            radial-gradient(ellipse at 80% 20%, rgba(42,82,152,0.3) 0%, transparent 50%)
          `,
          pointerEvents: "none",
        },
      }}
    >
      <style>
    {`
      body {
        margin: 0 !important;
        padding: 0 !important;
      }
    `}
  </style>
      {/* Branding */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 4, zIndex: 1 }}>
        <Box
          sx={{
            width: 44, height: 44, borderRadius: "50%",
            border: "2px solid rgba(255,255,255,0.6)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <SchoolIcon sx={{ color: "white", fontSize: 24 }} />
        </Box>
        <Box>
          <Typography sx={{ color: "white", fontWeight: 700, fontSize: "1.1rem", lineHeight: 1.2 }}>
            Smart Student Queue System
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.55)", fontSize: "0.75rem" }}>
            Email Verification
          </Typography>
        </Box>
      </Box>

      {/* Card */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 420,
          mx: 2,
          px: { xs: 3, sm: 4 },
          py: 4,
          borderRadius: 3,
          background: "rgba(15, 33, 71, 0.75)",
          backdropFilter: "blur(18px)",
          border: "none",
          boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
          zIndex: 1,
          textAlign: "center",
        }}
      >
        {/* Icon */}
        <Box
          sx={{
            width: 72, height: 72, borderRadius: "50%", mx: "auto", mb: 2.5,
            background: "linear-gradient(135deg, rgba(30,60,114,0.8) 0%, rgba(79,142,247,0.4) 100%)",
            border: "2px solid rgba(79,142,247,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 8px 24px rgba(79,142,247,0.25)",
          }}
        >
          <MarkEmailReadIcon sx={{ color: "#4f8ef7", fontSize: 36 }} />
        </Box>

        <Typography variant="h5" sx={{ color: "white", fontWeight: 800, mb: 0.8, fontSize: "1.5rem" }}>
          Check Your Email
        </Typography>
        <Typography sx={{ color: "rgba(255,255,255,0.5)", fontSize: "0.85rem", mb: 0.5 }}>
          A 6-digit verification code was sent to
        </Typography>
        {email && (
          <Typography sx={{ color: "#4f8ef7", fontSize: "0.9rem", fontWeight: 700, mb: 3 }}>
            {email}
          </Typography>
        )}

        {/* Error */}
        {error && (
          <Alert
            severity="error"
            sx={{
              mb: 2.5, textAlign: "left",
              bgcolor: "rgba(211,47,47,0.15)", color: "#ff8a80",
              border: "1px solid rgba(211,47,47,0.3)",
              "& .MuiAlert-icon": { color: "#ff8a80" },
            }}
          >
            {error}
          </Alert>
        )}

        {/* Resend success */}
        {resendSuccess && (
          <Alert
            severity="success"
            sx={{
              mb: 2.5, textAlign: "left",
              bgcolor: "rgba(46,125,50,0.15)", color: "#69f0ae",
              border: "1px solid rgba(46,125,50,0.3)",
              "& .MuiAlert-icon": { color: "#69f0ae" },
            }}
          >
            OTP resent! Please check your inbox.
          </Alert>
        )}

        {/* OTP input */}
        <Box sx={{ mb: 3, textAlign: "left" }}>
          <Typography sx={{ color: "rgba(255,255,255,0.8)", fontSize: "0.82rem", fontWeight: 600, mb: 0.8 }}>
            Verification Code
          </Typography>
          <TextField
            fullWidth
            placeholder="• • • • • •"
            value={otp}
            onChange={handleChange}
            onKeyPress={(e) => { if (e.key === "Enter") handleVerify(); }}
            error={!!error}
            size="small"
            inputProps={{
              maxLength: 6,
              style: {
                textAlign: "center",
                fontSize: "1.6rem",
                letterSpacing: "0.6em",
                fontWeight: 700,
                color: "white",
              },
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                background: "rgba(255,255,255,0.06)",
                borderRadius: 1.5,
                "& fieldset": { borderColor: "rgba(255,255,255,0.15)" },
                "&:hover fieldset": { borderColor: "rgba(255,255,255,0.35)" },
                "&.Mui-focused fieldset": { borderColor: "#4f8ef7", borderWidth: 1.5 },
                "& input::placeholder": { color: "rgba(255,255,255,0.2)", letterSpacing: "0.4em", opacity: 1 },
              },
              "& .MuiFormHelperText-root": { color: "#ff8a80", ml: 0 },
            }}
          />
        </Box>

        {/* Verify button */}
        <Button
          fullWidth
          variant="contained"
          onClick={handleVerify}
          disabled={loading || otp.length !== 6}
          sx={{
            py: 1.4,
            background: "linear-gradient(135deg, #1e3c72 0%, #4f8ef7 100%)",
            fontSize: "0.95rem",
            fontWeight: 700,
            textTransform: "none",
            borderRadius: 2,
            boxShadow: "0 4px 20px rgba(79,142,247,0.35)",
            mb: 2.5,
            "&:hover:not(:disabled)": {
              background: "linear-gradient(135deg, #16305a 0%, #3a7ce0 100%)",
              boxShadow: "0 6px 24px rgba(79,142,247,0.5)",
            },
            "&.Mui-disabled": {
              background: "rgba(255,255,255,0.08)",
              color: "rgba(255,255,255,0.25)",
            },
          }}
        >
          {loading ? (
            <CircularProgress size={22} sx={{ color: "white" }} />
          ) : (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <CheckCircleOutlineIcon sx={{ fontSize: 20 }} />
              Verify & Activate Account
            </Box>
          )}
        </Button>

        {/* Resend */}
        <Typography sx={{ color: "rgba(255,255,255,0.4)", fontSize: "0.82rem", mb: 0.5 }}>
          Didn't receive the code?
        </Typography>
        <Button
          onClick={handleResend}
          disabled={resending}
          sx={{
            color: "#4f8ef7",
            textTransform: "none",
            fontSize: "0.88rem",
            fontWeight: 700,
            p: 0,
            minWidth: 0,
            "&:hover": { background: "transparent", textDecoration: "underline" },
            "&.Mui-disabled": { color: "rgba(255,255,255,0.2)" },
          }}
        >
          {resending ? <CircularProgress size={14} sx={{ color: "#4f8ef7" }} /> : "Resend OTP"}
        </Button>

        {/* Info note */}
        <Box
          sx={{
            mt: 3, p: 1.5, borderRadius: 2,
            background: "rgba(79,142,247,0.08)",
            border: "1px solid rgba(79,142,247,0.2)",
          }}
        >
          <Typography sx={{ color: "rgba(255,255,255,0.45)", fontSize: "0.78rem", lineHeight: 1.6 }}>
            Code expires in <span style={{ color: "#4f8ef7", fontWeight: 700 }}>10 minutes</span>.
            Check your spam folder if you don't see it.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

export default VerifyOTP;