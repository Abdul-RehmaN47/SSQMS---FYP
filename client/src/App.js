import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
// Auth Pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyOTP from "./pages/VerifyOTP";
import ForgotPassword from "./pages/ForgotPassword";
// Student Pages
import Dashboard from "./pages/student/Dashboard";
import BookTicket from "./pages/student/BookTicket";
import MyTickets from "./pages/student/MyTickets";
import MyFines from "./pages/student/MyFines";
import MyComplaints from "./pages/student/MyComplaints";
import CustomAppointments from "./pages/student/CustomAppointments";
import StudentProfile from "./pages/student/Profile";
// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import DailySchedule from "./pages/admin/DailySchedule";
import Analytics from "./pages/admin/Analytics";
import AdminComplaints from "./pages/admin/AdminComplaints";
import AdminFines from "./pages/admin/AdminFines";
import AllTickets from "./pages/admin/AllTickets";
import AdminStudents from "./pages/admin/AdminStudents";
import AdminCustomAppointments from "./pages/admin/AdminCustomAppointments";
import AdminProfile from "./pages/admin/AdminProfile";

import StudentLayout from "./layouts/StudentLayout";
import AdminLayout from "./layouts/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";

const StudentRoute = ({ children }) => (
  <ProtectedRoute requiredRole="student"><StudentLayout>{children}</StudentLayout></ProtectedRoute>
);
const AdminRoute = ({ children }) => (
  <ProtectedRoute requiredRole="admin"><AdminLayout>{children}</AdminLayout></ProtectedRoute>
);

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify" element={<VerifyOTP />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/dashboard" element={<Navigate to="/student/dashboard" />} />
        <Route path="/book" element={<Navigate to="/student/book" />} />
        <Route path="/my-tickets" element={<Navigate to="/student/my-tickets" />} />

        <Route path="/student/dashboard" element={<StudentRoute><Dashboard /></StudentRoute>} />
        <Route path="/student/book" element={<StudentRoute><BookTicket /></StudentRoute>} />
        <Route path="/student/my-tickets" element={<StudentRoute><MyTickets /></StudentRoute>} />
        <Route path="/student/fines" element={<StudentRoute><MyFines /></StudentRoute>} />
        <Route path="/student/complaints" element={<StudentRoute><MyComplaints /></StudentRoute>} />
        <Route path="/student/custom-appointments" element={<StudentRoute><CustomAppointments /></StudentRoute>} />
        <Route path="/student/profile" element={<StudentRoute><StudentProfile /></StudentRoute>} />

        <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/schedule" element={<AdminRoute><DailySchedule /></AdminRoute>} />
        <Route path="/admin/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
        <Route path="/admin/complaints" element={<AdminRoute><AdminComplaints /></AdminRoute>} />
        <Route path="/admin/fines" element={<AdminRoute><AdminFines /></AdminRoute>} />
        <Route path="/admin/tickets" element={<AdminRoute><AllTickets /></AdminRoute>} />
        <Route path="/admin/students" element={<AdminRoute><AdminStudents /></AdminRoute>} />
        <Route path="/admin/custom-appointments" element={<AdminRoute><AdminCustomAppointments /></AdminRoute>} />
        <Route path="/admin/profile" element={<AdminRoute><AdminProfile /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;