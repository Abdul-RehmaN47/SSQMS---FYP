
import { useState } from "react";
import { register } from "../services/authService";
import { useNavigate, Link } from "react-router-dom";
import SchoolIcon from "@mui/icons-material/School";

// ── Password field with show/hide toggle ─────────────────────────────────────
// Defined OUTSIDE component to prevent cursor-jump bug on every keystroke
function PasswordField({ label, name, placeholder, value, error, touched, onChange, onBlur }) {
  const [show, setShow] = useState(false);

  return (
    <div style={{ marginBottom: "16px" }}>
      <label style={{
        display: "block", color: "rgba(255,255,255,0.75)",
        fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px",
      }}>
        {label}
      </label>
      <div style={{ position: "relative" }}>
        <input
          style={{
            width: "100%",
            padding: "12px 40px 12px 14px",
            background: "rgba(255,255,255,0.07)",
            border: `1px solid ${touched && error ? "#f87171" : "rgba(255,255,255,0.13)"}`,
            borderRadius: "10px",
            color: "#fff",
            fontSize: "0.92rem",
            outline: "none",
            boxSizing: "border-box",
            fontFamily: "inherit",
            transition: "border-color 0.2s",
          }}
          placeholder={placeholder}
          name={name}
          type={show ? "text" : "password"}
          autoComplete="off"
          value={value}
          onChange={onChange}
          onBlur={onBlur}
        />
        {/* Eye toggle button */}
        <button
          type="button"
          onClick={() => setShow((p) => !p)}
          style={{
            position: "absolute",
            right: "12px",
            top: "50%",
            transform: "translateY(-50%)",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "0",
            display: "flex",
            alignItems: "center",
            color: "rgba(255,255,255,0.4)",
            fontSize: "16px",
            lineHeight: 1,
          }}
          tabIndex={-1}
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? (
            // Eye-off SVG
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94"/>
              <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/>
              <line x1="1" y1="1" x2="23" y2="23"/>
            </svg>
          ) : (
            // Eye SVG
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          )}
        </button>
      </div>
      {touched && error && (
        <div style={{ color: "#f87171", fontSize: "0.76rem", marginTop: "4px" }}>{error}</div>
      )}
    </div>
  );
}

// ── Regular text field (unchanged) ───────────────────────────────────────────
function FormField({ label, name, type = "text", placeholder, value, error, touched, onChange, onBlur }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <label style={{
        display: "block", color: "rgba(255,255,255,0.75)",
        fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px",
      }}>
        {label}
      </label>
      <input
        style={{
          width: "100%",
          padding: "12px 14px",
          background: "rgba(255,255,255,0.07)",
          border: `1px solid ${touched && error ? "#f87171" : "rgba(255,255,255,0.13)"}`,
          borderRadius: "10px",
          color: "#fff",
          fontSize: "0.92rem",
          outline: "none",
          boxSizing: "border-box",
          fontFamily: "inherit",
          transition: "border-color 0.2s",
        }}
        placeholder={placeholder}
        name={name}
        type={type}
        autoComplete="off"
        value={value}
        onChange={onChange}
        onBlur={onBlur}
      />
      {touched && error && (
        <div style={{ color: "#f87171", fontSize: "0.76rem", marginTop: "4px" }}>{error}</div>
      )}
    </div>
  );
}

