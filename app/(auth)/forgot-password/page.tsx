"use client";

import { useState } from "react";
import { authClient } from "@/lib/authClient";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // --- Step 1: ส่ง OTP สำหรับลืมรหัสผ่าน ---
  const handleRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return alert("กรุณากรอกอีเมล");

    setIsLoading(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "forget-password",
    });
    setIsLoading(false);

    if (error) return alert("ไม่สามารถส่งรหัสได้: " + error.message);
    setStep(2);
  };

  // --- Step 2: ตรวจสอบ OTP ก่อนให้ตั้งรหัสใหม่ ---
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) return alert("กรุณากรอกรหัส 6 หลัก");

    setIsLoading(true);
    const { error } = await authClient.emailOtp.checkVerificationOtp({
      email,
      otp,
      type: "forget-password",
    });
    setIsLoading(false);

    if (error) return alert("รหัส OTP ไม่ถูกต้อง หรือหมดอายุแล้ว");
    setStep(3);
  };

  // --- Step 3: อัปเดตรหัสผ่านใหม่ลง Database ---
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8)
      return alert("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");

    setIsLoading(true);
    const { error } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password: newPassword,
    });
    setIsLoading(false);

    if (error) {
      alert("เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน: " + error.message);
    } else {
      setStep(4);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 font-sans p-4">
      <div className="w-full max-w-md bg-white p-8 border border-gray-100 rounded-2xl shadow-xl">
        {/* ส่วนหัว (เปลี่ยนข้อความตามสเต็ป) */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
            {step === 1 && "ลืมรหัสผ่าน?"}
            {step === 2 && "ยืนยันตัวตน"}
            {step === 3 && "ตั้งรหัสผ่านใหม่"}
            {step === 4 && "สำเร็จ!"}
          </h1>
          <p className="text-sm text-gray-500">
            {step === 1 && "กรอกอีเมลของคุณเพื่อรับรหัสยืนยัน"}
            {step === 2 && "กรอกรหัส OTP ที่ส่งไปยังอีเมลของคุณ"}
            {step === 3 && "กรุณาตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัวอักษร"}
            {step === 4 && "รหัสผ่านของคุณถูกเปลี่ยนเรียบร้อยแล้ว"}
          </p>
        </div>

        {/* Step 1: กรอกอีเมล */}
        {step === 1 && (
          <form onSubmit={handleRequestOTP} className="flex flex-col gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                อีเมล
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                    />
                  </svg>
                </div>
                <input
                  type="email"
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all shadow-md disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  กำลังส่ง...
                </>
              ) : (
                "ส่งรหัส OTP"
              )}
            </button>
            <div className="text-center mt-2">
              <Link
                href="/login"
                className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
              >
                กลับไปหน้าเข้าสู่ระบบ
              </Link>
            </div>
          </form>
        )}

        {/* Step 2: กรอก OTP */}
        {step === 2 && (
          <form
            onSubmit={handleVerifyOTP}
            className="flex flex-col gap-6 text-center"
          >
            <div className="bg-blue-50 text-blue-800 p-4 rounded-xl text-sm border border-blue-100">
              รหัส 6 หลักส่งไปที่
              <br />
              <span className="font-bold text-base mt-1 block">{email}</span>
            </div>

            <div>
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                className="w-full text-center tracking-[0.5em] text-2xl font-bold py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))} // ล็อกให้พิมพ์ได้เฉพาะตัวเลข
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length !== 6}
              className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-green-700 focus:ring-4 focus:ring-green-300 transition-all shadow-md disabled:bg-green-400 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  กำลังตรวจสอบ...
                </>
              ) : (
                "ตรวจสอบรหัส OTP"
              )}
            </button>
          </form>
        )}

        {/* Step 3: ตั้งรหัสผ่านใหม่ */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
            <div className="flex items-center justify-center gap-2 text-green-600 font-semibold mb-2">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                ></path>
              </svg>
              ยืนยันตัวตนสำเร็จ!
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                ตั้งรหัสผ่านใหม่
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg
                    className="h-5 w-5 text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <input
                  type="password"
                  placeholder="อย่างน้อย 8 ตัวอักษร"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || newPassword.length < 8}
              className="w-full mt-2 flex items-center justify-center gap-2 bg-gray-900 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-black focus:ring-4 focus:ring-gray-300 transition-all shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  กำลังอัปเดต...
                </>
              ) : (
                "เปลี่ยนรหัสผ่าน"
              )}
            </button>
          </form>
        )}

        {/* Step 4: เสร็จสิ้น */}
        {step === 4 && (
          <div className="text-center py-4 flex flex-col items-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
              <svg
                className="w-8 h-8 text-green-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                  d="M5 13l4 4L19 7"
                ></path>
              </svg>
            </div>
            <Link
              href="/login"
              className="w-full flex items-center justify-center bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-md"
            >
              กลับไปหน้าเข้าสู่ระบบ
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}