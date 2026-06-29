import API from "./api";

export const getMyFines      = ()          => API.get("/fines/my").then(r => r.data);
export const getPaymentMode  = ()          => API.get("/fines/payment-mode").then(r => r.data);
export const initiatePayment = (id, body)  => API.post(`/fines/initiate-payment/${id}`, body || {}).then(r => r.data);
export const verifyPayment   = (id)        => API.post(`/fines/verify-payment/${id}`).then(r => r.data);
export const payFine         = (id)        => API.post(`/fines/pay/${id}`).then(r => r.data);

// Admin
export const getAllFines  = (params) => API.get("/fines/all",   { params }).then(r => r.data);
export const getFineStats = ()       => API.get("/fines/stats").then(r => r.data);
export const waiveFine    = (id)     => API.patch(`/fines/waive/${id}`).then(r => r.data);