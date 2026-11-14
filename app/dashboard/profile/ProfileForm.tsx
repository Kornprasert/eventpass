// ไฟล์: app/dashboard/profile/ProfileForm.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ScanFace, ShieldOff, CheckCircle2, XCircle } from "lucide-react";

interface ProfileFormProps {
  user: {
    name: string;
    email: string;
    role: string;
    studentId?: string;
    hasFaceRegistered: boolean;
  };
}

export default function ProfileForm({ user }: ProfileFormProps) {
  const [name, setName] = useState(user.name);
  const [studentId, setStudentId] = useState(user.studentId || "");
  const [hasFace, setHasFace] = useState(user.hasFaceRegistered);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const router = useRouter();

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
    } catch {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsUpdating(false);
    }
  };

  // ฟังก์ชันเพิกถอนความยินยอม -> เมื่อสำเร็จจะเปลี่ยนปุ่มเป็น "สแกนใบหน้า" ทันที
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
        setHasFace(false); // สลับสถานะปุ่มเป็น "สแกนใบหน้า" ทันทีบนหน้าจอ
        router.refresh();
      } else {
        const data = await res.json();
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsRevoking(false);
    }
  };

  const isDataUnchanged =
    name === user.name && studentId === (user.studentId || "");

  return (
    <div className="space-y-6">
      {/* ส่วนที่ 1: แก้ไขข้อมูลทั่วไป */}
      <div className="bg-white p-6 border border-gray-200 rounded-2xl shadow-xs">
        <h2 className="text-xl font-bold mb-4 text-gray-900">ข้อมูลบัญชี</h2>

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              อีเมล
            </label>
            <input
              type="text"
              value={user.email}
              disabled
              className="w-full border border-gray-200 p-2.5 rounded-xl bg-gray-50 text-gray-500 cursor-not-allowed text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">
              อีเมลไม่สามารถเปลี่ยนแปลงได้
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              ชื่อ-นามสกุล
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isUpdating || isDataUnchanged}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed font-bold text-sm"
          >
            {isUpdating ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
          </button>
        </form>
      </div>

      {/* ส่วนที่ 2: สถานะการสแกนใบหน้า และปุ่มสลับ เพิกถอน <-> สแกนใบหน้า */}
      <div className="bg-white p-6 border border-gray-200 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold mb-1 text-gray-900">
            ข้อมูลใบหน้า (AI Face Matching)
          </h2>
          <p className="text-sm text-gray-600 mb-3">
            ใช้สำหรับค้นหาและปลดเบลอใบหน้าของคุณในรูปภาพกิจกรรมตามมาตรฐาน PDPA
          </p>

          {hasFace ? (
            <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-3.5 py-1.5 rounded-full text-xs font-bold border border-green-200">
              <CheckCircle2 className="w-4 h-4" /> ลงทะเบียนใบหน้าครบ 5 มุมแล้ว
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-700 px-3.5 py-1.5 rounded-full text-xs font-bold border border-gray-200">
              <XCircle className="w-4 h-4 text-gray-500" />{" "}
              ยังไม่ได้ลงทะเบียนใบหน้า (หรือเพิกถอนแล้ว)
            </span>
          )}
        </div>

        {/* ปุ่มเดียวกันที่สลับสถานะระหว่าง "เพิกถอนความยินยอม" กับ "สแกนใบหน้า" */}
        <div className="flex gap-2">
          {hasFace ? (
            <button
              type="button"
              onClick={handleRevokeConsent}
              disabled={isRevoking}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl transition whitespace-nowrap text-sm font-bold text-white shadow-xs cursor-pointer ${
                isRevoking
                  ? "bg-red-400 cursor-not-allowed"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              <ShieldOff className="w-4 h-4" />
              {isRevoking ? "กำลังลบข้อมูล..." : "เพิกถอนความยินยอม"}
            </button>
          ) : (
            <Link
              href="/onboarding/face-scan"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl transition whitespace-nowrap text-sm font-bold text-center shadow-xs"
            >
              <ScanFace className="w-4 h-4" />
              สแกนใบหน้า
            </Link>
          )}
        </div>
      </div>

      <div className="pt-2">
        <Link
          href="/dashboard"
          className="text-gray-500 hover:text-gray-800 text-sm font-semibold transition"
        >
          ← กลับหน้า Dashboard
        </Link>
      </div>
    </div>
  );
}
