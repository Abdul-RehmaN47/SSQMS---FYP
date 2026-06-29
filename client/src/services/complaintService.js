import API from "./api";

// Complaint service
export const submitComplaint = (data) => API.post("/complaints/submit", data).then(r => r.data);
export const getMyComplaints = () => API.get("/complaints/my").then(r => r.data);
export const cancelComplaint = (id) => API.delete(`/complaints/${id}`).then(r => r.data);
export const getAllComplaints = (params) => API.get("/complaints/all", { params }).then(r => r.data);
export const getComplaintStats = () => API.get("/complaints/stats").then(r => r.data);
export const respondToComplaint = (id, data) => API.patch(`/complaints/respond/${id}`, data).then(r => r.data);

// Notification service
export const getMyNotifications = () => API.get("/notifications/my").then(r => r.data);
export const markNotificationRead = (id) => API.patch(`/notifications/read/${id}`).then(r => r.data);
export const markAllNotificationsRead = () => API.patch("/notifications/read-all").then(r => r.data);
