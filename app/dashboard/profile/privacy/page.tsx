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
        router.push("/dashboard/profile"); // กลับไปหน้าโปรไฟล์หลัก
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
    <div className="p-8 font-sans max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 border-b pb-4 text-gray-800">
        ตั้งค่าความเป็นส่วนตัว (PDPA)
      </h1>
      
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">ข้อมูลใบหน้าของคุณ (Face Vectors)</h2>
        <p className="text-gray-600 text-sm mb-4 leading-relaxed">
          ระบบ EventPass ได้ทำการเข้ารหัสใบหน้าของคุณเป็นชุดตัวเลข (Vector) เพื่อใช้สำหรับค้นหาและปลดล็อกรูปภาพในกิจกรรมต่างๆ 
          ข้อมูลเหล่านี้ถูกจัดเก็บอย่างปลอดภัยตามมาตรฐาน PDPA และจะไม่มีการเปิดเผยต่อบุคคลที่สามโดยเด็ดขาด
        </p>
        <div className="p-4 bg-blue-50 text-blue-800 rounded-lg text-sm border border-blue-100 flex items-center gap-3">
           <span className="text-xl">🛡️</span>
           <span>สถานะปัจจุบัน: <strong>ข้อมูลใบหน้าของคุณกำลังถูกใช้งานในระบบ</strong></span>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="border border-red-200 rounded-xl p-6 bg-red-50 mt-10 shadow-sm">
        <h2 className="text-lg font-bold text-red-700 mb-2 flex items-center gap-2">
          <span>⚠️</span> พื้นที่อันตราย (Danger Zone)
        </h2>
        <p className="text-sm text-red-600 mb-4">
          หากคุณเพิกถอนความยินยอม ระบบจะดำเนินการดังนี้ทันทีโดยไม่สามารถกู้คืนได้:
        </p>
        <ul className="list-disc ml-5 mt-2 space-y-1 text-sm text-red-600 mb-6">
          <li>ลบข้อมูล Face Vector ทั้ง 5 มุมของคุณทิ้งอย่างถาวร</li>
          <li>รูปภาพของคุณที่เคยถูกปลดล็อกในทุกงานกิจกรรม จะถูกปลดแท็กและกลับไปเบลอเหมือนเดิม</li>
          <li>คุณจะต้องทำการ "สแกนใบหน้าเพื่อลงทะเบียนใหม่" หากต้องการใช้งานระบบค้นหาอีกครั้ง</li>
        </ul>
        
        {!showConfirm ? (
          <button 
            onClick={() => setShowConfirm(true)}
            className="px-6 py-2.5 bg-white text-red-600 border border-red-300 font-bold rounded-lg hover:bg-red-100 transition-colors shadow-sm"
          >
            เพิกถอนความยินยอมและลบข้อมูลใบหน้า
          </button>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-5 rounded-lg shadow-sm border border-red-200 animate-in fade-in zoom-in duration-200">
            <p className="font-bold text-red-700 flex-1 text-center sm:text-left">
              คุณแน่ใจหรือไม่? <br className="sm:hidden" />การกระทำนี้ไม่สามารถย้อนกลับได้
            </p>
            <div className="flex gap-2 w-full sm:w-auto">
              <button 
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
                className="flex-1 sm:flex-none px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-md hover:bg-gray-200 transition-colors"
              >
                ยกเลิก
              </button>
              <button 
                onClick={handleRevokeConsent}
                disabled={isDeleting}
                className={`flex-1 sm:flex-none px-4 py-2 text-white font-bold rounded-md transition-colors ${
                  isDeleting ? "bg-red-400 cursor-not-allowed" : "bg-red-600 hover:bg-red-700 shadow-sm"
                }`}
              >
                {isDeleting ? "กำลังลบข้อมูล..." : "ยืนยันการลบทิ้ง"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}