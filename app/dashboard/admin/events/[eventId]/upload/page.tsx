"use client";

import { useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
// นำเข้าฟังก์ชันอัปโหลดของคุณ (สมมติว่าคุณมีฟังก์ชันนี้ใน lib/firebase.ts)
// import { uploadToFirebase } from "@/lib/firebase"; 

export default function EventUploadPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;
  
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...filesArray]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadAndPublish = async () => {
    if (selectedFiles.length === 0) return;
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const uploadedUrls: string[] = [];

      // 1. วนลูปอัปโหลดรูปขึ้น Firebase ทีละไฟล์ (หรือทำแบบ Promise.all ก็ได้)
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        
        // --- 🟢 ส่วนที่ต้องเชื่อมต่อกับ Firebase ของคุณ 🟢 ---
        // const url = await uploadToFirebase(file, `events/${eventId}`);
        // uploadedUrls.push(url);
        
        // (Mock จำลองการอัปโหลดสำหรับการทดสอบเบื้องต้น)
        await new Promise(resolve => setTimeout(resolve, 500)); 
        uploadedUrls.push(`https://mock-image-url.com/photo-${Date.now()}-${i}.jpg`);
        // ------------------------------------------------
        
        setUploadProgress(Math.round(((i + 1) / selectedFiles.length) * 100));
      }

      // 2. ส่ง Array ของ URLs ไปบันทึกในฐานข้อมูล PostgreSQL
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photos: uploadedUrls })
      });

      const data = await res.json();

      if (res.ok) {
        alert(data.message);
        setSelectedFiles([]);
        router.push("/dashboard/admin/events"); // กลับหน้าจัดการกิจกรรม
      } else {
        alert("เกิดข้อผิดพลาด: " + data.error);
      }
    } catch (error) {
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto font-sans text-gray-900">
      
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">อัปโหลดรูปภาพกิจกรรม</h1>
          <p className="text-gray-500 mt-1">อัปโหลดรูปภาพเข้าสู่ระบบ รูปทั้งหมดจะถูกเบลออัตโนมัติตามหลัก PDPA</p>
        </div>
        <Link 
          href="/dashboard/admin/events" 
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition font-medium"
        >
          ← ยกเลิก
        </Link>
      </div>

      <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
        
        {/* พื้นที่เลือกไฟล์ */}
        <div 
          className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center hover:bg-gray-50 transition cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <span className="text-4xl mb-4 block">📁</span>
          <h3 className="text-lg font-bold text-gray-700 mb-1">คลิกเพื่อเลือกไฟล์รูปภาพ</h3>
          <p className="text-sm text-gray-500">รองรับไฟล์ .JPG, .PNG (เลือกได้หลายไฟล์พร้อมกัน)</p>
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple 
            accept="image/*" 
            className="hidden" 
          />
        </div>

        {/* แสดงรายการไฟล์ที่เลือก */}
        {selectedFiles.length > 0 && (
          <div className="mt-8">
            <h4 className="font-bold text-gray-700 mb-3 border-b pb-2">
              ไฟล์ที่รออัปโหลด ({selectedFiles.length} รูป)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6 max-h-60 overflow-y-auto p-2">
              {selectedFiles.map((file, index) => (
                <div key={index} className="relative group bg-gray-100 rounded-lg p-2 text-center text-xs truncate">
                  <span className="block truncate text-gray-600 font-medium">{file.name}</span>
                  <button 
                    onClick={() => handleRemoveFile(index)}
                    disabled={isUploading}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            {/* แถบ Progress Bar (แสดงตอนกำลังอัปโหลด) */}
            {isUploading && (
              <div className="mb-6">
                <div className="flex justify-between text-sm font-medium text-blue-600 mb-1">
                  <span>กำลังอัปโหลด...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div 
                    className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* ปุ่มยืนยัน */}
            <button
              onClick={handleUploadAndPublish}
              disabled={isUploading}
              className={`w-full py-3 rounded-lg font-bold text-white transition-all shadow-sm ${
                isUploading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {isUploading ? "กำลังประมวลผล..." : `เริ่มอัปโหลดและเปิดสาธารณะ (${selectedFiles.length} รูป)`}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}