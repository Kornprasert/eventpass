// ไฟล์: app/(auth)/register/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [inviteCode, setInviteCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleVerifyInviteAndRequestOTP = async (e: React.FormEvent) => {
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
      // ตรวจสอบรหัสเชิญ + เช็กข้อมูลซ้ำ + ส่ง OTP (โดยยังไม่สร้าง User ลงฐานข้อมูล!)
      const verifyRes = await fetch("/api/auth/verify-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REQUEST_OTP",
          code: inviteCode.trim().toUpperCase(),
          email: email.trim().toLowerCase(),
          studentId: studentId.trim(),
        }),
      });

      const verifyData = await verifyRes.json();
      setIsLoading(false);

      if (!verifyRes.ok) {
        return alert(verifyData.error || "รหัสเชิญหรือข้อมูลไม่ถูกต้อง");
      }

      // ไปยังหน้ากรอก OTP (Step 2)
      setStep(2);
    } catch (err) {
      console.error("Register Step 1 Error:", err);
      setIsLoading(false);
      alert("ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || otp.length !== 6) return alert("กรุณากรอกรหัส OTP 6 หลัก");

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/verify-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY_OTP",
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
        }),
      });

      const data = await res.json();
      setIsLoading(false);

      if (!res.ok) {
        return alert(data.error || "รหัส OTP ไม่ถูกต้อง หรือหมดอายุแล้ว");
      }

      // เก็บข้อมูลการสมัครไว้ใน sessionStorage ชั่วคราว (All-or-Nothing)
      // จะถูกนำไปสร้าง User จริงก็ต่อเมื่อสแกนหน้า 5 มุมผ่านแล้วเท่านั้น!
      const pendingRegistration = {
        inviteCode: inviteCode.trim().toUpperCase(),
        name: `${firstName.trim()} ${lastName.trim()}`,
        studentId: studentId.trim(),
        email: email.trim().toLowerCase(),
        password,
        otpVerified: true,
        pdpaAccepted: false,
      };

      sessionStorage.setItem(
        "pendingRegistration",
        JSON.stringify(pendingRegistration),
      );

      router.push("/onboarding/pdpa");
    } catch (err) {
      console.error("Verify OTP Error:", err);
      setIsLoading(false);
      alert("เกิดข้อผิดพลาดในการตรวจสอบ OTP");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 font-sans p-4">
      <div className="w-full max-w-md bg-white p-8 border border-gray-100 rounded-2xl shadow-xl">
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

        {step === 1 && (
          <form
            onSubmit={handleVerifyInviteAndRequestOTP}
            className="flex flex-col gap-4"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                รหัสเชิญ (Invite Code)
              </label>
              <input
                type="text"
                placeholder="เช่น EVT-A1B2C3"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
              />
            </div>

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

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                รหัสประจำตัวนิสิต
              </label>
              <input
                type="text"
                placeholder="เช่น 65xxxxxxxx"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                อีเมล (ต้องตรงกับที่ได้รับรหัสเชิญ)
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                ตั้งรหัสผ่าน
              </label>
              <input
                type="password"
                placeholder="อย่างน้อย 8 ตัวอักษร"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-md disabled:bg-blue-400"
            >
              {isLoading
                ? "กำลังตรวจสอบข้อมูล..."
                : "ตรวจสอบรหัสเชิญและรับ OTP"}
            </button>
          </form>
        )}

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
                className="w-full text-center tracking-[0.5em] text-2xl font-bold py-3 bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otp.length !== 6}
              className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2.5 rounded-xl font-bold text-sm hover:bg-green-700 transition-all shadow-md disabled:bg-green-400"
            >
              {isLoading ? "กำลังตรวจสอบ..." : "ยืนยันรหัส OTP และดำเนินการต่อ"}
            </button>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs text-gray-500 hover:text-gray-700 underline"
            >
              กลับไปแก้ไขข้อมูลหรือขอรหัส OTP ใหม่
            </button>
          </form>
        )}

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