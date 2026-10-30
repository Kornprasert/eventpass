"use client";

import { useState, useEffect } from "react";

// Component ย่อยสำหรับดึงรูปใบหน้าที่ถูก Crop จาก FastAPI
function UserCroppedFace({ photoUrl, bbox }: { photoUrl: string, bbox: any }) {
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

  if (!imgSrc) return <div className="w-40 h-40 bg-gray-200 animate-pulse rounded-lg mx-auto flex items-center justify-center text-sm text-gray-500">กำลังโหลด...</div>;
  
  return <img src={imgSrc} alt="My Face" className="w-40 h-40 object-cover rounded-lg mx-auto shadow-md border-4 border-white" />;
}

export default function UserApprovalsPage() {
  const [faces, setFaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingFaces();
  }, []);

  const fetchPendingFaces = async () => {
    const res = await fetch("/api/user/pending-faces");
    if (res.ok) {
      const data = await res.json();
      setFaces(data);
    }
    setLoading(false);
  };

  const handleAction = async (faceId: string, action: "CONFIRM" | "REJECT") => {
    const res = await fetch("/api/user/pending-faces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ faceId, action })
    });

    if (res.ok) {
      // เอาออกจากหน้าจอเมื่อกดแล้ว
      setFaces((prev) => prev.filter((face) => face.id !== faceId));
      alert(action === "CONFIRM" ? "✅ ยืนยันสำเร็จ รูปภาพจะถูกปลดเบลอ" : "❌ ปฏิเสธสำเร็จ รูปภาพนี้จะถูกซ่อน");
    }
  };

  if (loading) return <div className="p-8 text-center">กำลังโหลดข้อมูล...</div>;

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">คำขอยืนยันตัวตน</h1>
        <p className="text-gray-600 mb-8">
          แอดมินพบรูปภาพที่อาจเป็นคุณในกิจกรรมต่างๆ กรุณายืนยันว่าเป็นคุณเพื่อปลดล็อกรูปภาพ (สิทธิ์ตาม PDPA)
        </p>

        {faces.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-xl shadow-sm border border-dashed">
            <span className="text-5xl mb-4 block">🎉</span>
            <p className="text-gray-500 text-lg font-semibold">ไม่มีคำขอค้างอยู่</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {faces.map((face) => (
              <div key={face.id} className="bg-white rounded-xl shadow-md overflow-hidden border">
                
                {/* ส่วนแสดงใบหน้า */}
                <div className="bg-gray-100 p-6 text-center relative">
                  <UserCroppedFace 
                    photoUrl={face.photo.url} 
                    bbox={{ x: face.bboxX, y: face.bboxY, w: face.bboxWidth, h: face.bboxHeight }} 
                  />
                </div>

                {/* ข้อมูลกิจกรรมและปุ่ม */}
                <div className="p-5">
                  <p className="text-xs text-blue-600 font-bold uppercase tracking-wider mb-1">พบในกิจกรรม</p>
                  <p className="font-bold text-gray-800 truncate mb-4">{face.photo.event.name}</p>
                  
                  <div className="flex flex-col gap-2">
                    <button 
                      onClick={() => handleAction(face.id, "CONFIRM")}
                      className="w-full bg-green-600 text-white py-2 rounded-lg font-bold hover:bg-green-700 shadow-sm"
                    >
                      ✓ ใช่ รูปฉันเอง
                    </button>
                    <button 
                      onClick={() => handleAction(face.id, "REJECT")}
                      className="w-full bg-red-50 text-red-600 py-2 rounded-lg font-bold hover:bg-red-100"
                    >
                      ✕ ไม่ใช่ฉัน
                    </button>
                  </div>
                </div>
                
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}