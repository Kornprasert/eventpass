"use client";

import { useState } from "react";
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  ImagePlus,
  FolderUp,
  Trash2,
  X,
} from "lucide-react";

export default function UserUploadSection({ eventId }: { eventId: string }) {
  const [selectedFiles, setSelectedFiles] = useState<
    { file: File; previewUrl: string }[]
  >([]);
  const [uploading, setUploading] = useState(false);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newFiles = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setSelectedFiles((prev) => [...prev, ...newFiles]);
    e.target.value = "";
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setSelectedFiles((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleClearAllFiles = () => {
    setSelectedFiles([]);
  };

  const handleUserUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);

    const formData = new FormData();
    selectedFiles.forEach((item) => formData.append("files", item.file));

    try {
      // เรียก API เส้นใหม่ของ User ที่เขียนไว้
      const res = await fetch(`/api/events/${eventId}/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        let msg = "อัปโหลดรูปภาพสำเร็จ กรุณารอผู้ดูแลระบบตรวจสอบและอนุมัติ";
        if (data.duplicateRejectedCount > 0) {
          msg += `\n\n(ระบบเตะรูปซ้ำทิ้งอัตโนมัติจำนวน ${data.duplicateRejectedCount} รูป)`;
        }
        alert(msg);
        handleClearAllFiles();
      } else {
        // หากเป็นการอัปโหลดแล้วซ้ำทั้งหมด (โดนเตะทิ้งหมด)
        alert(data.error || "เกิดข้อผิดพลาดในการอัปโหลด");
        handleClearAllFiles();
      }
    } catch (error) {
      alert("เซิร์ฟเวอร์ขัดข้อง");
    } finally {
      setUploading(false);
    }
  };
}
