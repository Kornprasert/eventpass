// ไฟล์: app/dashboard/admin/users/UserStatusButtons.tsx (หรือโฟลเดอร์ที่คุณวาง AdminUsersPage ไว้)
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
        `คุณแน่ใจหรือไม่ที่จะลบบัญชีของ "${userName}"?\nข้อมูลใบหน้าและประวัติการปลดล็อกทั้งหมดของผู้ใช้นี้จะถูกลบอย่างถาวร`,
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });

      const data = await res.json();

      if (res.ok) {
        router.refresh();
      } else {
        alert(data.error || "ไม่สามารถลบบัญชีผู้ใช้ได้");
      }
    } catch {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDeleteUser}
      disabled={isDeleting}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50 cursor-pointer"
    >
      {isDeleting ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          กำลังลบ...
        </>
      ) : (
        <>
          <Trash2 className="w-3.5 h-3.5" />
          ลบบัญชีผู้ใช้
        </>
      )}
    </button>
  );
}
