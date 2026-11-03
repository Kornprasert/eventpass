"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";
import Link from "next/link"; 

interface FaceBbox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Photo {
  id: string;
  url: string;
  blurredUrl: string | null;
  thumbnailUrl: string | null;
  isUnlocked: boolean;
  isPendingMyConfirmation: boolean;
  myFaces?: FaceBbox[];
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
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [modalImgDim, setModalImgDim] = useState({ w: 0, h: 0 });

  // State สำหรับปุ่มแชร์
  const [isCopied, setIsCopied] = useState(false);

  const { data: session, isPending: isSessionLoading } =
    authClient.useSession();

  const fetchEventData = () => {
    const userIdQuery = session?.user?.id ? `?userId=${session.user.id}` : "";
    fetch(`/api/events/${eventId}${userIdQuery}`)
      .then((res) => res.json())
      .then((data) => {
        setEvent(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!isSessionLoading) fetchEventData();
  }, [eventId, session, isSessionLoading]);

  const handleConfirmFace = async (photoId: string) => {
    setConfirmingId(photoId);
    const res = await fetch("/api/user/confirm-face", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId, action: "CONFIRM" }),
    });
    if (res.ok) {
      alert("ปลดล็อคสำเร็จ! ภาพเฉพาะหน้าของคุณจะชัดเจนแล้ว");
      fetchEventData();
    }
    setConfirmingId(null);
  };

  const handleRevokeFace = async (photoId: string) => {
    setConfirmingId(photoId);
    const res = await fetch("/api/user/confirm-face", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId, action: "REVOKE" }),
    });
    if (res.ok) {
      alert("ถอนความยินยอมสำเร็จ! รูปกลับไปเบลอตามเดิม");
      fetchEventData();
    }
    setConfirmingId(null);
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    });
  };

  if (loading || isSessionLoading)
    return (
      <div className="min-h-screen flex justify-center items-center">
        กำลังโหลด...
      </div>
    );
  if (!event) return null;

  if (event.error) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-red-50 border border-red-200 text-red-600 p-8 rounded-2xl max-w-lg text-center shadow-sm">
          <h2 className="text-xl font-bold mb-2">ไม่สามารถเข้าถึงได้</h2>
          <p>{event.error}</p>
          <Link
            href="/"
            className="mt-6 inline-block bg-white text-gray-800 font-medium px-6 py-2 rounded-lg hover:bg-gray-100 transition shadow-sm border border-gray-200"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20 font-sans">
      <div className="bg-white shadow-sm p-8 text-center relative">
        <h1 className="text-3xl font-bold mb-2">{event.name}</h1>
        <p className="text-gray-500 mb-4">
          วันที่จัดงาน: {new Date(event.date).toLocaleDateString("th-TH")}
        </p>

        <button
          onClick={handleShare}
          className="inline-flex items-center gap-2 px-5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-full transition shadow-sm"
        >
          {isCopied ? "✅ คัดลอกลิงก์แล้ว" : "🔗 แชร์กิจกรรม"}
        </button>
      </div>

      <div className="max-w-6xl mx-auto p-4 mt-6">
        {!session && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 shadow-sm mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-left">
              <h2 className="text-lg font-bold text-blue-900">
                คุณกำลังเข้าชมในฐานะผู้เยี่ยมชม (Guest)
              </h2>
              <p className="text-blue-700 text-sm">
                รูปภาพทั้งหมดถูกเบลอเพื่อปกป้องข้อมูลส่วนบุคคลตาม พ.ร.บ.
                คุ้มครองข้อมูลส่วนบุคคล (PDPA)
              </p>
            </div>
            <Link
              href="/login"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition whitespace-nowrap shadow-md"
            >
              เข้าสู่ระบบเพื่อปลดล็อครูปภาพ
            </Link>
          </div>
        )}

        {session && (
          <div className="bg-white border rounded-xl p-6 shadow-sm mb-8">
            <h2 className="text-lg font-bold mb-4">อัปโหลดรูปภาพของคุณ</h2>
            <ImageUploadDropzone eventId={eventId} />
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* 2. >>> เพิ่มเครื่องหมาย ? ตรง .photos?.map ป้องกันหน้าเว็บพัง <<< */}
          {event.photos?.map((photo) => (
            <PhotoThumbnail
              key={photo.id}
              photo={photo}
              onClick={() => setSelectedPhoto(photo)}
            />
          ))}
        </div>
      </div>

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
        >
          <button className="absolute top-6 right-6 text-white text-4xl hover:text-gray-300 transition">
            &times;
          </button>

          <div
            className="relative inline-block max-w-full max-h-[75vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedPhoto.blurredUrl || selectedPhoto.url}
              alt="Enlarged Blurred"
              className="max-w-full max-h-[75vh] w-auto h-auto block rounded-lg shadow-2xl"
              onLoad={(e) =>
                setModalImgDim({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                })
              }
            />

            {selectedPhoto.isUnlocked &&
              modalImgDim.w > 0 &&
              selectedPhoto.myFaces?.map((face) => {
                const top = (face.y / modalImgDim.h) * 100;
                const right =
                  ((modalImgDim.w - (face.x + face.w)) / modalImgDim.w) * 100;
                const bottom =
                  ((modalImgDim.h - (face.y + face.h)) / modalImgDim.h) * 100;
                const left = (face.x / modalImgDim.w) * 100;

                return (
                  <img
                    key={face.id}
                    src={selectedPhoto.url}
                    className="absolute inset-0 w-full h-full rounded-lg"
                    style={{
                      clipPath: `inset(${top}% ${right}% ${bottom}% ${left}%)`,
                    }}
                    alt="My Clear Face"
                  />
                );
              })}
          </div>

          {session && (
            <div
              className="mt-6 flex flex-wrap gap-4 justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => handleConfirmFace(selectedPhoto.id)}
                disabled={
                  !selectedPhoto.isPendingMyConfirmation ||
                  confirmingId === selectedPhoto.id
                }
                className={`px-8 py-3 rounded-full font-bold shadow-lg transition flex items-center gap-2 ${
                  selectedPhoto.isPendingMyConfirmation
                    ? "bg-blue-600 hover:bg-blue-700 text-white transform hover:scale-105"
                    : selectedPhoto.isUnlocked
                      ? "bg-green-500 text-white cursor-not-allowed"
                      : "bg-gray-500 text-gray-300 cursor-not-allowed"
                }`}
              >
                {confirmingId === selectedPhoto.id
                  ? "กำลังประมวลผล..."
                  : selectedPhoto.isUnlocked
                    ? "✅ คุณปลดล็อครูปนี้แล้ว"
                    : "✅ ใช่ฉัน (ปลดล็อครูปนี้)"}
              </button>

              {selectedPhoto.isUnlocked && (
                <button
                  onClick={() => handleRevokeFace(selectedPhoto.id)}
                  disabled={confirmingId === selectedPhoto.id}
                  className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-full font-bold shadow-lg transition flex items-center gap-2 transform hover:scale-105"
                >
                  ❌ ถอนความยินยอม (เบลอรูป)
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PhotoThumbnail({
  photo,
  onClick,
}: {
  photo: Photo;
  onClick: () => void;
}) {
  const [imgDim, setImgDim] = useState({ w: 0, h: 0 });
  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl bg-gray-200 shadow-sm cursor-pointer transition-all hover:opacity-90 ${photo.isUnlocked ? "ring-4 ring-green-400" : ""}`}
    >
      <img
        src={photo.blurredUrl || photo.url}
        onLoad={(e) =>
          setImgDim({
            w: e.currentTarget.naturalWidth,
            h: e.currentTarget.naturalHeight,
          })
        }
        className="w-full h-auto block"
        alt="Thumbnail Blurred"
      />
      {photo.isUnlocked &&
        imgDim.w > 0 &&
        photo.myFaces?.map((face) => {
          const top = (face.y / imgDim.h) * 100;
          const right = ((imgDim.w - (face.x + face.w)) / imgDim.w) * 100;
          const bottom = ((imgDim.h - (face.y + face.h)) / imgDim.h) * 100;
          const left = (face.x / imgDim.w) * 100;
          return (
            <img
              key={face.id}
              src={photo.url}
              className="absolute inset-0 w-full h-full"
              style={{
                clipPath: `inset(${top}% ${right}% ${bottom}% ${left}%)`,
              }}
              alt="Clear Face Thumbnail"
            />
          );
        })}
      {!photo.isUnlocked && (
        <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 text-white text-xs font-semibold rounded-md">
          🔒 รอปลดล็อก
        </div>
      )}
    </div>
  );
}