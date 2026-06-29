import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import SchoolIcon from "@mui/icons-material/School";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import {
  forgotPasswordRequest,
  forgotPasswordVerifyOTP,
  resetPassword,
} from "../services/authService";

// ── Step indicators ────────────────────────────────────────────────────────────
const STEPS = ["Enter Email", "Verify OTP", "New Password"];

function StepBar({ current }) {
  return (
    <div style={{ display: "flex", alignItems: "center", marginBottom: "28px", gap: 0 }}>
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: i < STEPS.length - 1 ? 1 : "unset" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{
                width: 30, height: 30, borderRadius: "50%",
                background: done ? "#4a7fc1" : active ? "#2a5298" : "rgba(255,255,255,0.1)",
                border: active ? "2px solid #6b9fd4" : done ? "2px solid #4a7fc1" : "2px solid rgba(255,255,255,0.15)",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fff", fontSize: "0.8rem", fontWeight: 700,
                transition: "all 0.3s",
              }}>
                {done ? "✓" : i + 1}
              </div>
              <div style={{
                color: active ? "#6b9fd4" : done ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)",
                fontSize: "0.7rem", marginTop: "4px", whiteSpace: "nowrap",
              }}>
                {label}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div style={{
                flex: 1, height: "2px", margin: "0 6px", marginBottom: "18px",
                background: done ? "#4a7fc1" : "rgba(255,255,255,0.1)",
                transition: "background 0.3s",
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0=email, 1=otp, 2=new password

  // Shared state
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Step 1 state
  const [emailError, setEmailError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);

  // Step 2 state
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpTouched, setOtpTouched] = useState(false);

  // Step 3 state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState({});

  // ── Styles ──────────────────────────────────────────────────────────────────
  const inputStyle = (hasErr) => ({
    width: "100%",
    padding: "13px 16px",
    background: "rgba(255,255,255,0.07)",
    border: `1px solid ${hasErr ? "#f87171" : "rgba(255,255,255,0.13)"}`,
    borderRadius: "10px",
    color: "#fff",
    fontSize: "0.95rem",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transition: "border-color 0.2s",
  });

  const labelStyle = {
    display: "block",
    color: "rgba(255,255,255,0.75)",
    fontSize: "0.85rem",
    fontWeight: 600,
    marginBottom: "7px",
  };

  const errStyle = { color: "#f87171", fontSize: "0.78rem", marginTop: "5px" };

  const submitBtnStyle = {
    width: "100%", padding: "14px",
    background: "linear-gradient(135deg, #2a5298 0%, #1e3c72 100%)",
    border: "none", borderRadius: "10px", color: "#fff",
    fontSize: "1rem", fontWeight: 700, cursor: "pointer",
    letterSpacing: "0.5px", boxShadow: "0 4px 20px rgba(42,82,152,0.5)",
    transition: "opacity 0.2s", fontFamily: "inherit",
  };

  // ── Validators ──────────────────────────────────────────────────────────────
  const validateEmail = (v) => {
    if (!v.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) return "Please enter a valid email address";
    return "";
  };

  const validateOTP = (v) => {
    if (!v.trim()) return "OTP is required";
    if (!/^\d{6}$/.test(v.trim())) return "OTP must be 6 digits";
    return "";
  };

  const validatePasswords = () => {
    const errs = {};
    if (!newPassword) errs.newPassword = "New password is required";
    else if (newPassword.length < 8) errs.newPassword = "Password must be at least 8 characters";
    if (!confirmPassword) errs.confirmPassword = "Please confirm your password";
    else if (newPassword !== confirmPassword) errs.confirmPassword = "Passwords do not match";
    return errs;
  };

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleStep1 = async () => {
    const err = validateEmail(email);
    setEmailError(err);
    setEmailTouched(true);
    if (err) return;

    setLoading(true);
    setServerError("");
    try {
      await forgotPasswordRequest({ email: email.trim().toLowerCase() });
      setSuccessMsg("OTP sent! Check your email inbox.");
      setStep(1);
    } catch (e) {
      setServerError(e.response?.data?.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setServerError("");
    setSuccessMsg("");
    try {
      await forgotPasswordRequest({ email: email.trim().toLowerCase() });
      setSuccessMsg("New OTP sent to your email!");
    } catch (e) {
      setServerError(e.response?.data?.message || "Failed to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async () => {
    const err = validateOTP(otp);
    setOtpError(err);
    setOtpTouched(true);
    if (err) return;

    setLoading(true);
    setServerError("");
    try {
      await forgotPasswordVerifyOTP({ email: email.trim().toLowerCase(), otp: otp.trim() });
      setSuccessMsg("OTP verified! Set your new password.");
      setStep(2);
    } catch (e) {
      setServerError(e.response?.data?.message || "Invalid OTP. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleStep3 = async () => {
    const errs = validatePasswords();
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    setServerError("");
    try {
      await resetPassword({
        email: email.trim().toLowerCase(),
        newPassword,
        confirmPassword,
      });
      setSuccessMsg("Password reset successful! Redirecting to login...");
      setTimeout(() => navigate("/"), 2000);
    } catch (e) {
      setServerError(e.response?.data?.message || "Failed to reset password. Try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body, #root { margin: 0 !important; padding: 0 !important; border: 0 !important; }
        input::placeholder { color: rgba(255,255,255,0.3); }
        input:focus { border-color: #4a7fc1 !important; outline: none; }
        .fp-page { min-height: 100vh; }
        .fp-card {
          background: rgba(15,32,68,0.85);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 16px;
          padding: 40px 44px;
          width: 100%;
          max-width: 460px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.5);
          z-index: 1;
        }
        .fp-submit:hover { opacity: 0.88 !important; }
        .fp-submit:disabled { opacity: 0.5 !important; cursor: not-allowed !important; }
        .fp-link { color: #6b9fd4; font-weight: 700; text-decoration: none; }
        .fp-link:hover { text-decoration: underline; }
        @media (max-width: 520px) {
          .fp-card { padding: 28px 18px !important; border-radius: 12px !important; }
        }
      `}</style>

      <div
        className="fp-page"
        style={{
          background: "linear-gradient(160deg, #0a1628 0%, #0f2044 40%, #1a3468 100%)",
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          fontFamily: "'Segoe UI', sans-serif", padding: "20px",
          position: "relative", overflow: "hidden",
        }}
      >
        {/* Background glow */}
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          backgroundImage: `
            radial-gradient(circle at 20% 50%, rgba(26,52,104,0.4) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(42,82,152,0.3) 0%, transparent 40%)
          `,
        }} />

        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px", zIndex: 1 }}>
          <div style={{
            width: "44px", height: "44px", borderRadius: "50%",
            border: "2px solid rgba(255,255,255,0.4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(255,255,255,0.1)", flexShrink: 0,
          }}>
            <SchoolIcon style={{ color: "#fff", fontSize: 22 }} />
          </div>
          <div>
            <div style={{ color: "#fff", fontSize: "1.15rem", fontWeight: 700 }}>
              Smart Student Queue System
            </div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.78rem", marginTop: "2px" }}>
              Password Recovery
            </div>
          </div>
        </div>

        {/* Card */}
        <div className="fp-card">
          <div style={{ color: "#fff", fontWeight: 700, fontSize: "1.7rem", marginBottom: "6px" }}>
            Forgot Password
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.88rem", marginBottom: "24px" }}>
            {step === 0 && "Enter your email to receive a reset OTP"}
            {step === 1 && "Enter the 6-digit OTP sent to your email"}
            {step === 2 && "Choose a strong new password"}
          </div>

          <StepBar current={step} />

          {/* Success message */}
          {successMsg && (
            <div style={{
              background: "rgba(34,197,94,0.15)",
              border: "1px solid rgba(34,197,94,0.3)",
              borderRadius: "8px", padding: "10px 14px",
              color: "#86efac", fontSize: "0.85rem", marginBottom: "18px",
            }}>
              {successMsg}
            </div>
          )}

          {/* Server error */}
          {serverError && (
            <div style={{
              background: "rgba(211,47,47,0.15)",
              border: "1px solid rgba(211,47,47,0.35)",
              borderRadius: "8px", padding: "10px 14px",
              color: "#f87171", fontSize: "0.85rem", marginBottom: "18px",
            }}>
              {serverError}
            </div>
          )}

          {/* ── STEP 0: Email ── */}
          {step === 0 && (
            <div>
              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Email Address</label>
                <input
                  style={inputStyle(emailTouched && emailError)}
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setServerError("");
                    if (emailTouched) setEmailError(validateEmail(e.target.value));
                  }}
                  onBlur={() => { setEmailTouched(true); setEmailError(validateEmail(email)); }}
                />
                {emailTouched && emailError && <div style={errStyle}>{emailError}</div>}
              </div>
              <button
                onClick={handleStep1}
                disabled={loading}
                className="fp-submit"
                style={submitBtnStyle}
              >
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </div>
          )}

          {/* ── STEP 1: OTP ── */}
          {step === 1 && (
            <div>
              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>OTP Code</label>
                <input
                  style={inputStyle(otpTouched && otpError)}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ""));
                    setServerError("");
                    if (otpTouched) setOtpError(validateOTP(e.target.value));
                  }}
                  onBlur={() => { setOtpTouched(true); setOtpError(validateOTP(otp)); }}
                />
                {otpTouched && otpError && <div style={errStyle}>{otpError}</div>}
              </div>

              <button
                onClick={handleStep2}
                disabled={loading}
                className="fp-submit"
                style={submitBtnStyle}
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>

              <div style={{ textAlign: "center", marginTop: "14px", color: "rgba(255,255,255,0.4)", fontSize: "0.85rem" }}>
                Didn't receive OTP?{" "}
                <button
                  onClick={handleResendOTP}
                  disabled={loading}
                  style={{
                    background: "none", border: "none", color: "#6b9fd4",
                    fontWeight: 700, cursor: "pointer", fontSize: "0.85rem",
                    fontFamily: "inherit", padding: 0,
                  }}
                >
                  Resend
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 2: New Password ── */}
          {step === 2 && (
            <div>
              <div style={{ marginBottom: "18px" }}>
                <label style={labelStyle}>New Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{ ...inputStyle(pwErrors.newPassword), paddingRight: "44px" }}
                    type={showNew ? "text" : "password"}
                    placeholder="Min. 8 characters"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      setServerError("");
                      if (pwErrors.newPassword) setPwErrors((p) => ({ ...p, newPassword: "" }));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    style={{
                      position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                      background: "none", border: "none", cursor: "pointer",
                      color: "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", padding: 0,
                    }}
                    tabIndex={-1}
                  >
                    {showNew ? <VisibilityOff style={{ fontSize: 20 }} /> : <Visibility style={{ fontSize: 20 }} />}
                  </button>
                </div>
                {pwErrors.newPassword && <div style={errStyle}>{pwErrors.newPassword}</div>}
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={labelStyle}>Confirm Password</label>
                <div style={{ position: "relative" }}>
                  <input
                    style={{ ...inputStyle(pwErrors.confirmPassword), paddingRight: "44px" }}
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter your new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setServerError("");
                      if (pwErrors.confirmPassword) setPwErrors((p) => ({ ...p, confirmPassword: "" }));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    style={{
                      position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                      background: "none", border: "none", cursor: "pointer",
                      color: "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", padding: 0,
                    }}
                    tabIndex={-1}
                  >
                    {showConfirm ? <VisibilityOff style={{ fontSize: 20 }} /> : <Visibility style={{ fontSize: 20 }} />}
                  </button>
                </div>
                {pwErrors.confirmPassword && <div style={errStyle}>{pwErrors.confirmPassword}</div>}
              </div>

              <button
                onClick={handleStep3}
                disabled={loading}
                className="fp-submit"
                style={submitBtnStyle}
              >
                {loading ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          )}
        </div>

        {/* Back to login */}
        <div style={{ textAlign: "center", marginTop: "20px", color: "rgba(255,255,255,0.4)", fontSize: "0.875rem", zIndex: 1 }}>
          Remember your password?{" "}
          <Link to="/" className="fp-link">Back to Login</Link>
        </div>
      </div>
    </>
  );
}

export default ForgotPassword;