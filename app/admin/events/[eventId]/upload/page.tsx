"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { ImageDropzone } from "@/components/ui/ImageDropzone";

export default function AdminUploadPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async () => {
    if (files.length === 0) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append("eventId", eventId);
    files.forEach((file) => formData.append("photos", file));

    try {
      const res = await fetch("/api/admin/events/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        alert("อัปโหลดรูปภาพเข้าคิวสำเร็จ (สถานะ: PENDING)");
        setFiles([]);
      } else {
        alert("เกิดข้อผิดพลาด");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="p-8 font-sans max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">อัปโหลดรูปภาพเข้าสู่กิจกรรม</h1>
      <p className="text-gray-500 mb-8">Event ID: {eventId}</p>

      {/* เรียกใช้ Component ที่เราสร้างไว้ */}
      <ImageDropzone 
        multiple={true}
        title="ลากไฟล์หรือโฟลเดอร์รูปภาพมาวางที่นี่เพื่ออัปโหลดเข้างาน"
        onFilesSelected={(newFiles) => setFiles((prev) => [...prev, ...newFiles])}
      />

      {files.length > 0 && (
        <div className="mt-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">ไฟล์ที่รออัปโหลด ({files.length})</h2>
            <button 
              onClick={handleUpload}
              disabled={isUploading}
              className={`px-6 py-2 text-white rounded-md ${isUploading ? "bg-gray-400" : "bg-green-600"}`}
            >
              {isUploading ? "กำลังอัปโหลด..." : "ยืนยันการอัปโหลด"}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-4 max-h-[400px] overflow-y-auto">
            {files.map((file, idx) => (
              <div key={idx} className="relative border rounded-lg bg-gray-50">
                <img src={URL.createObjectURL(file)} className="w-full h-32 object-cover rounded-t-lg" />
                <button 
                  onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6"
                >✕</button>
                <p className="text-xs truncate p-2">{file.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}