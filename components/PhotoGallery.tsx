"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";

type DetectedFace = {
  id: string;
  userId: string | null;
  boxX: number;
  boxY: number;
  boxWidth: number;
  boxHeight: number;
  isUnlocked: boolean;
};

type EventPhoto = {
  id: string;
  originalUrl: string;
  blurredUrl: string;
  faces: DetectedFace[];
};

export default function PhotoGallery({
  eventId,
  currentUserId,
}: {
  eventId: string;
  currentUserId: string;
}) {
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const highlightPhotoId = searchParams.get("photoId");

  // ดึงข้อมูลแบบไม่ใช้ Cache เพื่อให้เห็นสถานะปลดเบลอของบัญชีอื่นแบบ Real-time
  const fetchPhotos = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        cache: "no-store",
      });
      if (res.status === 403) {
        alert(
          "คุณไม่มีสิทธิ์เข้าถึง Gallery นี้ (ต้องให้ Admin Import รายชื่อก่อน)",
        );
        return;
      }
      const data = await res.json();
      if (res.ok && data.photos) {
        setPhotos(data.photos);
      }
    } catch (error) {
      console.error("Fetch photos error:", error);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  // ฟังก์ชันกดปลดเบลอเฉพาะใบหน้าของตนเอง
  const handleUnlockMyFace = async (faceId: string) => {
    try {
      const res = await fetch("/api/user/confirm-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ detectedFaceId: faceId }),
      });

      if (res.ok) {
        // ดึงข้อมูลใหม่จากเซิร์ฟเวอร์ทันทีเพื่ออัปเดตหน้าจอ
        await fetchPhotos();
      } else {
        const err = await res.json();
        alert(err.error || "ไม่สามารถปลดเบลอได้");
      }
    } catch (error) {
      console.error("Unlock error:", error);
    }
  };

  // แปลงพิกัดให้เป็นเปอร์เซ็นต์เสมอ (รองรับทั้งค่า 0-1 และ 0-100)
  const toPercent = (val: number) => (val <= 1 ? val * 100 : val);

  if (loading)
    return <div className="p-6 text-center">กำลังโหลดแกลเลอรี...</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
      {photos.map((photo) => {
        const unlockedFaces = photo.faces.filter((f) => f.isUnlocked);
        const myLockedFaces = photo.faces.filter(
          (f) => f.userId === currentUserId && !f.isUnlocked,
        );

        return (
          <div
            key={photo.id}
            id={`photo-${photo.id}`}
            className={`relative rounded-xl overflow-hidden shadow-md bg-gray-900 ${
              highlightPhotoId === photo.id ? "ring-4 ring-blue-500" : ""
            }`}
          >
            <div className="relative w-full aspect-square">
              {/* เลเยอร์ 1 (พื้นหลัง): ภาพเบลอทั้งหมด */}
              <img
                src={photo.blurredUrl}
                alt="Blurred Event"
                className="absolute inset-0 w-full h-full object-cover select-none"
              />

              {/* เลเยอร์ 2 (ซ้อนทับ): วาดภาพชัดแยกตามใบหน้าที่ปลดเบลอแล้วแต่ละคน */}
              {unlockedFaces.map((face) => {
                const x1 = toPercent(face.boxX);
                const y1 = toPercent(face.boxY);
                const x2 = x1 + toPercent(face.boxWidth);
                const y2 = y1 + toPercent(face.boxHeight);
                const polygon = `polygon(${x1}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%)`;

                return (
                  <img
                    key={face.id}
                    src={photo.originalUrl}
                    alt="Unlocked Face"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                    style={{
                      clipPath: polygon,
                      WebkitClipPath: polygon,
                    }}
                  />
                );
              })}

              {/* เลเยอร์ 3: กรอบปุ่มกดปลดเบลอสำหรับใบหน้าของคนที่ล็อกอินอยู่ */}
              {myLockedFaces.map((face) => {
                const left = toPercent(face.boxX);
                const top = toPercent(face.boxY);
                const width = toPercent(face.boxWidth);
                const height = toPercent(face.boxHeight);

                return (
                  <button
                    key={face.id}
                    onClick={() => handleUnlockMyFace(face.id)}
                    style={{
                      left: `${left}%`,
                      top: `${top}%`,
                      width: `${width}%`,
                      height: `${height}%`,
                    }}
                    className="absolute border-2 border-yellow-400 bg-yellow-400/20 hover:bg-yellow-400/40 rounded transition flex items-end justify-center p-1"
                    title="คลิกเพื่อปลดเบลอใบหน้าของคุณ"
                  >
                    <span className="bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded">
                      ปลดเบลอหน้าคุณ
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}