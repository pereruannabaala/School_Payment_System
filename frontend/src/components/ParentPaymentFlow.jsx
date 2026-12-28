import React, { useEffect, useState } from "react";
import {
  fetchVerifiedSchools,
  verifyStudentDetails,
  initiateFeePayment,
} from "../api/client";

export default function ParentPaymentFlow() {
  const [schools, setSchools] = useState([]);
  const [schoolId, setSchoolId] = useState("");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [verifiedData, setVerifiedData] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchVerifiedSchools().then((res) => setSchools(res.data));
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setError("");
    setVerifiedData(null);
    setConfirmed(false);
    try {
      const { data } = await verifyStudentDetails(schoolId, admissionNumber);
      setVerifiedData(data);
      setAmount(data.student.fee_balance);
    } catch (err) {
      setError(err.response?.data?.detail || "Student verification failed.");
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const { data } = await initiateFeePayment({
        student_id: verifiedData.student.id,
        confirmed_identity: confirmed,
        amount,
        payer_phone: phone,
      });
      setStatusMsg(data.message);
    } catch (err) {
      setError(err.response?.data?.detail || "Payment initiation failed.");
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded-2xl shadow">
      <h2 className="text-xl font-bold mb-4">Pay School Fees</h2>

      <form onSubmit={handleLookup} className="space-y-4">
        <select
          value={schoolId}
          onChange={(e) => setSchoolId(e.target.value)}
          className="w-full border p-3 rounded-lg"
          required
        >
          <option value="">-- Select Verified School --</option>
          {schools.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} (Paybill: {s.mpesa_paybill})
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Student Admission Number (e.g. STU-101)"
          value={admissionNumber}
          onChange={(e) => setAdmissionNumber(e.target.value)}
          className="w-full border p-3 rounded-lg"
          required
        />

        <button type="submit" className="w-full bg-emerald-600 text-white py-3 rounded-lg font-semibold">
          Verify Student & Settlement Account
        </button>
      </form>

      {error && <p className="mt-4 text-red-600 text-sm">{error}</p>}

      {verifiedData && (
        <form onSubmit={handlePay} className="mt-6 p-4 bg-slate-50 rounded-xl border space-y-4">
          <div>
            <p className="font-bold text-lg">{verifiedData.student.full_name}</p>
            <p className="text-sm text-slate-600">
              {verifiedData.student.grade_level} • Balance: KES {verifiedData.student.fee_balance}
            </p>
            <p className="text-xs text-emerald-700 mt-1">
              Locked Destination: {verifiedData.locked_settlement.bank_name} • Acc{" "}
              {verifiedData.locked_settlement.account_number}
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              required
            />
            I confirm this is my child and the school account details are correct.
          </label>

          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (KES)"
            className="w-full border p-3 rounded-lg"
            required
          />

          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="M-Pesa Phone (07XXXXXXXX)"
            className="w-full border p-3 rounded-lg"
            required
          />

          <button
            type="submit"
            disabled={!confirmed}
            className="w-full bg-slate-900 text-white py-3 rounded-lg font-semibold disabled:opacity-40"
          >
            Send M-Pesa STK Push
          </button>
        </form>
      )}

      {statusMsg && (
        <div className="mt-4 p-3 bg-emerald-50 text-emerald-800 rounded-lg text-sm">
          {statusMsg}
        </div>
      )}
    </div>
  );
}