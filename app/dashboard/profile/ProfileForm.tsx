"use client";

import { useState } from "react";
import { authClient } from "@/lib/authClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    role: string;
    isFaceRegistered: boolean;
  };
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const [name, setName] = useState(user.name);
  const [isUpdating, setIsUpdating] = useState(false);
  const router = useRouter();

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    
    // อัปเดตชื่อผ่าน Better Auth
    const { error } = await authClient.updateUser({ name: name });
    
    setIsUpdating(false);

    if (error) {
      alert("เกิดข้อผิดพลาด: " + error.message);
    } else {
      alert("อัปเดตชื่อเรียบร้อยแล้ว");
      router.refresh(); 
    }
  };

  const roleLabel =
    user.role === "admin"
      ? "ผู้ดูแลระบบ (Admin)"
      : user.role === "member"
      ? "สมาชิกองค์กร (Member)"
      : "ผู้ชม (Guest)";

  return (
    <div className="space-y-6">
      {/* ส่วนที่ 1: แก้ไขข้อมูลทั่วไป */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4">ข้อมูลบัญชี</h2>
        <form onSubmit={handleUpdateName} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">อีเมล</label>
            <input 
              type="text" 
              value={user.email} 
              disabled 
              className="w-full border border-gray-200 p-2 rounded bg-gray-50 text-gray-500 cursor-not-allowed" 
            />
            <p className="text-xs text-gray-400 mt-1">อีเมลไม่สามารถเปลี่ยนแปลงได้</p>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">สถานะผู้ใช้งาน</label>
            <input 
              type="text" 
              value={roleLabel} 
              disabled 
              className="w-full border border-gray-200 p-2 rounded bg-gray-50 text-gray-500 cursor-not-allowed" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อ-นามสกุล</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 p-2 rounded focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={isUpdating || name === user.name} 
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium text-sm"
          >
            {isUpdating ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
          </button>
        </form>
      </div>

      {/* ส่วนที่ 2: สถานะการสแกนใบหน้า */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold mb-2">ข้อมูลใบหน้า (AI Face Matching)</h2>
          <p className="text-sm text-gray-600 mb-3">
            ใช้สำหรับยืนยันตัวตนในระบบกรองรูปภาพของงานอีเวนต์
          </p>
          {user.isFaceRegistered ? (
            <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-bold border border-green-200">
              ✅ ลงทะเบียนใบหน้าเรียบร้อยแล้ว
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-bold border border-red-200">
              ❌ ยังไม่ได้ลงทะเบียนใบหน้า
            </span>
          )}
        </div>
        
        <Link
          href="/onboarding/face-scan"
          className="bg-gray-800 text-white px-5 py-2 rounded hover:bg-gray-900 transition whitespace-nowrap text-sm font-medium text-center"
        >
          {user.isFaceRegistered ? "อัปเดตใบหน้าใหม่" : "ไปสแกนใบหน้า"}
        </Link>
      </div>

      {/* ปุ่มกลับไป Dashboard */}
      <div className="pt-4">
        <Link 
          href="/dashboard" 
          className="text-gray-500 hover:text-gray-800 text-sm font-medium transition"
        >
          ← กลับหน้า Dashboard
        </Link>
      </div>
    </div>
  );
}