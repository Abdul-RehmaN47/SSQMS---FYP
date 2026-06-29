import API from "./api";

export const register = (data) => API.post("/auth/register", data).then(r => r.data);
export const login = (data) => API.post("/auth/login", data).then(r => r.data);
export const verifyOTP = (data) => API.post("/auth/verify-otp", data).then(r => r.data);
export const resendOTP = (data) => API.post("/auth/resend-otp", data).then(r => r.data);

// Forgot Password
export const forgotPasswordRequest = (data) => API.post("/auth/forgot-password", data).then(r => r.data);
export const forgotPasswordVerifyOTP = (data) => API.post("/auth/forgot-password/verify-otp", data).then(r => r.data);
export const resetPassword = (data) => API.post("/auth/forgot-password/reset", data).then(r => r.data);