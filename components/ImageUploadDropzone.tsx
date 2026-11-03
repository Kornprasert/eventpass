"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function ImageUploadDropzone({ eventId }: { eventId: string }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const router = useRouter();

  // ฟังก์ชันจัดการเมื่อเลือกไฟล์หรือโฟลเดอร์
  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setProgress({ current: 0, total: files.length });

    // วนลูปอัปโหลดทีละไฟล์
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // กรองเฉพาะไฟล์รูปภาพ
      if (!file.type.startsWith("image/")) continue;

      const formData = new FormData();
      formData.append("file", file);
      formData.append("eventId", eventId);

      try {
        // แก้ไข URL ให้ตรงกับโครงสร้างโฟลเดอร์ API จริง
        await fetch("/api/admin/events/upload-photos", {
          method: "POST",
          body: formData,
        });
        setIsUploading(false);
        alert("อัปโหลดเรียบร้อยแล้ว!");

        //ให้หน้าเว็บโหลดข้อมูลรูปภาพใหม่ทันที
        router.refresh();
        setProgress((prev) => ({ ...prev, current: prev.current + 1 }));
      } catch (error) {
        console.error("Upload error:", error);
      }
    }

    setIsUploading(false);
    alert("อัปโหลดและส่งเข้ากระบวนการ AI เรียบร้อยแล้ว!");
    router.refresh(); // รีเฟรชหน้าเพื่อแสดงสถิติและรูปภาพใหม่
  };

  return (
    <div className="w-full">
      {/* ซ่อน Input แบบปกติ และ แบบโฟลเดอร์ไว้ */}
      <input
        type="file"
        multiple
        accept="image/jpeg, image/png"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFilesSelected}
      />
      {/* ใช้ webkitdirectory เพื่อให้เลือกทั้งโฟลเดอร์ได้ */}
      <input
        type="file"
        webkitdirectory="true"
        directory="true"
        className="hidden"
        ref={folderInputRef}
        onChange={handleFilesSelected}
      />

      {isUploading ? (
        <div className="border-2 border-dashed border-blue-300 rounded-lg p-10 flex flex-col items-center justify-center text-center bg-blue-50">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-lg font-bold text-blue-700">กำลังอัปโหลดรูปภาพ...</p>
          <p className="text-sm text-blue-600 mt-2">
            {progress.current} / {progress.total} ไฟล์
          </p>
        </div>
      ) : (
        <div className="flex gap-4">
          {/* ปุ่มอัปโหลดไฟล์ปกติ */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 border-2 border-dashed border-gray-300 rounded-lg p-8 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
          >
            <span className="text-4xl mb-3">📄</span>
            <p className="text-sm font-medium text-gray-700">เลือกไฟล์รูปภาพ (หลายไฟล์ได้)</p>
          </div>
          
          {/* ปุ่มอัปโหลดทั้งโฟลเดอร์ */}
          <div
            onClick={() => folderInputRef.current?.click()}
            className="flex-1 border-2 border-dashed border-blue-300 rounded-lg p-8 flex flex-col items-center justify-center text-center bg-blue-50 hover:bg-blue-100 transition cursor-pointer"
          >
            <span className="text-4xl mb-3">📁</span>
            <p className="text-sm font-medium text-blue-700">เลือกทั้งโฟลเดอร์ (Folder)</p>
          </div>
        </div>
      )}
    </div>
  );
}