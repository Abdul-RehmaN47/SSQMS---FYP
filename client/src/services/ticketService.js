import API from "./api";

// Student
export const bookTicket      = (serviceType) => API.post("/tickets/book", { serviceType }).then(r => r.data);
export const getMyTickets    = ()             => API.get("/tickets/my").then(r => r.data);

// Admin — views
export const getTodayTickets  = ()       => API.get("/tickets/today").then(r => r.data);
export const getAllTickets     = (params) => API.get("/tickets/all", { params }).then(r => r.data);
export const getAnalytics     = ()       => API.get("/tickets/analytics").then(r => r.data);
export const getTicketsByDate = (date)   => API.get(`/tickets/date/${date}`).then(r => r.data);
export const runScheduleNow   = ()       => API.post("/tickets/schedule-now").then(r => r.data);

// Admin — status actions (only these three per FYP §3.1.7)
export const markCompleted  = (id) => API.patch(`/tickets/complete/${id}`).then(r => r.data);
export const markLate       = (id) => API.patch(`/tickets/late/${id}`).then(r => r.data);
export const markIncomplete = (id) => API.patch(`/tickets/incomplete/${id}`).then(r => r.data);