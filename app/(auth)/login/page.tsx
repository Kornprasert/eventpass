"use client";

import { useState } from "react";
import { authClient } from "@/lib/authClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  // เปลี่ยนชื่อ state เป็น email ให้ตรงกับการใช้งานจริง
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) return alert("กรุณากรอกข้อมูลให้ครบ");

    setIsLoading(true);

    // ใช้อีเมลที่ผู้ใช้กรอกเข้ามาตรงๆ โดยไม่มีการเติม @ku.th อัตโนมัติ
    const { error } = await authClient.signIn.email({
      email: email,
      password: password,
    });

    setIsLoading(false);

    if (error) {
      alert("เข้าสู่ระบบไม่สำเร็จ: ข้อมูลไม่ถูกต้อง");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="max-w-sm mx-auto mt-20 p-6 border rounded-lg shadow-sm bg-white font-sans">
      <h1 className="text-2xl font-bold mb-6 text-center">
        เข้าสู่ระบบ EventPass
      </h1>

      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">อีเมล</label>
          <input
            type="email"
            placeholder="กรอกอีเมลของคุณ"
            className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">รหัสผ่าน</label>
          <input
            type="password"
            placeholder="รหัสผ่านของคุณ"
            className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="w-full bg-blue-600 text-white p-2 rounded font-bold hover:bg-blue-700 disabled:bg-gray-400 mt-2"
        >
          {isLoading ? "กำลังตรวจสอบ..." : "เข้าสู่ระบบ"}
        </button>

        <div className="flex justify-between text-sm mt-2">
          <Link href="/register" className="text-blue-500 hover:underline">
            สมัครสมาชิกใหม่
          </Link>
          <Link
            href="/forgot-password"
            className="text-gray-500 hover:underline"
          >
            ลืมรหัสผ่าน?
          </Link>
        </div>
      </div>
    </div>
  );
}