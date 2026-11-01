"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient"; 
import ImageUploadDropzone from "@/components/ImageUploadDropzone"; // 1. Import คอมโพเนนต์อัปโหลด

interface Photo {
  id: string;
  url: string;
  thumbnailUrl: string | null;
  isUnlocked: boolean;
}

interface EventData {
  name: string;
  date: string;
  photos: Photo[];
  error?: string;
}

export default function EventGalleryPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  useEffect(() => {
    if (isSessionLoading) return;

    const userIdQuery = session?.user?.id ? `?userId=${session.user.id}` : "";

    fetch(`/api/events/${eventId}${userIdQuery}`)
      .then((res) => {
        if (!res.ok)
          throw new Error("ไม่สามารถดึงข้อมูลกิจกรรมได้ หรือ API มีปัญหา");
        return res.json();
      })
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setEvent(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fetch Error:", err);
        setErrorMessage(err.message);
        setLoading(false);
      });
  }, [eventId, session, isSessionLoading]);

  if (loading || isSessionLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 text-gray-500">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p>กำลังโหลดแกลเลอรี...</p>
      </div>
    );
  }

  if (errorMessage || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="p-10 text-center bg-white rounded-xl shadow-sm border border-red-100 max-w-md w-full">
          <span className="text-4xl block mb-4">⚠️</span>
          <h2 className="text-xl font-bold text-red-600 mb-2">
            เกิดข้อผิดพลาด
          </h2>
          <p className="text-gray-600">
            {errorMessage || "ไม่พบข้อมูลกิจกรรมนี้"}
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="mt-6 px-6 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 font-semibold transition"
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      <div className="bg-white shadow-sm p-8 text-center">
        <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
        <p className="text-gray-500">
          วันที่จัดงาน: {new Date(event.date).toLocaleDateString("th-TH")}
        </p>
      </div>

      <div className="sticky top-0 z-10 bg-blue-600 text-white p-4 flex flex-col sm:flex-row justify-between items-center shadow-md gap-4">
        <p className="font-medium text-sm sm:text-base flex items-center gap-2"></p>
        <button
          onClick={() => {
            if (!session) {
              alert("กรุณาล็อกอินเข้าสู่ระบบก่อนทำการค้นหารูปภาพ");
              router.push("/login");
              return;
            }
            router.push(`/events/${eventId}/search`);
          }}
          className="bg-white text-blue-600 px-6 py-2 rounded-full font-bold hover:bg-blue-50 transition shadow-sm w-full sm:w-auto flex items-center justify-center gap-2"
        >
          <span>🔍</span> ค้นหารูปของฉัน
        </button>
      </div>

      <div className="max-w-6xl mx-auto p-4 mt-6">
        {/* 2. เพิ่มโซนอัปโหลดรูปภาพสำหรับผู้ใช้ที่ล็อกอินแล้ว */}
        {session && (
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">
              📸 ร่วมแชร์รูปภาพของคุณในงานนี้
            </h2>
            <ImageUploadDropzone eventId={eventId} />
            <p className="text-xs text-gray-500 mt-4 leading-relaxed text-center">
              รูปภาพที่คุณอัปโหลดจะถูกส่งไปยังระบบ AI
              เพื่อทำการเบลอใบหน้าอัตโนมัติตามพ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล
              (PDPA)
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {event.photos.map((photo) => (
            <div
              key={photo.id}
              className={`relative aspect-square overflow-hidden rounded-xl bg-gray-200 shadow-sm select-none transition-all duration-300 ${
                photo.isUnlocked
                  ? "ring-4 ring-green-400 shadow-lg cursor-pointer"
                  : ""
              }`}
            >
              <img
                src={photo.thumbnailUrl || photo.url}
                alt="Event photo"
                className={`w-full h-full object-cover transition-all duration-700 ${
                  photo.isUnlocked
                    ? "blur-0 brightness-100 hover:scale-105"
                    : "blur-xl brightness-75 pointer-events-none scale-110"
                }`}
                onContextMenu={(e) => {
                  if (!photo.isUnlocked) e.preventDefault();
                }}
                draggable={photo.isUnlocked}
              />
              {!photo.isUnlocked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center opacity-70 text-white bg-black/10">
                  <span className="text-4xl mb-2 drop-shadow-md">🔒</span>
                  <span className="text-sm font-semibold drop-shadow-md tracking-wider">
                    รอการปลดล็อก
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {event.photos.length === 0 && (
          <div className="text-center p-12 bg-white rounded-xl border border-dashed mt-10 shadow-sm">
            <span className="text-5xl mb-4 block text-gray-300">📸</span>
            <p className="text-gray-500 font-semibold text-lg">
              ยังไม่มีรูปภาพที่ถูกเปิดเผยในกิจกรรมนี้
            </p>
            <p className="text-gray-400 text-sm mt-2">
              โปรดรอผู้จัดงานอัปโหลดและประมวลผลรูปภาพสักครู่
              หรือร่วมแชร์รูปภาพของคุณได้เลย
            </p>
          </div>
        )}
      </div>
    </div>
  );
}