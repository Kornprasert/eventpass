"use client";

import { useState, useEffect } from "react";

// 1. เพิ่มโครงสร้างข้อมูลสำหรับใบหน้าที่จับคู่ได้
type FaceRect = {
  id: string;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
  croppedUrl: string; // ลิงก์รูปหน้าชัดที่ตัดมาแล้วจาก FastAPI
};

type Photo = {
  id: string;
  url: string;
  blurUrl: string | null;
  isUnlocked: boolean;
  isApproved: boolean;
  width?: number;  // ความกว้างรูปต้นฉบับ (ไว้คำนวณตำแหน่ง)
  height?: number; // ความสูงรูปต้นฉบับ
  matchedFaces?: FaceRect[]; // ใบหน้าของผู้ใช้ที่ระบบค้นเจอ
};

type PhotoGalleryProps = {
  eventId: string;
  userRole?: string;
};

export default function PhotoGallery({
  eventId,
  userRole = "guest",
}: PhotoGalleryProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false); // State สำหรับปุ่มค้นหา
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [filter, setFilter] = useState("all");

  const isAdmin = userRole === "admin";

  const fetchPhotos = async (pageNumber: number, currentFilter: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/events/${eventId}/photo?page=${pageNumber}&limit=12&filter=${currentFilter}`,
      );
      if (res.ok) {
        const json = await res.json();
        setPhotos(json.data);
        setTotalPages(json.meta.totalPages);
        setPage(json.meta.page);
      }
    } catch (error) {
      console.error("ดึงข้อมูลรูปภาพล้มเหลว", error);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPhotos(page, filter);
  }, [eventId, page, filter]);

  // 2. ฟังก์ชันใหม่: ส่งคำขอไปจับคู่ใบหน้า (AI Match)
  const handleFindMyPhotos = async () => {
    setIsSearching(true);
    try {
      // ยิง API ไปหา FastAPI หรือ Next.js API เพื่อคำนวณ Cosine Similarity
      const res = await fetch(`/api/match-face`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId })
      });
      
      if (res.ok) {
        // สมมติว่า API ส่งรูปที่มีข้อมูล matchedFaces กลับมาอัปเดต State
        const result = await res.json();
        alert("ค้นหาสำเร็จ! กรุณาเช็กการแจ้งเตือนของคุณ");
        // รีเฟรชข้อมูลรูปเพื่อแสดงหน้าชัด
        fetchPhotos(page, filter); 
      }
    } catch (error) {
      console.error("ค้นหารูปภาพล้มเหลว", error);
    }
    setIsSearching(false);
  };

  const toggleUnlock = async (photoId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isUnlocked: !currentStatus }),
      });
      if (res.ok) {
        setPhotos(
          photos.map((p) =>
            p.id === photoId ? { ...p, isUnlocked: !currentStatus } : p,
          ),
        );
      }
    } catch (error) {
      console.error("อัปเดตล้มเหลว", error);
    }
  };

  const toggleApprove = async (photoId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: !currentStatus }),
      });
      if (res.ok) {
        setPhotos(
          photos.map((p) =>
            p.id === photoId ? { ...p, isApproved: !currentStatus } : p,
          ),
        );
      }
    } catch (error) {
      console.error("อัปเดตสถานะอนุมัติล้มเหลว", error);
    }
  };

  const approveAll = async () => {
    const pendingPhotos = photos.filter((p) => !p.isApproved);
    if (pendingPhotos.length === 0) return;

    try {
      await Promise.all(
        pendingPhotos.map((photo) =>
          fetch(`/api/events/${eventId}/photo/${photo.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isApproved: true }),
          }),
        ),
      );
      setPhotos(photos.map((p) => ({ ...p, isApproved: true })));
    } catch (error) {
      console.error("อนุมัติทั้งหมดล้มเหลว", error);
    }
  };

  const deletePhoto = async (photoId: string) => {
    if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบรูปนี้?")) return;
    try {
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPhotos(photos.filter((p) => p.id !== photoId));
      }
    } catch (error) {
      console.error("ลบรูปภาพล้มเหลว", error);
    }
  };

  const pendingCount = photos.filter((p) => !p.isApproved).length;

  return (
    <div className="mt-12 border-t pt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-black">แกลเลอรีรูปภาพ</h2>
          {isAdmin && pendingCount > 0 && (
            <p className="text-sm text-yellow-600 mt-1">
              มี {pendingCount} รูปรออนุมัติ
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 3. ปุ่มสำหรับเรียก AI ค้นหาใบหน้า */}
          {!isAdmin && (
            <button
              onClick={handleFindMyPhotos}
              disabled={isSearching}
              className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-70 flex items-center gap-2"
            >
              {isSearching ? "กำลังสแกนใบหน้า..." : "🔍 ค้นหารูปของฉัน"}
            </button>
          )}

          {isAdmin && pendingCount > 0 && (
            <button
              onClick={approveAll}
              className="bg-green-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-green-700 transition"
            >
              อนุมัติทั้งหมด ({pendingCount})
            </button>
          )}

          <div className="flex bg-gray-100 p-1 rounded-lg">
            {/* ... ปุ่ม Filter คงเดิม ... */}
            <button onClick={() => { setFilter("all"); setPage(1); }} className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "all" ? "bg-white shadow text-blue-600" : "text-gray-600 hover:text-black"}`}>ทั้งหมด</button>
            <button onClick={() => { setFilter("unlocked"); setPage(1); }} className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "unlocked" ? "bg-white shadow text-green-600" : "text-gray-600 hover:text-black"}`}>ปลดล็อกแล้ว</button>
            <button onClick={() => { setFilter("locked"); setPage(1); }} className={`px-4 py-2 text-sm font-semibold rounded-md transition ${filter === "locked" ? "bg-white shadow text-red-600" : "text-gray-600 hover:text-black"}`}>ล็อกอยู่</button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500 animate-pulse">กำลังโหลดรูปภาพ...</p>
      ) : photos.length === 0 ? (
        <p className="text-gray-500 italic bg-gray-50 p-4 rounded text-center">
          ไม่พบรูปภาพในหมวดหมู่นี้
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="relative flex flex-col overflow-hidden rounded-lg border border-gray-200 shadow-sm bg-gray-100"
              >
                {/* 4. ส่วนแสดงรูปภาพ (ตัวแม่ตั้งเป็น relative) */}
                <div
                  className="relative aspect-square cursor-pointer hover:opacity-80 transition bg-gray-200"
                  onClick={() => setSelectedPhoto(photo)}
                >
                  {/* รูปพื้นหลัง (เบลอ) */}
                  <img
                    src={isAdmin || photo.isUnlocked ? photo.url : (photo.blurUrl || photo.url)}
                    alt="Event photo"
                    className="object-cover w-full h-full"
                    loading="lazy"
                  />

                  {/* 5. รูปลูกที่ซ้อนทับ (หน้าชัดแบบ Crop) ลอยด้วยตำแหน่ง absolute */}
                  {!isAdmin && !photo.isUnlocked && photo.matchedFaces && photo.width && photo.height && (
                    photo.matchedFaces.map((face) => (
                      <img
                        key={face.id}
                        src={face.croppedUrl}
                        alt="Your Face"
                        className="absolute object-cover border-2 border-green-500 shadow-lg rounded-sm"
                        style={{
                          // คำนวณตำแหน่ง x, y เป็น % ของความกว้างภาพ
                          left: `${(face.bboxX / photo.width!) * 100}%`,
                          top: `${(face.bboxY / photo.height!) * 100}%`,
                          width: `${(face.bboxWidth / photo.width!) * 100}%`,
                          height: `${(face.bboxHeight / photo.height!) * 100}%`,
                        }}
                      />
                    ))
                  )}

                  {/* ป้ายสถานะ */}
                  {photo.isUnlocked ? (
                    <span className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded">ปลดล็อกแล้ว</span>
                  ) : (
                    <span className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">ล็อกอยู่</span>
                  )}
                  {!photo.isApproved && (
                    <span className="absolute top-2 left-2 bg-yellow-500 text-white text-xs px-2 py-1 rounded">รออนุมัติ</span>
                  )}
                  {photo.isApproved && (
                    <span className="absolute top-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded">อนุมัติแล้ว</span>
                  )}
                </div>

                {/* ส่วนปุ่มแอดมิน (คงเดิม) */}
                <div className="flex flex-col gap-1 p-2 bg-white border-t">
                  <div className="flex gap-2">
                    {isAdmin && (
                      <button
                        onClick={() => toggleUnlock(photo.id, photo.isUnlocked)}
                        className={`flex-1 text-sm py-1 rounded text-white transition ${photo.isUnlocked ? "bg-orange-500 hover:bg-orange-600" : "bg-blue-600 hover:bg-blue-700"}`}
                      >
                        {photo.isUnlocked ? "ล็อกซ่อน" : "ปลดล็อก"}
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => deletePhoto(photo.id)}
                        className="px-3 py-1 bg-red-100 text-red-600 rounded hover:bg-red-200 transition text-sm"
                      >
                        ลบ
                      </button>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => toggleApprove(photo.id, photo.isApproved)}
                      className={`w-full text-sm py-1 rounded text-white transition font-medium ${photo.isApproved ? "bg-gray-400 hover:bg-gray-500" : "bg-green-600 hover:bg-green-700"}`}
                    >
                      {photo.isApproved ? "ยกเลิกอนุมัติ" : "อนุมัติ"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-8">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-4 py-2 bg-gray-200 text-black rounded hover:bg-gray-300 disabled:opacity-50 transition">ก่อนหน้า</button>
              <span className="font-semibold text-gray-700">หน้า {page} / {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage(page + 1)} className="px-4 py-2 bg-gray-200 text-black rounded hover:bg-gray-300 disabled:opacity-50 transition">ถัดไป</button>
            </div>
          )}
        </>
      )}

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <button className="absolute top-6 right-6 text-white text-4xl hover:text-gray-300 transition" onClick={(e) => { e.stopPropagation(); setSelectedPhoto(null); }}>&times;</button>
          
          <div className="relative max-w-full max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={isAdmin || selectedPhoto.isUnlocked ? selectedPhoto.url : (selectedPhoto.blurUrl || selectedPhoto.url)}
              alt="Enlarged"
              className="max-w-full max-h-[90vh] object-contain rounded shadow-2xl"
            />
            {/* แสดงหน้าชัดตอนกดขยายภาพด้วย */}
            {!isAdmin && !selectedPhoto.isUnlocked && selectedPhoto.matchedFaces && selectedPhoto.width && selectedPhoto.height && (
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
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}