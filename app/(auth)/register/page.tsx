"use client";
import { useState } from "react";
import { authClient } from "@/lib/authClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignUpAndRequestOTP = async () => {
    if (!email || !password || !fullName || !studentId)
      return alert("กรอกข้อมูลให้ครบ");
    setIsLoading(true);

    const { error: signUpError } = await authClient.signUp.email({
      email,
      password,
      name: fullName,
    });
    if (signUpError) {
      setIsLoading(false);
      return alert(signUpError.message);
    }

    const { error: otpError } = await authClient.emailOtp.sendVerificationOtp({
      email,
      type: "email-verification",
    });
    setIsLoading(false);
    if (otpError) return alert(otpError.message);

    setStep(2);
  };

  const handleVerifyOTP = async () => {
    if (!otp) return alert("กรอกรหัส 6 หลัก");
    setIsLoading(true);

    const { error } = await authClient.emailOtp.verifyEmail({ email, otp });
    setIsLoading(false);
    if (error) return alert("OTP ไม่ถูกต้อง");

    // พอ OTP ผ่าน ให้เตะไปหน้า Onboarding แรกทันที
    router.push("/onboarding/pdpa");
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded-lg bg-white shadow-sm">
      <h1 className="text-2xl font-bold mb-4 text-center">สมัครสมาชิก</h1>

      {step === 1 && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="ชื่อ-นามสกุล"
            className="border p-2 rounded"
            onChange={(e) => setFullName(e.target.value)}
          />
          <input
            type="text"
            placeholder="รหัสประจำตัว"
            className="border p-2 rounded"
            onChange={(e) => setStudentId(e.target.value)}
          />
          <input
            type="email"
            placeholder="Email"
            className="border p-2 rounded"
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="รหัสผ่าน"
            className="border p-2 rounded"
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            onClick={handleSignUpAndRequestOTP}
            disabled={isLoading}
            className="bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition disabled:bg-blue-400"
          >
            {isLoading ? "รอสักครู่..." : "รับ OTP"}
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-3 text-center">
          <p className="text-gray-600">
            ส่ง OTP ไปที่{" "}
            <span className="font-semibold text-black">{email}</span>
          </p>
          <input
            type="text"
            maxLength={6}
            placeholder="000000"
            className="border p-3 rounded text-center tracking-widest text-xl outline-blue-500"
            onChange={(e) => setOtp(e.target.value)}
          />
          <button
            onClick={handleVerifyOTP}
            disabled={isLoading}
            className="bg-green-600 text-white p-2 rounded hover:bg-green-700 transition disabled:bg-green-400"
          >
            {isLoading ? "ตรวจสอบ..." : "ยืนยัน OTP"}
          </button>
        </div>
      )}

      {/* ลิงก์สำหรับกลับไปหน้า Login */}
      <div className="mt-6 text-center text-sm text-gray-500 border-t pt-4">
        มีบัญชีผู้ใช้งานอยู่แล้ว?{" "}
        <Link
          href="/login"
          className="text-blue-600 hover:text-blue-800 hover:underline font-medium"
        >
          เข้าสู่ระบบ
        </Link>
      </div>
    </div>
  );
}
