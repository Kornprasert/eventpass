"use client";

import { useState } from "react";
import { authClient } from "@/lib/authClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  // ใช้ตัวแปร identifier เพื่อรับทั้งอีเมลหรือรหัสนิสิต
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier || !password) return alert("กรุณากรอกข้อมูลให้ครบ");

    setIsLoading(true);

    // ลอจิกจัดการ "รหัสนิสิต" หรือ "อีเมล"
    // ถ้าไม่มี @ แสดงว่าเป็นรหัสนิสิต ให้เติม @ku.th อัตโนมัติ (สมมติว่าเป็นโดเมนหลัก)
    const loginEmail = identifier.includes("@")
      ? identifier
      : `${identifier}@ku.th`;

    const { error } = await authClient.signIn.email({
      email: loginEmail,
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
    <div className="max-w-sm mx-auto mt-20 p-6 border rounded-lg shadow-sm bg-white">
      <h1 className="text-2xl font-bold mb-6 text-center">
        เข้าสู่ระบบ EventPass
      </h1>

      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            อีเมล หรือ รหัสนิสิต
          </label>
          <input
            type="text"
            placeholder="เช่น 6521650181 หรือ email@ku.th"
            className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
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
          {/* สามารถเพิ่มหน้า Forgot Password ในอนาคตได้ตรงนี้ */}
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