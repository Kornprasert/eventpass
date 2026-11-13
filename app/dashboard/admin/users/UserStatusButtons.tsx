"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";

export default function UserStatusButtons({
  userId,
  userName,
}: {
  userId: string;
  userName: string;
}) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDeleteUser = async () => {
    if (
      !window.confirm(
        `⚠️ คำเตือน!\nคุณกำลังจะลบบัญชีของ "${userName}"\nข้อมูลทั้งหมดรวมถึงรูปภาพใบหน้าจะถูกลบอย่างถาวร ยืนยันหรือไม่?`,
      )
    )
      return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/user/${userId}/status`, {
        method: "DELETE", // เปลี่ยนเป็นยิง DELETE เพื่อสื่อความหมายตรงไปตรงมา
      });

      if (res.ok) {
        alert("ลบบัญชีผู้ใช้เรียบร้อยแล้ว");
        router.refresh();
      } else {
        const data = await res.json();
        alert("เกิดข้อผิดพลาด: " + data.error);
        setIsDeleting(false);
      }
    } catch (error) {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
      setIsDeleting(false);
    }
  };

  return (
    <button
      onClick={handleDeleteUser}
      disabled={isDeleting}
      className="inline-flex items-center justify-center gap-1.5 border border-red-200 text-red-600 bg-red-50 px-3 py-1.5 rounded-lg text-sm font-bold hover:bg-red-100 hover:border-red-300 focus:ring-4 focus:ring-red-100 transition disabled:opacity-50"
      title={`ลบบัญชี ${userName}`}
    >
      {isDeleting ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" /> กำลังลบ...
        </>
      ) : (
        <>
          <Trash2 className="w-4 h-4" /> ลบบัญชีผู้ใช้
        </>
      )}
    </button>
  );
}