import jwt from "jsonwebtoken";
import User from "../models/User.js";

// BUG FIX: original code had two separate if-blocks that could BOTH execute
// when the token was missing, sending two responses and crashing Node.
// Rewritten as a single clean flow.
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided. Please log in." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    // BUG FIX: also reject deactivated users mid-session
    if (!user.isActive) {
      return res.status(403).json({
        message: user.suspendedReason
          ? `Your account has been deactivated. Reason: ${user.suspendedReason}`
          : "Your account has been deactivated. Please contact admin.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Token is invalid or expired. Please log in again." });
  }
};

export default protect;