"use client";

import ExcelMemberImportModal from "@/components/ExcelMemberImportModal";
import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Settings,
  Share2,
  Check,
} from "lucide-react";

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
  status: string;
  faces: DetectedFace[];
};

export default function PhotoGallery({
  eventId,
  currentUserId,
}: {
  eventId: string;
  currentUserId: string;
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState<EventPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // สถานะสำหรับเก็บบอกว่าปุ่มแชร์ของรูปไหนเพิ่งถูกกดคัดลอกลิงก์ไป
  const [copiedPhotoId, setCopiedPhotoId] = useState<string | null>(null);

  // โหมดจำลองมุมมอง User สำหรับ Admin
  const [simulateUserBlurView, setSimulateUserBlurView] = useState(false);

  const searchParams = useSearchParams();
  const highlightPhotoId = searchParams.get("photoId");

  const fetchPhotos = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        cache: "no-store",
      });

      if (res.status === 403) {
        setAccessDenied(true);
        return;
      }

      const data = await res.json();
      if (res.ok) {
        setPhotos(data.photos || []);
        setIsAdmin(Boolean(data.isAdmin));
        setAccessDenied(false);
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

  useEffect(() => {
    if (!loading && highlightPhotoId) {
      const el = document.getElementById(`photo-${highlightPhotoId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [loading, highlightPhotoId, photos]);

  // ฟังก์ชันกดแชร์ (คัดลอกลิงก์พร้อมระบุ photoId ลงคลิปบอร์ด)
  const handleSharePhoto = (photoId: string) => {
    const shareUrl = `${window.location.origin}/events/${eventId}?photoId=${photoId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedPhotoId(photoId);
      setTimeout(() => {
        setCopiedPhotoId(null);
      }, 2000);
    });
  };

  const handleToggleFaceUnlock = async (
    faceId: string,
    currentUnlocked: boolean,
  ) => {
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

  if (accessDenied && !isAdmin) {
    return (
      <div className="p-8 text-center bg-red-50 border border-red-200 rounded-2xl max-w-lg mx-auto my-8">
        <h3 className="text-lg font-bold text-red-700 mb-1">
          คุณไม่มีสิทธิ์เข้าถึงแกลเลอรีนี้
        </h3>
        <p className="text-sm text-red-600">
          เฉพาะผู้ดูแลระบบ (Admin) หรือสมาชิกที่ได้รับการ Import
          รายชื่อเข้าสู่งานกิจกรรมนี้เท่านั้นจึงจะเข้าดูรูปภาพได้
        </p>
      </div>
    );
  }

  const shouldApplyBlurRestriction = !isAdmin || simulateUserBlurView;

  return (
    <div className="space-y-6 p-4">
      {/* แผงควบคุมพิเศษสำหรับ Admin */}
      {isAdmin && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-blue-50 border border-blue-200 p-4 rounded-2xl shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-blue-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                ADMIN BYPASS MODE
              </span>
              <h3 className="text-sm font-bold text-blue-900">
                สิทธิ์ผู้ดูแลระบบ (ไม่โดนจำกัดสิทธิ์เหมือน User)
              </h3>
            </div>
            <p className="text-xs text-blue-700 mt-1">
              คุณสามารถมองเห็นรูปภาพทั้งหมด (รวมถึงรูปใน Stack ที่ยังไม่
              Publish) และคลิกปลดเบลอ/ล็อกเบลอใบหน้าของใครก็ได้
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setSimulateUserBlurView((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                simulateUserBlurView
                  ? "bg-amber-500 text-white border-amber-600"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
              }`}
            >
              {simulateUserBlurView ? (
                <>
                  <Eye className="w-4 h-4" />
                  <span>กำลังจำลองมุมมอง User (คลิกเพื่อกลับโหมด Admin)</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>โหมด Admin ภาพชัด (คลิกเพื่อดูมุมมองแบบ User)</span>
                </>
              )}
            </button>

            <button
              onClick={() =>
                router.push(`/dashboard/admin/events/${eventId}/upload`)
              }
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition"
            >
              <Settings className="w-4 h-4" />
              <span>จัดการ Stack & รูปซ้ำ</span>
            </button>

            <ExcelMemberImportModal eventId={eventId} onSuccess={fetchPhotos} />
          </div>
        </div>
      )}

      {photos.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          ยังไม่มีรูปภาพในแกลเลอรีนี้
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {photos.map((photo) => {
            const faces = photo.faces || [];
            const clearImageUrl = photo.url || photo.originalUrl || "";
            const blurredImageUrl = photo.blurredUrl || clearImageUrl;

            const unlockedFaces = faces.filter(
              (f) => f.isUnlocked || f.matchStatus === "CONFIRMED",
            );

            const interactiveFaces = isAdmin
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
                {/* ป้ายบอกสถานะรูปสำหรับ Admin */}
                {isAdmin && (
                  <div className="absolute top-2 left-2 z-20 flex gap-1.5">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded shadow ${
                        photo.isPublished
                          ? "bg-green-600 text-white"
                          : "bg-amber-500 text-white"
                      }`}
                    >
                      {photo.isPublished
                        ? "PUBLISHED"
                        : "STACKED (ยังไม่ปล่อยให้ User)"}
                    </span>
                    {photo.isDuplicate && (
                      <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                        รูปซ้ำ
                      </span>
                    )}
                  </div>
                )}

                {/* 📌 ปุ่มแชร์รูปภาพ (วางไว้มุมบนขวาของการ์ดรูป) */}
                <button
                  onClick={() => handleSharePhoto(photo.id)}
                  className="absolute top-2 right-2 z-20 flex items-center gap-1 bg-black/70 hover:bg-black text-white text-xs px-2.5 py-1.5 rounded-lg shadow backdrop-blur-sm transition"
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
                      <span className="text-[10px]">แชร์</span>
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
                        const y1 = toPercent(face.bboxY ?? face.boxY);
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
                    const top = toPercent(face.bboxY ?? face.boxY);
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
                            ? `คลิกเพื่อ ${isFaceUnlocked ? "ล็อกเบลอ" : "ปลดเบลอ"} (${face.matchedUser?.name || "ไม่ระบุชื่อ"})`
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