"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";

// Component ย่อย: ยิงไปหา FastAPI เพื่อดึงรูปที่ตัดเฉพาะใบหน้ามาโชว์
function CroppedFacePreview({ photoUrl, bbox }: { photoUrl: string, bbox: any }) {
  const [imgSrc, setImgSrc] = useState<string>("");

  useEffect(() => {
    const fetchCrop = async () => {
      try {
        const res = await fetch("http://127.0.0.1:8000/api/crop-face", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: photoUrl,
            bboxX: bbox.x, bboxY: bbox.y, bboxWidth: bbox.w, bboxHeight: bbox.h
          })
        });
        if (res.ok) {
          const blob = await res.blob();
          setImgSrc(URL.createObjectURL(blob));
        }
      } catch (err) {
        console.error("Failed to crop face:", err);
      }
    };
    fetchCrop();
  }, [photoUrl, bbox]);

  if (!imgSrc) return <div className="w-32 h-32 bg-gray-200 animate-pulse rounded-md flex items-center justify-center text-xs text-gray-500">กำลังตัดรูป...</div>;
  
  return <img src={imgSrc} alt="Cropped face" className="w-32 h-32 object-cover rounded-md shadow-sm border" />;
}

// Component หลัก
export default function AdminVerifyFacesPage() {
  const params = useParams();
  const eventId = params.eventId as string;

  const [faces, setFaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFaces();
  }, [eventId]);

  const fetchFaces = async () => {
    const res = await fetch(`/api/admin/events/${eventId}/verify-faces`);
    if (res.ok) {
      const data = await res.json();
      setFaces(data);
    }
    setLoading(false);
  };

  const handleVerification = async (faceId: string, action: "APPROVE" | "REJECT") => {
    const res = await fetch(`/api/admin/events/${eventId}/verify-faces`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ faceId, action })
    });

    if (res.ok) {
      // เอาหน้าเว็บที่กดแล้วออกจากคิว
      setFaces(prev => prev.filter(face => face.id !== faceId));
    }
  };

  if (loading) return <div className="p-8">กำลังโหลดคิวตรวจสอบ...</div>;

  return (
    <div className="p-8 font-sans max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">ตรวจสอบความแม่นยำ AI (Pre-approval)</h1>
      <p className="text-gray-500 mb-8">จำนวนที่รอตรวจสอบ: {faces.length} รายการ</p>

      {faces.length === 0 ? (
        <div className="text-center p-10 bg-gray-50 rounded-lg border border-dashed">
          🎉 ไม่มีรายการค้างตรวจสอบแล้ว
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {faces.map((face) => (
            <div key={face.id} className="border rounded-xl p-4 bg-white shadow-sm flex flex-col gap-4">
              
              <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg border">
                {/* ข้อมูลอ้างอิงจาก User */}
                <div className="flex-1">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">AI ระบุว่าเป็น</p>
                  <p className="font-bold text-lg">{face.matchedUser?.name}</p>
                  <p className="text-sm text-gray-600">รหัส: {face.matchedUser?.studentId}</p>
                </div>

                <div className="text-xl px-4 text-gray-400">↔️</div>

                {/* รูปหน้าที่ตัดมาเปรียบเทียบ */}
                <CroppedFacePreview 
                  photoUrl={face.photo.url} 
                  bbox={{ x: face.bboxX, y: face.bboxY, w: face.bboxWidth, h: face.bboxHeight }} 
                />
              </div>

              <div className="flex gap-2 mt-2">
                <button 
                  onClick={() => handleVerification(face.id, "APPROVE")}
                  className="flex-1 bg-blue-600 text-white py-2 rounded-md font-bold hover:bg-blue-700"
                >
                  ใช่คนนี้ ส่งให้ User ยืนยัน
                </button>
                <button 
                  onClick={() => handleVerification(face.id, "REJECT")}
                  className="flex-1 bg-red-100 text-red-700 py-2 rounded-md font-bold hover:bg-red-200"
                >
                  ไม่ใช่ ปฏิเสธ
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}