// ── Main Register component ───────────────────────────────────────────────────
function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "", fatherName: "", cnic: "",
    rollNo: "", email: "", password: "", confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const validators = {
    fullName:        (v) => !v.trim() ? "Full name is required" : v.trim().length < 3 ? "At least 3 characters" : !/^[a-zA-Z\s]+$/.test(v) ? "Letters only" : "",
    fatherName:      (v) => !v.trim() ? "Father's name is required" : v.trim().length < 3 ? "At least 3 characters" : !/^[a-zA-Z\s]+$/.test(v) ? "Letters only" : "",
    cnic:            (v) => !v.trim() ? "CNIC is required" : !/^\d{13}$/.test(v.replace(/[-\s]/g, "")) ? "Must be 13 digits (e.g. 12345-1234567-1)" : "",
    rollNo:          (v) => !v.trim() ? "Roll number is required" : v.trim().length < 3 ? "At least 3 characters" : "",
    email:           (v) => !v.trim() ? "Email is required" : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "Invalid email format" : "",
    password:        (v) => !v ? "Password is required" : v.length < 8 ? "At least 8 characters" : !/(?=.*[a-z])/.test(v) ? "Need lowercase letter" : !/(?=.*[A-Z])/.test(v) ? "Need uppercase letter" : !/(?=.*\d)/.test(v) ? "Need a number" : !/(?=.*[@$!%*?&#])/.test(v) ? "Need special char (@$!%*?&#)" : "",
    confirmPassword: (v, pwd) => !v ? "Please confirm your password" : v !== pwd ? "Passwords do not match" : "",
  };

  const validate = (name, value) =>
    name === "confirmPassword"
      ? validators.confirmPassword(value, formData.password)
      : validators[name]?.(value) ?? "";

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setServerError("");
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validate(name, value) }));
      if (name === "password" && touched.confirmPassword) {
        setErrors((prev) => ({
          ...prev,
          confirmPassword: validators.confirmPassword(formData.confirmPassword, value),
        }));
      }
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validate(name, value) }));
  };

  const validateAllFields = () => {
    const newErrors = {
      fullName:        validators.fullName(formData.fullName),
      fatherName:      validators.fatherName(formData.fatherName),
      cnic:            validators.cnic(formData.cnic),
      rollNo:          validators.rollNo(formData.rollNo),
      email:           validators.email(formData.email),
      password:        validators.password(formData.password),
      confirmPassword: validators.confirmPassword(formData.confirmPassword, formData.password),
    };
    setErrors(newErrors);
    setTouched(Object.fromEntries(Object.keys(newErrors).map((k) => [k, true])));
    return !Object.values(newErrors).some((e) => e !== "");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAllFields()) return;
    try {
      setLoading(true);
      setServerError("");
      const data = await register(formData);
      navigate("/verify", { state: { email: data.email } });
    } catch (error) {
      setServerError(error.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fp = {
    value:   (n) => formData[n],
    error:   (n) => errors[n],
    touched: (n) => touched[n],
  };

  return (
    <>
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        html, body, #root { margin: 0 !important; padding: 0 !important; border: 0 !important; }
        input::placeholder { color: rgba(255,255,255,0.3); }
        input:focus { border-color: #4a7fc1 !important; outline: none; }
        .reg-page { min-height: 100vh; }
        .reg-card {
          background: rgba(15,32,68,0.85);
          backdrop-filter: blur(20px);
          border: none;
          border-radius: 16px;
          padding: 36px 44px;
          width: 100%;
          max-width: 540px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.6);
          z-index: 1;
        }
        .reg-heading { font-size: 2rem; }
        .reg-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
        .submit-btn:hover { opacity: 0.88 !important; }
        .submit-btn:disabled { opacity: 0.5 !important; cursor: not-allowed !important; }
        @media (max-width: 560px) {
          .reg-card { padding: 24px 16px !important; border-radius: 12px !important; }
          .reg-heading { font-size: 1.5rem !important; }
          .reg-grid { grid-template-columns: 1fr !important; gap: 0 !important; }
          .brand-name { font-size: 1rem !important; }
        }
      `}</style>

      <div
        className="reg-page"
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
              Create Account
            </div>
          </div>
        </div>

        {/* Card */}
        <div className="reg-card">
          <div className="reg-heading" style={{ color: "#fff", fontWeight: 700, marginBottom: "6px" }}>
            Create Account
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.88rem", marginBottom: "24px" }}>
            Fill in your details to get started
          </div>

          {/* Server error banner */}
          {serverError && (
            <div style={{
              background: "rgba(211,47,47,0.15)",
              border: "1px solid rgba(211,47,47,0.35)",
              borderRadius: "8px",
              padding: "10px 14px",
              color: "#f87171",
              fontSize: "0.85rem",
              marginBottom: "18px",
            }}>
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Row 1 */}
            <div className="reg-grid">
              <FormField
                label="Full Name" name="fullName" placeholder="Your full name"
                value={fp.value("fullName")} error={fp.error("fullName")} touched={fp.touched("fullName")}
                onChange={handleChange} onBlur={handleBlur}
              />
              <FormField
                label="Father's Name" name="fatherName" placeholder="Father's full name"
                value={fp.value("fatherName")} error={fp.error("fatherName")} touched={fp.touched("fatherName")}
                onChange={handleChange} onBlur={handleBlur}
              />
            </div>

            {/* Row 2 */}
            <div className="reg-grid">
              <FormField
                label="CNIC" name="cnic" placeholder="12345-1234567-1"
                value={fp.value("cnic")} error={fp.error("cnic")} touched={fp.touched("cnic")}
                onChange={handleChange} onBlur={handleBlur}
              />
              <FormField
                label="Roll Number" name="rollNo" placeholder="College roll no."
                value={fp.value("rollNo")} error={fp.error("rollNo")} touched={fp.touched("rollNo")}
                onChange={handleChange} onBlur={handleBlur}
              />
            </div>

            {/* Email */}
            <FormField
              label="Email Address" name="email" type="email" placeholder="yourname@email.com"
              value={fp.value("email")} error={fp.error("email")} touched={fp.touched("email")}
              onChange={handleChange} onBlur={handleBlur}
            />

            {/* Row 3 — Password fields with show/hide */}
            <div className="reg-grid">
              <PasswordField
                label="Password" name="password" placeholder="Create password"
                value={fp.value("password")} error={fp.error("password")} touched={fp.touched("password")}
                onChange={handleChange} onBlur={handleBlur}
              />
              <PasswordField
                label="Confirm Password" name="confirmPassword" placeholder="Re-enter password"
                value={fp.value("confirmPassword")} error={fp.error("confirmPassword")} touched={fp.touched("confirmPassword")}
                onChange={handleChange} onBlur={handleBlur}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="submit-btn"
              style={{
                width: "100%", padding: "14px", marginTop: "8px",
                background: "linear-gradient(135deg, #2a5298 0%, #1e3c72 100%)",
                border: "none", borderRadius: "10px", color: "#fff",
                fontSize: "1rem", fontWeight: 700, cursor: "pointer",
                letterSpacing: "0.5px", boxShadow: "0 4px 20px rgba(42,82,152,0.5)",
                transition: "opacity 0.2s", fontFamily: "inherit",
              }}
            >
              {loading ? "Sending Verification Code..." : "Register & Send Verification Code"}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: "20px", color: "rgba(255,255,255,0.4)", fontSize: "0.875rem", zIndex: 1 }}>
          Already have an account?{" "}
          <Link to="/" style={{ color: "#6b9fd4", fontWeight: 700, textDecoration: "none" }}>
            Sign in here
          </Link>
        </div>
      </div>
    </>
  );
}

export default Register;