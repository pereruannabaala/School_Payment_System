import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
  headers: { "Content-Type": "application/json" },
});

export const fetchVerifiedSchools = () => api.get("/schools/");

export const verifyStudentDetails = (schoolId, admissionNumber) =>
  api.post("/students/verify/", {
    school_id: schoolId,
    admission_number: admissionNumber,
  });

export const initiateFeePayment = (payload) =>
  api.post("/payments/initiate/", payload);

export default api;