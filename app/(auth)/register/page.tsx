// ไฟล์: app/(auth)/register/page.tsx
"use client";

import { useState } from "react";
import { authClient } from "@/lib/authClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  // State สำหรับฟอร์มสมัครสมาชิก
  const [inviteCode, setInviteCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUpAndRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !inviteCode ||
      !firstName ||
      !lastName ||
      !studentId ||
      !email ||
      !password
    ) {
      return alert("กรุณากรอกข้อมูลให้ครบทุกช่อง");
    }

    if (password.length < 8) {
      return alert("รหัสผ่านต้องมีความยาวอย่างน้อย 8 ตัวอักษร");
    }

    setIsLoading(true);

    try {
      // 1. ตรวจสอบรหัสเชิญ (Invite Code) กับอีเมลและรหัสประจำตัวก่อนสมัคร
      const verifyRes = await fetch("/api/auth/verify-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: inviteCode.trim().toUpperCase(),
          email: email.trim(),
          studentId: studentId.trim(),
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        setIsLoading(false);
        return alert(verifyData.error || "รหัสเชิญไม่ถูกต้อง");
      }

      // 2. รวมชื่อและนามสกุล แล้วสร้างบัญชีผ่าน Better-Auth
      const fullName = `${firstName.trim()} ${lastName.trim()}`;
      const { error: signUpError } = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: fullName,
        studentId: studentId.trim(),
      });

      if (signUpError) {
        setIsLoading(false);
        return alert(signUpError.message || "เกิดข้อผิดพลาดในการสร้างบัญชี");
      }

      // 3. ตัดสิทธิ์รหัสเชิญทันทีเมื่อสร้างบัญชีสำเร็จ (เปลี่ยน isUsed = true)
      await fetch("/api/auth/verify-invite", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode.trim().toUpperCase() }),
      });

      // 4. ส่งรหัส OTP 6 หลักไปยังอีเมลเพื่อยืนยันตัวตน
      const { error: otpError } = await authClient.emailOtp.sendVerificationOtp(
        {
          email: email.trim(),
          type: "email-verification",
        },
      );

      setIsLoading(false);
      if (otpError) {
        return alert(otpError.message || "ไม่สามารถส่งรหัส OTP ได้");
      }

      // ไปยังขั้นตอนกรอก OTP
      setStep(2);
    } catch (err) {
      console.error("Register Error:", err);
      setIsLoading(false);
      alert("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) return alert("กรุณากรอกรหัส OTP 6 หลัก");

    setIsLoading(true);

    const { error } = await authClient.emailOtp.verifyEmail({
      email: email.trim(),
      otp,
    });
    setIsLoading(false);

    if (error) return alert("รหัส OTP ไม่ถูกต้อง หรือหมดอายุแล้ว");

    // เมื่อยืนยัน OTP ผ่าน ส่งไปหน้ายอมรับข้อตกลง PDPA (Step 3) -> และไปหน้าสแกนใบหน้า (Step 4) ต่อทันที
    router.push("/onboarding/pdpa");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 font-sans p-4">
      <div className="w-full max-w-md bg-white p-8 border border-gray-100 rounded-2xl shadow-xl">
        {/* ส่วนหัว */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
            สมัครสมาชิก
          </h1>
          <p className="text-sm text-gray-500">
            {step === 1
              ? "กรอกรหัสเชิญและข้อมูลส่วนตัวเพื่อเข้าใช้งาน EventPass"
              : "ยืนยันตัวตนด้วยรหัส OTP ที่ส่งไปยังอีเมลของคุณ"}
          </p>
        </div>

        {/* ขั้นตอนที่ 1: กรอกข้อมูลสมัคร */}
        {step === 1 && (
          <form
            onSubmit={handleSignUpAndRequestOTP}
            className="flex flex-col gap-4"
          >
            {/* รหัสเชิญ */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                รหัสเชิญ (Invite Code)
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
                      d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="เช่น EVT-A1B2C3"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                />
              </div>
            </div>

            {/* ชื่อ และ นามสกุล (แยกช่องกรอก) */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  ชื่อ
                </label>
                <input
                  type="text"
                  placeholder="ชื่อจริง"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  นามสกุล
                </label>
                <input
                  type="text"
                  placeholder="นามสกุล"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            {/* รหัสประจำตัวนิสิต */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                รหัสประจำตัวนิสิต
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
                      d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
                    />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="เช่น 65xxxxxxxx"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
              </div>
            </div>

            {/* อีเมล */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                อีเมล (ต้องตรงกับที่ได้รับรหัสเชิญ)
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
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* รหัสผ่าน */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                ตั้งรหัสผ่าน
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
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all shadow-md disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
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
                  กำลังตรวจสอบข้อมูล...
                </>
              ) : (
                "ตรวจสอบรหัสเชิญและรับ OTP"
              )}
            </button>
          </form>
        )}

        {/* ขั้นตอนที่ 2: กรอกรหัส OTP */}
        {step === 2 && (
          <form
            onSubmit={handleVerifyOTP}
            className="flex flex-col gap-6 text-center"
          >
            <div className="bg-blue-50 text-blue-800 p-4 rounded-xl text-sm border border-blue-100">
              ระบบได้ส่งรหัส OTP 6 หลักไปที่อีเมล
              <br />
              <span className="font-bold text-base mt-1 block">{email}</span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                กรอกรหัส OTP 6 หลัก
              </label>
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                className="w-full text-center tracking-[0.5em] text-2xl font-bold py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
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
                    xmlns="http://www.w3.org/2000/svg"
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
                "ยืนยันรหัส OTP และดำเนินการต่อ"
              )}
            </button>
          </form>
        )}

        {/* ลิงก์สำหรับกลับไปหน้า Login */}
        <div className="flex items-center justify-center mt-8 pt-6 border-t border-gray-100 text-sm">
          <span className="text-gray-500 mr-2">มีบัญชีผู้ใช้งานอยู่แล้ว?</span>
          <Link
            href="/login"
            className="font-semibold text-blue-600 hover:text-blue-500 transition-colors"
          >
            เข้าสู่ระบบที่นี่
          </Link>
        </div>
      </div>
    </div>
  );
}
