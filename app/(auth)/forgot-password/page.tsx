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
  const handleRequestOTP = async () => {
    if (!email) return alert("กรุณากรอกอีเมล");
    
    setIsLoading(true);
    const { error } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "forget-password", // ระบบจะรู้ทันทีว่านี่คือ OTP สำหรับรีเซ็ตรหัส
    });
    setIsLoading(false);

    if (error) return alert("ไม่สามารถส่งรหัสได้: " + error.message);
    setStep(2);
  };

  // --- Step 2: ตรวจสอบ OTP ก่อนให้ตั้งรหัสใหม่ ---
  const handleVerifyOTP = async () => {
    if (!otp) return alert("กรุณากรอกรหัส 6 หลัก");

    setIsLoading(true);
    // เช็กว่า OTP ถูกต้องไหม (แต่ยังไม่เปลี่ยนรหัส)
    const { error } = await authClient.emailOtp.checkVerificationOtp({
      email,
      otp,
      type: "forget-password",
    });
    setIsLoading(false);

    if (error) return alert("รหัส OTP ไม่ถูกต้อง หรือหมดอายุแล้ว");
    setStep(3); // รหัสถูก ถึงจะอนุญาตให้ไปหน้าตั้งรหัสผ่านใหม่
  };

  // --- Step 3: อัปเดตรหัสผ่านใหม่ลง Database ---
  const handleResetPassword = async () => {
    if (newPassword.length < 8) return alert("รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร");

    setIsLoading(true);
    // คำสั่งนี้จะทำการเปลี่ยนรหัสผ่านในตาราง User ให้ทันที
    const { error } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password: newPassword,
    });
    setIsLoading(false);

    if (error) {
      alert("เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน: " + error.message);
    } else {
      setStep(4); // เปลี่ยนรหัสผ่านสำเร็จ
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-20 p-6 border rounded-lg shadow-sm bg-white">
      <h1 className="text-2xl font-bold mb-6 text-center text-blue-600">รีเซ็ตรหัสผ่าน</h1>

      {/* Step 1: กรอกอีเมล */}
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-gray-600">กรุณากรอกอีเมลของคุณ ระบบจะส่งรหัส OTP ไปให้เพื่อยืนยันตัวตน</p>
          <input 
            type="email" placeholder="อีเมล" className="border p-2 rounded" 
            value={email} onChange={e => setEmail(e.target.value)} 
          />
          <button onClick={handleRequestOTP} disabled={isLoading} className="bg-blue-600 text-white p-2 rounded font-bold">
            {isLoading ? "กำลังส่ง..." : "ส่งรหัส OTP"}
          </button>
          <Link href="/login" className="text-sm text-center text-gray-500 hover:underline">กลับไปหน้าเข้าสู่ระบบ</Link>
        </div>
      )}

      {/* Step 2: กรอก OTP */}
      {step === 2 && (
        <div className="flex flex-col gap-4 text-center">
          <p className="text-sm">รหัส 6 หลักส่งไปที่ <br/><b>{email}</b></p>
          <input 
            type="text" maxLength={6} placeholder="000000" className="border p-3 rounded text-center tracking-[0.5em] text-xl" 
            value={otp} onChange={e => setOtp(e.target.value)} 
          />
          <button onClick={handleVerifyOTP} disabled={isLoading} className="bg-green-600 text-white p-2 rounded font-bold">
            {isLoading ? "กำลังตรวจสอบ..." : "ตรวจสอบรหัส OTP"}
          </button>
        </div>
      )}

      {/* Step 3: ตั้งรหัสผ่านใหม่ */}
      {step === 3 && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-green-600 font-bold text-center">ยืนยันตัวตนสำเร็จ!</p>
          <label className="text-sm font-medium">ตั้งรหัสผ่านใหม่</label>
          <input 
            type="password" placeholder="อย่างน้อย 8 ตัวอักษร" className="border p-2 rounded" 
            value={newPassword} onChange={e => setNewPassword(e.target.value)} 
          />
          <button onClick={handleResetPassword} disabled={isLoading} className="bg-black text-white p-2 rounded font-bold">
            {isLoading ? "กำลังอัปเดต..." : "เปลี่ยนรหัสผ่าน"}
          </button>
        </div>
      )}

      {/* Step 4: เสร็จสิ้น */}
      {step === 4 && (
        <div className="text-center py-6">
          <div className="text-4xl mb-4">✅</div>
          <h2 className="font-bold text-lg mb-2">เปลี่ยนรหัสผ่านสำเร็จ</h2>
          <p className="text-sm text-gray-600 mb-6">คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที</p>
          <Link href="/login" className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700">
            ไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      )}
    </div>
  );
}