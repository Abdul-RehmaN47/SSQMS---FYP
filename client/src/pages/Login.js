import { useState, useEffect } from "react";
import { login } from "../services/authService";
import { useNavigate, Link } from "react-router-dom";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import SchoolIcon from "@mui/icons-material/School";

function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errorVisible, setErrorVisible] = useState(false); // ← NEW

  // ← NEW: jab bhi serverError set ho, fade-in karo aur 5 sec baad fade-out
useEffect(() => {
  if (serverError) {
    setErrorVisible(true);
    const fadeTimer = setTimeout(() => setErrorVisible(false), 9000);
    const clearTimer = setTimeout(() => setServerError(""), 9600); // fade complete hone ke baad clear
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(clearTimer);
    };
  }
}, [serverError]);

  const validateEmail = (email) => {
    if (!email.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return "Please enter a valid email address";
    return "";
  };

  const validatePassword = (password) => {
    if (!password) return "Password is required";
    if (password.length < 6) return "Password must be at least 6 characters";
    return "";
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setServerError("");
    if (touched[name]) {
      const error = name === "email" ? validateEmail(value) : validatePassword(value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = name === "email" ? validateEmail(value) : validatePassword(value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const validateAllFields = () => {
    const newErrors = {
      email: validateEmail(formData.email),
      password: validatePassword(formData.password),
    };
    setErrors(newErrors);
    setTouched({ email: true, password: true });
    return !Object.values(newErrors).some((e) => e !== "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAllFields()) return;

    setLoading(true);
    setServerError("");

    try {
      const payload = { ...formData, email: formData.email.trim().toLowerCase() };
      const data = await login(payload);

      const normalizedUser = data.user ? { ...data.user, token: data.token } : data;
      localStorage.setItem("user", JSON.stringify(normalizedUser));

      if (normalizedUser.role === "admin") navigate("/admin/dashboard");
      else navigate("/student/dashboard");
    } catch (error) {
      setServerError(
        error.response?.data?.message || error.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getInputStyle = (hasError) => ({
    width: "100%",
    padding: "13px 16px",
    background: "rgba(255,255,255,0.07)",
    border: `1px solid ${hasError ? "#f87171" : "rgba(255,255,255,0.13)"}`,
    borderRadius: "10px",
    color: "#fff",
    fontSize: "0.95rem",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transition: "border-color 0.2s",
  });

  return (
    <>
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body, #root { margin: 0 !important; padding: 0 !important; border: 0 !important; }
        input::placeholder { color: rgba(255,255,255,0.3); }
        input:focus { border-color: #4a7fc1 !important; outline: none; }
        .login-page { min-height: 100vh; }
        .login-card {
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
        .login-heading { font-size: 2rem; }
        .submit-btn:hover { opacity: 0.88 !important; }
        .submit-btn:disabled { opacity: 0.5 !important; cursor: not-allowed !important; }
        @media (max-width: 520px) {
          .login-card { padding: 28px 18px !important; border-radius: 12px !important; }
          .login-heading { font-size: 1.55rem !important; }
          .brand-name { font-size: 1rem !important; }
        }
      `}</style>

      <div
        className="login-page"
        style={{
          background: "linear-gradient(160deg, #0a1628 0%, #0f2044 40%, #1a3468 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Segoe UI', sans-serif",
          padding: "20px",
          position: "relative",
          overflow: "hidden",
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
            <div className="brand-name" style={{ color: "#fff", fontSize: "1.15rem", fontWeight: 700 }}>
              Smart Student Queue System
            </div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.78rem", marginTop: "2px" }}>
              Student Login
            </div>
          </div>
        </div>

        {/* Card */}
        <div className="login-card">
          <div className="login-heading" style={{ color: "#fff", fontWeight: 700, marginBottom: "6px" }}>
            Welcome Back
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.88rem", marginBottom: "28px" }}>
            Please enter your credentials to continue
          </div>

          {/* ← CHANGED: opacity + transition se smooth fade-in/out */}
          {serverError && (
            <div style={{
              background: "rgba(211,47,47,0.15)",
              border: "1px solid rgba(211,47,47,0.35)",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#f87171",
              fontSize: "0.85rem",
              marginBottom: "18px",
              opacity: errorVisible ? 1 : 0,
              transition: "opacity 0.8s ease",
            }}>
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div style={{ marginBottom: "18px" }}>
              <label style={{ display: "block", color: "rgba(255,255,255,0.75)", fontSize: "0.85rem", fontWeight: 600, marginBottom: "7px" }}>
                Email Address
              </label>
              <input
                style={getInputStyle(touched.email && errors.email)}
                placeholder="Enter your email address"
                name="email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
              />
              {touched.email && errors.email && (
                <div style={{ color: "#f87171", fontSize: "0.78rem", marginTop: "5px" }}>{errors.email}</div>
              )}
            </div>

            {/* Password */}
            <div style={{ marginBottom: "18px" }}>
              <label style={{ display: "block", color: "rgba(255,255,255,0.75)", fontSize: "0.85rem", fontWeight: 600, marginBottom: "7px" }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  style={{ ...getInputStyle(touched.password && errors.password), paddingRight: "44px" }}
                  placeholder="Enter your password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  style={{
                    position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer",
                    color: "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", padding: 0,
                  }}
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <VisibilityOff style={{ fontSize: 20 }} /> : <Visibility style={{ fontSize: 20 }} />}
                </button>
              </div>
              {touched.password && errors.password && (
                <div style={{ color: "#f87171", fontSize: "0.78rem", marginTop: "5px" }}>{errors.password}</div>
              )}
              <div style={{ textAlign: "right", marginTop: "8px" }}>
                <Link to="/forgot-password" style={{ color: "#6b9fd4", fontSize: "0.82rem", fontWeight: 600, textDecoration: "none" }}>
                  Forgot Password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="submit-btn"
              style={{
                width: "100%", padding: "14px",
                background: "linear-gradient(135deg, #2a5298 0%, #1e3c72 100%)",
                border: "none", borderRadius: "10px", color: "#fff",
                fontSize: "1rem", fontWeight: 700, cursor: "pointer",
                letterSpacing: "0.5px", boxShadow: "0 4px 20px rgba(42,82,152,0.5)",
                transition: "opacity 0.2s", fontFamily: "inherit",
              }}
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "20px", color: "rgba(255,255,255,0.4)", fontSize: "0.875rem", zIndex: 1 }}>
          Don't have an account?{" "}
          <Link to="/register" style={{ color: "#6b9fd4", fontWeight: 700, textDecoration: "none" }}>
            Register here
          </Link>
        </div>
      </div>
    </>
  );
}

export default Login;