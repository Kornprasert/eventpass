"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Photo {
  id: string;
  url: string;
  thumbnailUrl: string | null;
}

interface EventData {
  name: string;
  date: string;
  photos: Photo[];
}

export default function EventGalleryPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/events/${eventId}`)
      .then((res) => res.json())
      .then((data) => {
        setEvent(data);
        setLoading(false);
      });
  }, [eventId]);

  if (loading) return <div className="p-10 text-center text-gray-500">กำลังโหลดแกลเลอรี...</div>;
  if (!event || event.error) return <div className="p-10 text-center text-red-500">ไม่พบข้อมูลกิจกรรมนี้</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      
      {/* Header ข้อมูลกิจกรรม */}
      <div className="bg-white shadow-sm p-8 text-center">
        <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
        <p className="text-gray-500">
          วันที่จัดงาน: {new Date(event.date).toLocaleDateString("th-TH")}
        </p>
      </div>

      {/* Sticky Banner (แถบกระตุ้นให้ค้นหาใบหน้า) */}
      <div className="sticky top-0 z-10 bg-blue-600 text-white p-4 flex flex-col sm:flex-row justify-between items-center shadow-md gap-4">
        <p className="font-medium text-sm sm:text-base">
          🔒 รูปภาพถูกเบลอเพื่อรักษาความเป็นส่วนตัว (PDPA)
        </p>
        <button 
          onClick={() => router.push(`/events/${eventId}/search`)}
          className="bg-white text-blue-600 px-6 py-2 rounded-full font-bold hover:bg-blue-50 transition shadow-sm w-full sm:w-auto"
        >
          🔍 ค้นหารูปของฉัน
        </button>
      </div>

      {/* Gallery Grid */}
      <div className="max-w-6xl mx-auto p-4 mt-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {event.photos.map((photo) => (
            <div 
              key={photo.id} 
              className="relative aspect-square overflow-hidden rounded-xl bg-gray-200 shadow-sm select-none"
            >
              {/* ภาพเบลอ */}
              <img 
                src={photo.thumbnailUrl || photo.url} 
                alt="Event photo" 
                className="w-full h-full object-cover blur-xl brightness-90 pointer-events-none"
                onContextMenu={(e) => e.preventDefault()} // ป้องกันคลิกขวา
                draggable={false}
              />
              {/* Icon Lock Overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center opacity-60 text-white">
                <span className="text-4xl mb-2 drop-shadow-md">🔒</span>
                <span className="text-sm font-semibold drop-shadow-md">รอการปลดล็อก</span>
              </div>
            </div>
          ))}
        </div>
        
        {event.photos.length === 0 && (
          <p className="text-center text-gray-500 mt-10">ยังไม่มีรูปภาพที่ถูกเปิดเผยในกิจกรรมนี้</p>
        )}
      </div>

    </div>
  );
}