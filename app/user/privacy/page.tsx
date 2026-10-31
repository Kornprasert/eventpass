"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PrivacySettingsPage() {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleRevokeConsent = async () => {
    setIsDeleting(true);
    
    try {
      const res = await fetch("/api/user/revoke-consent", {
        method: "DELETE"
      });
      
      const data = await res.json();
      
      if (res.ok) {
        alert(data.message);
        router.push("/events"); // ลบเสร็จให้เตะกลับไปหน้าแรก
      } else {
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch (error) {
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsDeleting(false);
      setShowConfirm(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border p-8">
        <h1 className="text-2xl font-bold mb-6 border-b pb-4">ตั้งค่าความเป็นส่วนตัว (PDPA)</h1>
        
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">ข้อมูลใบหน้าของคุณ (Face Vectors)</h2>
          <p className="text-gray-600 text-sm mb-4">
            ระบบ EventPass ได้ทำการเข้ารหัสใบหน้าของคุณเป็นชุดตัวเลข (Vector) เพื่อใช้สำหรับค้นหาและปลดล็อกรูปภาพในกิจกรรมต่างๆ 
            ข้อมูลเหล่านี้ถูกจัดเก็บอย่างปลอดภัยและไม่มีการเปิดเผยต่อบุคคลที่สาม
          </p>
          <div className="p-4 bg-blue-50 text-blue-800 rounded-md text-sm border border-blue-100">
            สถานะปัจจุบัน: <strong>จัดเก็บและใช้งานอยู่ (Active)</strong>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="border border-red-200 rounded-xl p-6 bg-red-50 mt-10">
          <h2 className="text-lg font-bold text-red-700 mb-2">พื้นที่อันตราย (Danger Zone)</h2>
          <p className="text-sm text-red-600 mb-4">
            หากคุณเพิกถอนความยินยอม ระบบจะดำเนินการดังนี้ทันที:
            <ul className="list-disc ml-5 mt-2 space-y-1">
              <li>ลบข้อมูล Face Vector ทั้ง 5 มุมของคุณทิ้งอย่างถาวร</li>
              <li>รูปภาพของคุณที่เคยถูกปลดล็อกในทุกงานกิจกรรม จะกลับไปเบลอเหมือนเดิม</li>
              <li>คุณจะต้องถ่ายรูปยืนยันตัวตนใหม่ทั้งหมด หากต้องการใช้งานอีกครั้ง</li>
            </ul>
          </p>
          
          {!showConfirm ? (
            <button 
              onClick={() => setShowConfirm(true)}
              className="px-6 py-2 bg-white text-red-600 border border-red-300 font-bold rounded hover:bg-red-100 transition"
            >
              เพิกถอนความยินยอมและลบข้อมูล
            </button>
          ) : (
            <div className="flex items-center gap-4 bg-white p-4 rounded-lg shadow-sm border border-red-200">
              <p className="font-bold text-red-700">คุณแน่ใจหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้</p>
              <button 
                onClick={handleRevokeConsent}
                disabled={isDeleting}
                className={`px-4 py-2 text-white font-bold rounded ${isDeleting ? "bg-red-400" : "bg-red-600 hover:bg-red-700"}`}
              >
                {isDeleting ? "กำลังลบ..." : "ยืนยันการลบ"}
              </button>
              <button 
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 bg-gray-200 text-gray-700 font-bold rounded hover:bg-gray-300"
              >
                ยกเลิก
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}