"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient"; // นำเข้า authClient

export default function EventSearchPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<string | null>(null);
  
  // ดึงข้อมูล Session จาก Better Auth
  const { data: session, isPending } = authClient.useSession();

  const handleStartSearch = async () => {
    // กันเหนียวฝั่งหน้าเว็บ ถ้ายังไม่ล็อกอินให้เด้งไปหน้า Login
    if (!session) {
      router.push("/login");
      return;
    }

    setIsSearching(true);
    setSearchResult(null);

    try {
      const res = await fetch(`/api/events/${eventId}/search`, {
        method: "POST",
        // ไม่ต้องแนบ body: { userId: ... } แล้ว เพราะ API จะอ่านจาก Cookie เอง
      });

      const data = await res.json();
      
      if (res.ok) {
        setSearchResult(data.message);
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSearching(false);
    }
  };

  if (isPending) return <div className="p-8 text-center">กำลังโหลดข้อมูลผู้ใช้...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm p-8 text-center border">
        {/* ... (โค้ด UI แสดงข้อความและปุ่มค้นหาเหมือนเดิม) ... */}
        
        {/* ตัวอย่างการแสดงชื่อผู้ใช้งานเพื่อยืนยันว่าดึง Session มาถูก */}
        {session && (
          <p className="mt-4 text-sm text-gray-500">
            กำลังค้นหาในนาม: <strong>{session.user.name}</strong>
          </p>
        )}
      </div>
    </div>
  );
}