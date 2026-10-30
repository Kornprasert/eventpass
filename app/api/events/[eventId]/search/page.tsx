"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

export default function EventSearchPage() {
  const params = useParams();
  const eventId = params.eventId as string;

  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<string | null>(null);
  
  // สมมติว่าดึงมาจาก Context หรือ Session (ในระบบจริงให้ดึงจาก auth)
  const mockUserId = "cuid-user-1234"; 

  const handleStartSearch = async () => {
    setIsSearching(true);
    setSearchResult(null);

    try {
      const res = await fetch(`/api/events/${eventId}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: mockUserId })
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

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm p-8 text-center border">
        <h1 className="text-2xl font-bold mb-4">ค้นหารูปภาพของคุณในกิจกรรม</h1>
        <p className="text-gray-600 mb-8">
          ระบบ AI จะนำใบหน้าทั้ง 5 มุมของคุณไปเทียบกับรูปภาพทั้งหมดในงาน<br/>
          หากค้นพบ ระบบจะส่งให้ผู้ดูแลระบบยืนยันความถูกต้องก่อนเพื่อป้องกันความผิดพลาด
        </p>

        {!searchResult ? (
          <button 
            onClick={handleStartSearch}
            disabled={isSearching}
            className={`px-8 py-3 text-lg font-bold text-white rounded-full shadow-md transition-all ${
              isSearching 
                ? "bg-gray-400 cursor-not-allowed animate-pulse" 
                : "bg-blue-600 hover:bg-blue-700 hover:scale-105"
            }`}
          >
            {isSearching ? "🤖 AI กำลังสแกนหาใบหน้าของคุณ..." : "เริ่มค้นหารูปของฉัน"}
          </button>
        ) : (
          <div className="p-6 bg-green-50 border border-green-200 rounded-lg">
            <h2 className="text-xl font-bold text-green-700 mb-2">ค้นหาสำเร็จ!</h2>
            <p className="text-green-800">{searchResult}</p>
            <p className="text-sm text-green-600 mt-4">
              คุณสามารถกลับมาตรวจสอบสถานะรูปภาพของคุณได้ที่หน้านี้ในภายหลัง
            </p>
          </div>
        )}
      </div>

      {/* พื้นที่จำลองแสดงสถานะรูปภาพของผู้ใช้ (ดึงข้อมูลจาก Database มาแสดงได้ในอนาคต) */}
      <div className="max-w-3xl mx-auto mt-8">
        <h3 className="font-bold text-lg mb-4 text-gray-700">สถานะรูปภาพของคุณ</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded shadow-sm">
            <p className="text-sm text-gray-500 font-semibold">รอ Admin ยืนยัน</p>
            <p className="text-2xl font-bold text-yellow-600">3 รูป</p>
          </div>
          <div className="p-4 bg-blue-50 border-l-4 border-blue-500 rounded shadow-sm">
            <p className="text-sm text-gray-500 font-semibold">รอคุณกดยืนยัน</p>
            <p className="text-2xl font-bold text-blue-600">0 รูป</p>
          </div>
          <div className="p-4 bg-green-50 border-l-4 border-green-500 rounded shadow-sm">
            <p className="text-sm text-gray-500 font-semibold">ปลดล็อกแล้ว</p>
            <p className="text-2xl font-bold text-green-600">0 รูป</p>
          </div>
        </div>
      </div>
    </div>
  );
}