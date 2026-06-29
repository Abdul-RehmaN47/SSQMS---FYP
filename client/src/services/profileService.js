import api from "./api";

export const getMyProfile = () => api.get("/profile/me").then((r) => r.data);
export const updateMyProfile = (data) => api.patch("/profile/me", data).then((r) => r.data);
export const getStudentProfile = (id) => api.get(`/profile/student/${id}`).then((r) => r.data);
