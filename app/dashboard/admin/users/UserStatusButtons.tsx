"use client";

import { useRouter } from "next/navigation";

export default function UserStatusButtons({ user }: { user: any }) {
  const router = useRouter();

  const handleUpdateStatus = async (userId: string, newStatus: string) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ที่จะเปลี่ยนสถานะผู้ใช้นี้เป็น ${newStatus}?`)) return;

    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        alert("อัปเดตสถานะเรียบร้อยแล้ว");
        router.refresh(); // สั่งรีเฟรชหน้าเว็บเพื่อดึงข้อมูลจาก Database ใหม่
      } else {
        const data = await res.json();
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch (error) {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    }
  };

  if (user.approvalStatus === "PENDING") {
    return (
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => handleUpdateStatus(user.id, "APPROVED")}
          className="bg-blue-600 text-white px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-blue-700 transition"
        >
          อนุมัติ
        </button>
        <button
          onClick={() => handleUpdateStatus(user.id, "REJECTED")}
          className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-gray-200 transition"
        >
          ไม่อนุมัติ
        </button>
      </div>
    );
  }

  if (user.approvalStatus === "APPROVED") {
    return (
      <button
        onClick={() => handleUpdateStatus(user.id, "SUSPENDED")}
        className="border border-red-200 text-red-600 bg-red-50 px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-red-100 transition"
      >
        ระงับบัญชี
      </button>
    );
  }

  return (
    <button
      onClick={() => handleUpdateStatus(user.id, "APPROVED")}
      className="border border-green-200 text-green-600 bg-green-50 px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-green-100 transition"
    >
      ปลดระงับ
    </button>
  );
}