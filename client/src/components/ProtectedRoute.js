import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, requiredRole }) {
  const user = JSON.parse(localStorage.getItem("user"));

  if (!user) {
    return <Navigate to="/" />;
  }

  // If a specific role is required and user doesn't have it, redirect them to their correct dashboard
  if (requiredRole && user.role !== requiredRole) {
    if (user.role === "admin") return <Navigate to="/admin/dashboard" />;
    return <Navigate to="/student/dashboard" />;
  }

  return children;
}

export default ProtectedRoute;