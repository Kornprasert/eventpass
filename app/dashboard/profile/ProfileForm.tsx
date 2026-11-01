"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    role: string;
    approvalStatus: string | null;
    studentId?: string;
  };
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const [name, setName] = useState(user.name);
  const [studentId, setStudentId] = useState(user.studentId || "");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const router = useRouter();

  // ฟังก์ชันอัปเดตชื่อและรหัสนักศึกษา
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      const res = await fetch("/api/user/update-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, studentId }),
      });

      if (res.ok) {
        alert("อัปเดตข้อมูลเรียบร้อยแล้ว");
        router.refresh();
      } else {
        const data = await res.json();
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch (error) {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsUpdating(false);
    }
  };

  // ฟังก์ชันเพิกถอนความยินยอม
  const handleRevokeConsent = async () => {
    const confirmDelete = window.confirm(
      "คุณแน่ใจหรือไม่ที่จะเพิกถอนความยินยอม?\n\nระบบจะลบข้อมูลใบหน้าของคุณทิ้งถาวร และรูปภาพที่เคยปลดล็อกจะกลับไปเบลอเหมือนเดิม",
    );

    if (!confirmDelete) return;

    setIsRevoking(true);

    try {
      const res = await fetch("/api/user/revoke-consent", {
        method: "DELETE",
      });

      if (res.ok) {
        alert("เพิกถอนความยินยอมและลบข้อมูลใบหน้าสำเร็จ");
        router.refresh();
      } else {
        const data = await res.json();
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch (error) {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsRevoking(false);
    }
  };

  const roleLabel =
    user.role === "admin"
      ? "ผู้ดูแลระบบ (Admin)"
      : user.role === "member"
        ? "สมาชิกองค์กร (Member)"
        : "ผู้ชม (Guest)";

  // เช็คว่าข้อมูลไม่มีการเปลี่ยนแปลงหรือไม่ (เพื่อใช้ปิดปุ่มบันทึก)
  const isDataUnchanged =
    name === user.name && studentId === (user.studentId || "");

  return (
    <div className="space-y-6">
      {/* ส่วนที่ 1: แก้ไขข้อมูลทั่วไป */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm">
        <h2 className="text-xl font-bold mb-4">ข้อมูลบัญชี</h2>

        {/* แก้ไข onSubmit เป็น handleUpdateProfile */}
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              อีเมล
            </label>
            <input
              type="text"
              value={user.email}
              disabled
              className="w-full border border-gray-200 p-2 rounded bg-gray-50 text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-400 mt-1">
              อีเมลไม่สามารถเปลี่ยนแปลงได้
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              สถานะผู้ใช้งาน
            </label>
            <input
              type="text"
              value={roleLabel}
              disabled
              className="w-full border border-gray-200 p-2 rounded bg-gray-50 text-gray-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อ-นามสกุล
            </label>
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
            disabled={isUpdating || isDataUnchanged}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed font-medium text-sm"
          >
            {isUpdating ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
          </button>
        </form>
      </div>

      {/* ส่วนที่ 2: สถานะการสแกนใบหน้า */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold mb-2">
            ข้อมูลใบหน้า (AI Face Matching)
          </h2>
          <p className="text-sm text-gray-600 mb-3">
            ใช้สำหรับยืนยันตัวตนในระบบกรองรูปภาพของงานอีเวนต์
          </p>

          {user.approvalStatus === "APPROVED" ? (
            <span className="inline-flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-bold border border-green-200">
              ✅ ลงทะเบียนใบหน้าเรียบร้อยแล้ว
            </span>
          ) : user.approvalStatus === "PENDING" ? (
            <span className="inline-flex items-center gap-1 bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-bold border border-yellow-200">
              ⏳ รอการตรวจสอบจากแอดมิน
            </span>
          ) : user.approvalStatus === "REJECTED" ? (
            <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-bold border border-red-200">
              ❌ ข้อมูลไม่ผ่านการอนุมัติ
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm font-bold border border-gray-200">
              ❌ ยังไม่ได้ลงทะเบียนใบหน้า
            </span>
          )}
        </div>

        <div className="flex gap-2">
          {user.approvalStatus === "APPROVED" ||
          user.approvalStatus === "PENDING" ? (
            <button
              onClick={handleRevokeConsent}
              disabled={isRevoking}
              className={`px-5 py-2 rounded transition whitespace-nowrap text-sm font-medium text-white ${
                isRevoking
                  ? "bg-red-400 cursor-not-allowed"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {isRevoking ? "กำลังลบข้อมูล..." : "เพิกถอนความยินยอม"}
            </button>
          ) : (
            <Link
              href="/onboarding/face-scan"
              className="bg-gray-800 text-white px-5 py-2 rounded hover:bg-gray-900 transition whitespace-nowrap text-sm font-medium text-center"
            >
              ไปสแกนใบหน้า
            </Link>
          )}
        </div>
      </div>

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