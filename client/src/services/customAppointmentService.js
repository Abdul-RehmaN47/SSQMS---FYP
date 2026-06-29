import api from "./api";

// Student / alumni
export const requestCustomAppointment = (data) =>
  api.post("/custom-appointments/request", data).then((r) => r.data);
export const myCustomAppointments = () =>
  api.get("/custom-appointments/my").then((r) => r.data);
export const cancelCustomAppointment = (id) =>
  api.patch(`/custom-appointments/cancel/${id}`).then((r) => r.data);

// Admin
export const getAllCustomAppointments = (params) =>
  api.get("/custom-appointments/all", { params }).then((r) => r.data);
export const getCustomAppointmentStats = () =>
  api.get("/custom-appointments/stats").then((r) => r.data);
export const approveCustomAppointment = (id, data) =>
  api.patch(`/custom-appointments/approve/${id}`, data).then((r) => r.data);
export const rejectCustomAppointment = (id, data) =>
  api.patch(`/custom-appointments/reject/${id}`, data).then((r) => r.data);
export const completeCustomAppointment = (id) =>
  api.patch(`/custom-appointments/complete/${id}`).then((r) => r.data);
