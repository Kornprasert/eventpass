// ไฟล์: components/ImageUploadDropzone.tsx
"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileImage, FolderUp, Loader2 } from "lucide-react";

interface ImageUploadDropzoneProps {
  eventId: string;
  onSuccess?: () => void;
}

export default function ImageUploadDropzone({
  eventId,
  onSuccess,
}: ImageUploadDropzoneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const router = useRouter();

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const imageFiles = Array.from(fileList).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (imageFiles.length === 0) {
      alert("ไม่พบไฟล์รูปภาพในสิ่งที่คุณเลือก");
      return;
    }

    setIsUploading(true);
    setProgress({ current: 0, total: imageFiles.length });

    let uploadedCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch(`/api/admin/events/${eventId}/upload`, {
          method: "POST",
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (data.skippedDuplicate) {
            skippedCount++;
          } else {
            uploadedCount++;
          }
        }
      } catch (error) {
        console.error("Upload error:", error);
      }

      setProgress({ current: i + 1, total: imageFiles.length });
    }

    setIsUploading(false);

    if (fileInputRef.current) fileInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";

    // แจ้งสรุปผลการอัปโหลดและจำนวนรูปซ้ำที่ถูกตัดจบตั้งแต่ต้นทาง
    if (skippedCount > 0) {
      alert(
        `อัปโหลดสำเร็จ ${uploadedCount} รูป (ข้ามไฟล์รูปภาพที่ซ้ำกันในระบบ ${skippedCount} รูป)`,
      );
    } else {
      alert(`อัปโหลดรูปภาพสำเร็จทั้งหมด ${uploadedCount} รูป!`);
    }

    if (onSuccess) {
      onSuccess();
    }
    router.refresh();
  };;

  return (
    <div className="w-full">
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFilesSelected}
      />
      <input
        type="file"
        // @ts-expect-error รองรับการเลือกทั้งโฟลเดอร์บนเบราว์เซอร์มาตรฐาน
        webkitdirectory="true"
        directory="true"
        className="hidden"
        ref={folderInputRef}
        onChange={handleFilesSelected}
      />

      {isUploading ? (
        <div className="border-2 border-dashed border-blue-300 rounded-2xl p-8 flex flex-col items-center justify-center text-center bg-blue-50/70">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-3" />
          <p className="text-base font-bold text-blue-800">
            กำลังตรวจสอบไฟล์ซ้ำและอัปโหลดรูปภาพ...
          </p>
          <p className="text-sm text-blue-600 mt-1 font-semibold">
            ดำเนินการแล้ว {progress.current} จาก {progress.total} รูปภาพ
          </p>
          <div className="w-full max-w-xs bg-blue-200 rounded-full h-2 mt-3 overflow-hidden">
            <div
              className="bg-blue-600 h-2 transition-all duration-300"
              style={{
                width: `${(progress.current / Math.max(progress.total, 1)) * 100}%`,
              }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-gray-300 hover:border-blue-400 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-blue-50/40 transition cursor-pointer group"
          >
            <FileImage className="w-10 h-10 text-gray-500 group-hover:text-blue-600 mb-2 transition" />
            <p className="text-sm font-bold text-gray-800">
              เลือกรูปภาพ (ทีละรูป หรือหลายรูป)
            </p>
            <p className="text-xs text-gray-500 mt-1">
              รองรับไฟล์ .JPG, .PNG, .WEBP (คัดกรองไฟล์ซ้ำอัตโนมัติ)
            </p>
          </button>

          <button
            type="button"
            onClick={() => folderInputRef.current?.click()}
            className="border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-2xl p-6 flex flex-col items-center justify-center text-center bg-blue-50/40 hover:bg-blue-50 transition cursor-pointer group"
          >
            <FolderUp className="w-10 h-10 text-blue-600 group-hover:scale-105 mb-2 transition" />
            <p className="text-sm font-bold text-blue-800">
              อัปโหลดทั้งโฟลเดอร์ (Folder)
            </p>
            <p className="text-xs text-blue-600 mt-1">
              ดึงรูปภาพทั้งหมดในโฟลเดอร์ขึ้นระบบและข้ามไฟล์ที่ซ้ำให้อัตโนมัติ
            </p>
          </button>
        </div>
      )}
    </div>
  );
}
