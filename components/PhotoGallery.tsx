// ไฟล์: components/PhotoGallery.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Unlock,
  Share2,
  Check,
  UploadCloud,
  Clock,
  CopyCheck,
  Layers,
  ChevronDown,
  ChevronUp,
  Link2,
} from "lucide-react";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";
import AutoUnlockButton from "@/components/AutoUnlockButton";

type DetectedFace = {
  id: string;
  matchedUserId: string | null;
  userId?: string | null;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
  boxX?: number;
  boxY?: number;
  boxWidth?: number;
  boxHeight?: number;
  isUnlocked: boolean;
  matchStatus?: string;
  matchedUser?: {
    id: string;
    name: string;
    email: string;
    studentId: string | null;
  } | null;
};

type EventPhoto = {
  id: string;
  url: string;
  originalUrl?: string;
  blurredUrl: string | null;
  isPublished: boolean;
  isDuplicate?: boolean;
  approvalStatus?: string;
  status: string;
  faces: DetectedFace[];
};

export default function PhotoGallery({
  eventId,
  currentUserId,
}: {
  eventId: string;
  currentUserId: string | null;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isGuest, setIsGuest] = useState(!currentUserId);

  const [adminCounts, setAdminCounts] = useState({
    pending: 0,
    duplicates: 0,
    stacked: 0,
  });

  const [showUploader, setShowUploader] = useState(false);
  const [copiedPhotoId, setCopiedPhotoId] = useState<string | null>(null);
  const [copiedEventLink, setCopiedEventLink] = useState(false);
  const [simulateUserBlurView, setSimulateUserBlurView] = useState(false);

  const searchParams = useSearchParams();
  const highlightPhotoId = searchParams.get("photoId");

  const fetchPhotos = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        cache: "no-store",
      });

      const data = await res.json();
      if (res.ok) {
        const allPhotos: EventPhoto[] = data.photos || [];
        const adminFlag = Boolean(data.isAdmin);
        const guestFlag = Boolean(data.isGuest || !currentUserId);

        setIsAdmin(adminFlag);
        setIsGuest(guestFlag);

        const publishedOnly = allPhotos.filter((p) => p.isPublished);
        setPhotos(publishedOnly);

        if (adminFlag) {
          const queueRes = await fetch(`/api/admin/events/${eventId}/upload`, {
            cache: "no-store",
          });
          if (queueRes.ok) {
            const queueData = await queueRes.json();
            setAdminCounts({
              pending: (queueData.pendingApprovalPhotos || []).length,
              duplicates: (queueData.duplicatePhotos || []).length,
              stacked: (queueData.stackedPhotos || []).length,
            });
          }
        }
      }
    } catch (error) {
      console.error("Fetch photos error:", error);
    } finally {
      setLoading(false);
    }
  }, [eventId, currentUserId]);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  useEffect(() => {
    if (!loading && highlightPhotoId) {
      const el = document.getElementById(`photo-${highlightPhotoId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [loading, highlightPhotoId, photos]);

  // ฟังก์ชันกดปุ่ม "แชร์กิจกรรม" (คัดลอกลิงก์หน้าแกลเลอรีกิจกรรม)
  const handleShareEvent = () => {
    const eventUrl = `${window.location.origin}/events/${eventId}`;
    navigator.clipboard.writeText(eventUrl).then(() => {
      setCopiedEventLink(true);
      setTimeout(() => setCopiedEventLink(false), 2000);
    });
  };

  // ฟังก์ชันกดแชร์รายรูปภาพ
  const handleSharePhoto = (photoId: string) => {
    const shareUrl = `${window.location.origin}/events/${eventId}?photoId=${photoId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedPhotoId(photoId);
      setTimeout(() => setCopiedPhotoId(null), 2000);
    });
  };

  const handleToggleFaceUnlock = async (
    faceId: string,
    currentUnlocked: boolean,
  ) => {
    // ถ้าเป็น Guest (ยังไม่ได้ Login) กดปลดล็อกแล้วให้พาไปหน้า Login ทันที
    if (isGuest || !currentUserId) {
      router.push("/login");
      return;
    }

    try {
      const res = await fetch("/api/user/confirm-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          detectedFaceId: faceId,
          forceUnlockState: isAdmin ? !currentUnlocked : true,
        }),
      });

      if (res.ok) {
        await fetchPhotos();
      } else {
        const err = await res.json();
        alert(err.error || "ไม่สามารถดำเนินการได้");
      }
    } catch (error) {
      console.error("Unlock error:", error);
    }
  };

  const toPercent = (val: number | undefined) => {
    const num = Number(val ?? 0);
    return num <= 1 && num > 0 ? num * 100 : num;
  };

  if (loading) {
    return <div className="p-6 text-center">กำลังโหลดแกลเลอรี...</div>;
  }

  // ถ้าเป็น Guest หรือ User ปกติ (หรือ Admin เปิดโหมดจำลอง) จะแสดงภาพเบลอเป็นหลัก
  const shouldApplyBlurRestriction =
    isGuest || !isAdmin || simulateUserBlurView;

  return (
    <div className="space-y-6">
      {/* แถบเครื่องมือด้านบนแกลเลอรี */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* 1. ปุ่มค้นหาใบหน้าของฉัน (ถ้าเป็น Guest กดแล้วจะพาไป Login) */}
          <AutoUnlockButton
            eventId={eventId}
            isGuest={isGuest}
            onUpdated={fetchPhotos}
          />

          {/* 2. ปุ่มแชร์กิจกรรม (แสดงทั้ง Admin, User และ Guest) */}
          <button
            type="button"
            onClick={handleShareEvent}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-800 hover:bg-gray-900 text-white text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
          >
            {copiedEventLink ? (
              <>
                <Check className="w-4 h-4 text-green-400" />
                <span className="text-green-400">คัดลอกลิงก์กิจกรรมแล้ว!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" />
                <span>แชร์กิจกรรม</span>
              </>
            )}
          </button>

          {/* 3. ปุ่มอัปโหลดรูปภาพเข้ากิจกรรม (เฉพาะผู้ที่ Login แล้ว) */}
          {!isGuest && (
            <button
              type="button"
              onClick={() => setShowUploader((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>อัปโหลดรูปภาพ</span>
              {showUploader ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          )}

          {/* 4. ปุ่มจัดการสำหรับ Admin */}
          {isAdmin && (
            <>
              <Link
                href={`/dashboard/admin/events/${eventId}/upload?tab=PENDING`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl shadow-sm transition"
              >
                <Clock className="w-4 h-4" />
                <span>รูปภาพที่ต้องอนุมัติ ({adminCounts.pending})</span>
              </Link>

              <Link
                href={`/dashboard/admin/events/${eventId}/upload?tab=DUPLICATES`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl shadow-sm transition"
              >
                <CopyCheck className="w-4 h-4" />
                <span>เจอภาพซ้ำ ({adminCounts.duplicates})</span>
              </Link>

              <Link
                href={`/dashboard/admin/events/${eventId}/upload?tab=STACK`}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm transition"
              >
                <Layers className="w-4 h-4" />
                <span>Stack รอปล่อย ({adminCounts.stacked})</span>
              </Link>
            </>
          )}
        </div>

        {/* ปุ่มสลับมุมมองจำลอง User สำหรับ Admin */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setSimulateUserBlurView((prev) => !prev)}
            className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-300 hover:bg-gray-100 text-gray-700 transition cursor-pointer"
          >
            {simulateUserBlurView
              ? "กำลังจำลองมุมมองภาพเบลอ (User)"
              : "สลับดูมุมมองภาพเบลอ (User)"}
          </button>
        )}
      </div>

      {/* ถาดอัปโหลดรูปภาพ (เฉพาะคนที่ Login แล้ว) */}
      {!isGuest && showUploader && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-200">
          <div className="mb-3">
            <h3 className="text-base font-bold text-gray-900">
              อัปโหลดรูปภาพกิจกรรม
            </h3>
            <p className="text-xs text-gray-500">
              เลือกอัปโหลดได้ทั้งแบบไฟล์รูปภาพหรือเลือกทั้งโฟลเดอร์
              รูปที่อัปโหลดจะถูกส่งให้ผู้ดูแลระบบตรวจสอบก่อนแสดงในแกลเลอรี
            </p>
          </div>
          <ImageUploadDropzone
            eventId={eventId}
            onSuccess={() => {
              setShowUploader(false);
              fetchPhotos();
            }}
          />
        </div>
      )}

      {/* แสดงรายการรูปภาพในแกลเลอรี */}
      {photos.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-gray-500 border border-gray-200">
          ยังไม่มีรูปภาพที่เผยแพร่ในแกลเลอรีนี้
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((photo) => {
            const faces = photo.faces || [];
            const clearImageUrl = photo.url || photo.originalUrl || "";
            const blurredImageUrl = photo.blurredUrl || clearImageUrl;

            // ถ้าเป็น Guest จะไม่มีการเจาะรูปลดเบลอใดๆ ทั้งสิ้น (เบลอ 100%)
            const unlockedFaces = isGuest
              ? []
              : faces.filter(
                  (f) => f.isUnlocked || f.matchStatus === "CONFIRMED",
                );

            const interactiveFaces = isGuest
              ? []
              : isAdmin
                ? faces
                : faces.filter((f) => {
                    const ownerId = f.matchedUserId ?? f.userId;
                    return (
                      ownerId === currentUserId &&
                      !f.isUnlocked &&
                      f.matchStatus !== "CONFIRMED"
                    );
                  });

            return (
              <div
                key={photo.id}
                id={`photo-${photo.id}`}
                className={`relative rounded-xl overflow-hidden shadow-md bg-gray-900 transition-all ${
                  highlightPhotoId === photo.id
                    ? "ring-4 ring-blue-500 scale-[1.01]"
                    : ""
                }`}
              >
                <button
                  onClick={() => handleSharePhoto(photo.id)}
                  className="absolute top-2 right-2 z-20 flex items-center gap-1 bg-black/70 hover:bg-black text-white text-xs px-2.5 py-1.5 rounded-lg shadow backdrop-blur-xs transition cursor-pointer"
                  title="คัดลอกลิงก์แชร์รูปภาพนี้"
                >
                  {copiedPhotoId === photo.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-green-400" />
                      <span className="text-[10px] text-green-400 font-medium">
                        คัดลอกแล้ว
                      </span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span className="text-[10px]">แชร์รูปนี้</span>
                    </>
                  )}
                </button>

                <div className="relative w-full aspect-square">
                  {!shouldApplyBlurRestriction ? (
                    <img
                      src={clearImageUrl}
                      alt="Admin Clear View"
                      className="absolute inset-0 w-full h-full object-cover select-none"
                    />
                  ) : (
                    <>
                      <img
                        src={blurredImageUrl}
                        alt="Blurred Event"
                        className="absolute inset-0 w-full h-full object-cover select-none"
                      />

                      {unlockedFaces.map((face) => {
                        const x1 = toPercent(face.bboxX ?? face.boxX);
                        const y1 = toPercent(face.bboxY ?? face.bboxY);
                        const x2 =
                          x1 + toPercent(face.bboxWidth ?? face.boxWidth);
                        const y2 =
                          y1 + toPercent(face.bboxHeight ?? face.boxHeight);
                        const polygon = `polygon(${x1}% ${y1}%, ${x2}% ${y1}%, ${x2}% ${y2}%, ${x1}% ${y2}%)`;

                        return (
                          <img
                            key={face.id}
                            src={clearImageUrl}
                            alt="Unlocked Face"
                            className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                            style={{
                              clipPath: polygon,
                              WebkitClipPath: polygon,
                            }}
                          />
                        );
                      })}
                    </>
                  )}

                  {interactiveFaces.map((face) => {
                    const left = toPercent(face.bboxX ?? face.boxX);
                    const top = toPercent(face.bboxY ?? face.bboxY);
                    const width = toPercent(face.bboxWidth ?? face.boxWidth);
                    const height = toPercent(face.bboxHeight ?? face.boxHeight);
                    const isFaceUnlocked =
                      face.isUnlocked || face.matchStatus === "CONFIRMED";

                    return (
                      <button
                        key={face.id}
                        onClick={() =>
                          handleToggleFaceUnlock(face.id, isFaceUnlocked)
                        }
                        style={{
                          left: `${left}%`,
                          top: `${top}%`,
                          width: `${width}%`,
                          height: `${height}%`,
                        }}
                        className={`absolute z-10 border-2 rounded transition flex items-end justify-center p-1 cursor-pointer ${
                          isAdmin
                            ? isFaceUnlocked
                              ? "border-green-400 bg-green-400/15 hover:bg-green-400/30"
                              : "border-red-400 bg-red-400/15 hover:bg-red-400/30"
                            : "border-yellow-400 bg-yellow-400/20 hover:bg-yellow-400/40"
                        }`}
                        title={
                          isAdmin
                            ? `คลิกเพื่อ ${
                                isFaceUnlocked ? "ล็อกเบลอ" : "ปลดเบลอ"
                              } (${face.matchedUser?.name || "ไม่ระบุชื่อ"})`
                            : "คลิกเพื่อปลดเบลอใบหน้าของคุณ"
                        }
                      >
                        <span className="bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap flex items-center gap-1">
                          {isAdmin ? (
                            <>
                              {isFaceUnlocked ? (
                                <Unlock className="w-3 h-3 text-green-400" />
                              ) : (
                                <Lock className="w-3 h-3 text-red-400" />
                              )}
                              <span>
                                {face.matchedUser?.name || "ไม่ทราบชื่อ"}
                              </span>
                            </>
                          ) : (
                            "ปลดเบลอหน้าคุณ"
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
