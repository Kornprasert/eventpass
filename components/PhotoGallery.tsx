"use client";

import { useState, useEffect } from "react";

type FaceRect = {
  id: string;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
  croppedUrl: string;
};

// แก้ไขชื่อตัวแปรให้ตรงกับ Prisma Schema
type Photo = {
  id: string;
  url: string;
  blurredUrl: string | null;
  isUnlocked?: boolean;
  isPublished: boolean;
  status: string;
  width?: number;
  height?: number;
  matchedFaces?: FaceRect[];
};

// แก้ไข Props ให้รับข้อมูลจากหน้าหลัก
type PhotoGalleryProps = {
  eventId: string;
  photos: Photo[];
  isAdminView?: boolean;
};

export default function PhotoGallery({
  eventId,
  photos: initialPhotos,
  isAdminView = false,
}: PhotoGalleryProps) {
  // นำข้อมูลรูปจากหน้าหลักมาตั้งเป็น State เริ่มต้น
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [filter, setFilter] = useState("all");

  // เมื่อมีการอัปโหลดรูปใหม่ (หน้าหลักรีเฟรช) ให้อัปเดต State ตามทันที
  useEffect(() => {
    setPhotos(initialPhotos);
  }, [initialPhotos]);

  const handleFindMyPhotos = async () => {
    setIsSearching(true);
    try {
      const res = await fetch(`/api/match-face`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });

      if (res.ok) {
        alert("ค้นหาสำเร็จ! กรุณาเช็กการแจ้งเตือนของคุณ");
      }
    } catch (error) {
      console.error("ค้นหารูปภาพล้มเหลว", error);
    }
    setIsSearching(false);
  };

  const toggleUnlock = async (photoId: string, currentStatus: boolean) => {
    // Note: ต้องสร้าง API นี้ในอนาคต
    setPhotos(
      photos.map((p) =>
        p.id === photoId ? { ...p, isUnlocked: !currentStatus } : p,
      ),
    );
  };

  const togglePublish = async (photoId: string, currentStatus: boolean) => {
    // 1. เปลี่ยน UI ทันทีเพื่อให้ดูรวดเร็ว (Optimistic Update)
    setPhotos(
      photos.map((p) =>
        p.id === photoId ? { ...p, isPublished: !currentStatus } : p,
      ),
    );

    try {
      // 2. ยิง API ไปอัปเดตฐานข้อมูลจริง
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !currentStatus }),
      });

      if (!res.ok) {
        throw new Error("API Error");
      }
    } catch (error) {
      console.error("Publish error:", error);
      alert("เกิดข้อผิดพลาดในการอัปเดตสถานะ");
      // ถ้าเซิร์ฟเวอร์พัง ให้เปลี่ยนสถานะใน UI กลับเป็นเหมือนเดิม
      setPhotos(
        photos.map((p) =>
          p.id === photoId ? { ...p, isPublished: currentStatus } : p,
        ),
      );
    }
  };

  const deletePhoto = async (photoId: string) => {
    if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบรูปนี้?")) return;

    // 1. แบ็คอัปข้อมูลเดิมไว้ และลบรูปออกจากหน้าจอทันทีเพื่อให้ดูรวดเร็ว (Optimistic Update)
    const previousPhotos = [...photos];
    setPhotos(photos.filter((p) => p.id !== photoId));

    try {
      // 2. ยิง API เพื่อลบข้อมูลจริงในฐานข้อมูล
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete from database");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("เกิดข้อผิดพลาดในการลบรูปภาพ");
      // 3. ถ้า API ล้มเหลว (เช่น เน็ตหลุด) ให้ดึงรูปกลับมาแสดงบนหน้าจอเหมือนเดิม
      setPhotos(previousPhotos);
    }
  };

  // กรองรูปภาพตาม Filter ที่เลือก (จำลองการทำงานฝั่ง Client)
  const filteredPhotos = photos.filter((p) => {
    if (filter === "unlocked") return p.isUnlocked;
    if (filter === "locked") return !p.isUnlocked;
    return true;
  });

  const pendingCount = photos.filter((p) => !p.isPublished).length;

  return (
    <div className="mt-12 border-t pt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-black">แกลเลอรีรูปภาพ</h2>
          {isAdminView && pendingCount > 0 && (
            <p className="text-sm text-yellow-600 mt-1">
              มี {pendingCount} รูปยังไม่ถูกเผยแพร่
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isAdminView && (
            <button
              onClick={handleFindMyPhotos}
              disabled={isSearching}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-70 flex items-center gap-2"
            >
              {isSearching ? "กำลังสแกนใบหน้า..." : "🔍 ค้นหารูปของฉัน"}
            </button>
          )}

          <div className="flex bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setFilter("all")}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "all" ? "bg-white shadow text-blue-600" : "text-gray-600 hover:text-black"}`}
            >
              ทั้งหมด
            </button>
            <button
              onClick={() => setFilter("unlocked")}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "unlocked" ? "bg-white shadow text-green-600" : "text-gray-600 hover:text-black"}`}
            >
              ปลดล็อกแล้ว
            </button>
            <button
              onClick={() => setFilter("locked")}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "locked" ? "bg-white shadow text-red-600" : "text-gray-600 hover:text-black"}`}
            >
              ล็อกอยู่
            </button>
          </div>
        </div>
      </div>

      {photos.length === 0 ? (
        <p className="text-gray-500 italic bg-gray-50 p-4 rounded text-center">
          ไม่พบรูปภาพในหมวดหมู่นี้
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredPhotos.map((photo) => (
              <div
                key={photo.id}
                className="relative flex flex-col overflow-hidden rounded-lg border border-gray-200 shadow-sm bg-gray-100"
              >
                <div
                  className="relative aspect-square cursor-pointer hover:opacity-80 transition bg-gray-200"
                  onClick={() => setSelectedPhoto(photo)}
                >
                  <img
                    src={
                      isAdminView || photo.isUnlocked
                        ? photo.url
                        : photo.blurredUrl || photo.url
                    }
                    alt="Event photo"
                    className="object-cover w-full h-full"
                    loading="lazy"
                  />

                  {!isAdminView &&
                    !photo.isUnlocked &&
                    photo.matchedFaces &&
                    photo.width &&
                    photo.height &&
                    photo.matchedFaces.map((face) => (
                      <img
                        key={face.id}
                        src={face.croppedUrl}
                        alt="Your Face"
                        className="absolute object-cover border-2 border-green-500 shadow-lg rounded-sm"
                        style={{
                          left: `${(face.bboxX / photo.width!) * 100}%`,
                          top: `${(face.bboxY / photo.height!) * 100}%`,
                          width: `${(face.bboxWidth / photo.width!) * 100}%`,
                          height: `${(face.bboxHeight / photo.height!) * 100}%`,
                        }}
                      />
                    ))}

                  {photo.isUnlocked ? (
                    <span className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                      ปลดล็อกแล้ว
                    </span>
                  ) : (
                    <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
                      ล็อกอยู่
                    </span>
                  )}
                  {!photo.isPublished ? (
                    <span className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">
                      ซ่อนอยู่
                    </span>
                  ) : (
                    <span className="absolute top-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded">
                      เผยแพร่แล้ว
                    </span>
                  )}
                </div>

                {/* เฉพาะ Admin เท่านั้นที่จะเห็นแถบคำสั่งนี้ */}
                {isAdminView && (
                  <div className="flex gap-2 p-2 bg-white border-t">
                    <button
                      onClick={() => togglePublish(photo.id, photo.isPublished)}
                      className={`flex-1 text-sm py-1.5 rounded text-white transition font-medium shadow-sm ${
                        photo.isPublished
                          ? "bg-gray-500 hover:bg-gray-600"
                          : "bg-green-600 hover:bg-green-700"
                      }`}
                    >
                      {photo.isPublished ? "เลิกเผยแพร่" : "เผยแพร่สู่สาธารณะ"}
                    </button>

                    <button
                      onClick={() => deletePhoto(photo.id)}
                      className="px-4 py-1.5 bg-red-50 text-red-600 font-medium rounded hover:bg-red-100 hover:text-red-700 transition text-sm border border-red-100 shadow-sm"
                    >
                      ลบ
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            className="absolute top-6 right-6 text-white text-4xl hover:text-gray-300 transition"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(null);
            }}
          >
            &times;
          </button>

          <div
            className="relative max-w-full max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={
                isAdminView || selectedPhoto.isUnlocked
                  ? selectedPhoto.url
                  : selectedPhoto.blurredUrl || selectedPhoto.url
              }
              alt="Enlarged"
              className="max-w-full max-h-[90vh] object-contain rounded shadow-2xl"
            />
            {!isAdminView &&
              !selectedPhoto.isUnlocked &&
              selectedPhoto.matchedFaces &&
              selectedPhoto.width &&
              selectedPhoto.height &&
              selectedPhoto.matchedFaces.map((face) => (
                <img
                  key={`enlarged-${face.id}`}
                  src={face.croppedUrl}
                  alt="Your Face"
                  className="absolute object-cover border-2 border-green-500 shadow-lg rounded-sm"
                  style={{
                    left: `${(face.bboxX / selectedPhoto.width!) * 100}%`,
                    top: `${(face.bboxY / selectedPhoto.height!) * 100}%`,
                    width: `${(face.bboxWidth / selectedPhoto.width!) * 100}%`,
                    height: `${(face.bboxHeight / selectedPhoto.height!) * 100}%`,
                  }}
                />
              ))}
          </div>
        </div>
      )}
    </div>
  );
}