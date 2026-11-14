// ไฟล์: components/PhotoGallery.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Lock,
  Unlock,
  Check,
  UploadCloud,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  Link2,
  X,
  Trash2,
  Loader2,
  Maximize2,
  Eye,
  EyeOff,
  Images,
  Send,
} from "lucide-react";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";
import AutoUnlockButton from "@/components/AutoUnlockButton";
import EditEventDetailsModal from "@/components/EditEventDetailsModal";
import EventMemberSelectModal from "@/components/EventMemberSelectModal";
import DeleteEventButton from "@/components/DeleteEventButton";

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
  const [eventInfo, setEventInfo] = useState<{
    name: string;
    description: string | null;
    date: string;
  } | null>(null);
  const [memberUserIds, setMemberUserIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isGuest, setIsGuest] = useState(!currentUserId);

  // โหมดการแสดงผลสำหรับ Admin: GALLERY (รูปที่เผยแพร่แล้ว) | PENDING (รูปที่ต้องอนุมัติ) | STACK (Stack รอปล่อย)
  const [activeView, setActiveView] = useState<"GALLERY" | "PENDING" | "STACK">(
    "GALLERY",
  );
  const [pendingPhotos, setPendingPhotos] = useState<any[]>([]);
  const [stackedPhotos, setStackedPhotos] = useState<any[]>([]);
  const [queueProcessingId, setQueueProcessingId] = useState<string | null>(
    null,
  );

  const [photoDims, setPhotoDims] = useState<
    Record<string, { w: number; h: number }>
  >({});

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [isTogglingConsent, setIsTogglingConsent] = useState(false);

  const [layers, setLayers] = useState({
    greenRegistered: true,
    orangeWalkIn: true,
    redUnknown: true,
  });

  const [showUploader, setShowUploader] = useState(false);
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
        setMemberUserIds(new Set(data.memberUserIds || []));
        setEventInfo({
          name: data.name || "",
          description: data.description || "",
          date: data.date || new Date().toISOString(),
        });

        const publishedOnly = allPhotos.filter((p) => p.isPublished);
        setPhotos(publishedOnly);

        if (adminFlag) {
          const queueRes = await fetch(`/api/admin/events/${eventId}/upload`, {
            cache: "no-store",
          });
          if (queueRes.ok) {
            const queueData = await queueRes.json();
            setPendingPhotos(queueData.pendingApprovalPhotos || []);
            setStackedPhotos(queueData.stackedPhotos || []);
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
    window.addEventListener("attendance-updated", fetchPhotos);
    return () => window.removeEventListener("attendance-updated", fetchPhotos);
  }, [fetchPhotos]);

  // เมื่ออยู่ในหน้า Stack ให้รีเฟรชเช็กสถานะ AI เบลอหน้าทุก 5 วินาทีอัตโนมัติ
  useEffect(() => {
    if (!isAdmin || activeView !== "STACK") return;
    const timer = setInterval(fetchPhotos, 5000);
    return () => clearInterval(timer);
  }, [isAdmin, activeView, fetchPhotos]);

  useEffect(() => {
    if (!loading && highlightPhotoId) {
      const exists = photos.some((p) => p.id === highlightPhotoId);
      if (exists) {
        setActiveView("GALLERY");
        setSelectedPhotoId(highlightPhotoId);
      }
      const el = document.getElementById(`photo-${highlightPhotoId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [loading, highlightPhotoId, photos]);

  const handleShareEvent = () => {
    const eventUrl = `${window.location.origin}/events/${eventId}`;
    navigator.clipboard.writeText(eventUrl).then(() => {
      setCopiedEventLink(true);
      setTimeout(() => setCopiedEventLink(false), 2000);
    });
  };

  // ฟังก์ชันสำหรับ Admin กด ยินยอม หรือ ปฏิเสธ ในหน้ารูปภาพที่ต้องอนุมัติ
  const handleQueueAction = async (
    photoId: string,
    action: "APPROVE_PHOTO" | "REJECT_PHOTO",
  ) => {
    if (
      action === "REJECT_PHOTO" &&
      !window.confirm("ยืนยันการปฏิเสธและลบรูปภาพนี้ออกจากระบบทันที?")
    ) {
      return;
    }

    setQueueProcessingId(photoId);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, photoId }),
      });

      if (res.ok) {
        await fetchPhotos();
        router.refresh();
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการดำเนินการ");
    } finally {
      setQueueProcessingId(null);
    }
  };

  // ฟังก์ชันสำหรับ Admin กด Publish รูปทั้งหมดในหน้า Stack
  const handlePublishStack = async () => {
    const readyCount = stackedPhotos.filter(
      (p) => p.status === "COMPLETED",
    ).length;
    if (readyCount === 0) {
      return alert(
        "กรุณารอให้ AI เบลอใบหน้าให้เสร็จอย่างน้อย 1 รูปก่อนกด Publish",
      );
    }
    if (
      !window.confirm(
        "ยืนยันการปล่อย (Publish) รูปภาพใน Stack ทั้งหมดสู่แกลเลอรี?",
      )
    ) {
      return;
    }

    setQueueProcessingId("PUBLISH_ALL");
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PUBLISH_STACK" }),
      });
      if (res.ok) {
        alert("ปล่อยรูปภาพขึ้นแกลเลอรีสำเร็จ!");
        await fetchPhotos();
        setActiveView("GALLERY");
        router.refresh();
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการ Publish");
    } finally {
      setQueueProcessingId(null);
    }
  };

  const handleToggleFaceUnlock = async (
    faceId: string,
    currentUnlocked: boolean,
  ) => {
    if (isGuest || !currentUserId) {
      router.push("/login");
      return;
    }

    setIsTogglingConsent(true);
    try {
      const shouldRevoke = !isAdmin && currentUnlocked;

      const res = await fetch("/api/user/confirm-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          detectedFaceId: faceId,
          forceUnlockState: !currentUnlocked,
          action: shouldRevoke ? "REVOKE_SINGLE" : "CONFIRM",
        }),
      });

      if (res.ok) {
        await fetchPhotos();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "ไม่สามารถดำเนินการได้");
      }
    } catch (error) {
      console.error("Unlock/Revoke error:", error);
    } finally {
      setIsTogglingConsent(false);
    }
  };

  const handleAdminDeletePhoto = async (photoId: string) => {
    if (
      !window.confirm("ยืนยันการลบรูปภาพนี้ออกจากแกลเลอรีอย่างถาวรใช่หรือไม่?")
    ) {
      return;
    }

    setIsDeletingPhoto(true);
    try {
      const res = await fetch(`/api/events/${eventId}/photo/${photoId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setSelectedPhotoId(null);
        await fetchPhotos();
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "ลบรูปภาพไม่สำเร็จ");
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  const getFaceBoxPercent = (photoId: string, face: DetectedFace) => {
    const dim = photoDims[photoId];
    let x = Number(face.bboxX ?? face.boxX ?? 0);
    let y = Number(face.bboxY ?? face.boxY ?? 0);
    let w = Number(face.bboxWidth ?? face.boxWidth ?? 0);
    let h = Number(face.bboxHeight ?? face.boxHeight ?? 0);

    if (x > 100 || y > 100 || w > 100 || h > 100) {
      if (dim && dim.w > 0 && dim.h > 0) {
        x = (x / dim.w) * 100;
        y = (y / dim.h) * 100;
        w = (w / dim.w) * 100;
        h = (h / dim.h) * 100;
      }
    } else if (x <= 1 && y <= 1 && w <= 1 && h <= 1 && (w > 0 || h > 0)) {
      x *= 100;
      y *= 100;
      w *= 100;
      h *= 100;
    }

    return {
      left: Math.max(0, Math.min(100, x)),
      top: Math.max(0, Math.min(100, y)),
      width: Math.max(0, Math.min(100 - x, w)),
      height: Math.max(0, Math.min(100 - y, h)),
    };
  };

  const getFaceLayerCategory = (
    face: DetectedFace,
  ): "GREEN" | "ORANGE" | "RED" => {
    const ownerId = face.matchedUserId ?? face.userId;
    if (!ownerId) {
      return "RED";
    }
    if (memberUserIds.has(ownerId)) {
      return "GREEN";
    }
    return "ORANGE";
  };

  const handleImageLoaded = (
    photoId: string,
    e: React.SyntheticEvent<HTMLImageElement>,
  ) => {
    const img = e.currentTarget;
    if (img.naturalWidth && img.naturalHeight) {
      setPhotoDims((prev) => {
        if (
          prev[photoId]?.w === img.naturalWidth &&
          prev[photoId]?.h === img.naturalHeight
        ) {
          return prev;
        }
        return {
          ...prev,
          [photoId]: { w: img.naturalWidth, h: img.naturalHeight },
        };
      });
    }
  };

  if (loading) {
    return <div className="p-6 text-center">กำลังโหลดแกลเลอรี...</div>;
  }

  const shouldApplyBlurRestriction =
    isGuest || !isAdmin || simulateUserBlurView;

  const selectedPhoto = photos.find((p) => p.id === selectedPhotoId) || null;

  const myFacesInSelectedPhoto =
    selectedPhoto && currentUserId
      ? (selectedPhoto.faces || []).filter(
          (f) => (f.matchedUserId ?? f.userId) === currentUserId,
        )
      : [];

  return (
    <div className="space-y-4">
      {/* แถบเครื่องมือด้านบนสุด: รวมปุ่มทั้งหมดไว้จุดเดียวอย่างเป็นระเบียบ */}
      <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* ปุ่มสลับกลับมาดูแกลเลอรีหลัก (แสดงเมื่อ Admin กดดูหน้าอนุมัติรูป หรือหน้า Stack อยู่) */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setActiveView("GALLERY")}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl shadow-xs transition cursor-pointer ${
                activeView === "GALLERY"
                  ? "bg-gray-900 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-100"
              }`}
            >
              <Images className="w-4 h-4" />
              <span>รูปแกลเลอรี ({photos.length})</span>
            </button>
          )}

          {/* ปุ่มค้นหาใบหน้าของฉัน */}
          <AutoUnlockButton
            eventId={eventId}
            isGuest={isGuest}
            onUpdated={fetchPhotos}
          />

          {/* ปุ่มอัปโหลดรูปภาพ */}
          {!isGuest && (
            <button
              type="button"
              onClick={() => setShowUploader((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-xs transition cursor-pointer"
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

          {/* ปุ่มสำหรับ Admin: หน้ารูปภาพที่ต้องอนุมัติ, หน้า Stack รอปล่อย, เลือกรายชื่อ, แก้ไขกิจกรรม, ลบกิจกรรม */}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveView((prev) =>
                    prev === "PENDING" ? "GALLERY" : "PENDING",
                  )
                }
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl shadow-xs transition cursor-pointer ${
                  activeView === "PENDING"
                    ? "bg-amber-600 text-white ring-2 ring-amber-300"
                    : "bg-amber-500 hover:bg-amber-600 text-white"
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>รูปภาพที่ต้องอนุมัติ ({pendingPhotos.length})</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveView((prev) =>
                    prev === "STACK" ? "GALLERY" : "STACK",
                  )
                }
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-xl shadow-xs transition cursor-pointer ${
                  activeView === "STACK"
                    ? "bg-indigo-700 text-white ring-2 ring-indigo-300"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white"
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Stack รอปล่อย ({stackedPhotos.length})</span>
              </button>

              <EventMemberSelectModal eventId={eventId} />

              {eventInfo && (
                <EditEventDetailsModal
                  eventId={eventId}
                  initialName={eventInfo.name}
                  initialDescription={eventInfo.description}
                  initialDate={eventInfo.date}
                  onUpdated={fetchPhotos}
                />
              )}
            </>
          )}

          {/* ปุ่มแชร์กิจกรรม */}
          <button
            type="button"
            onClick={handleShareEvent}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-800 hover:bg-gray-900 text-white text-sm font-bold rounded-xl shadow-xs transition cursor-pointer"
          >
            {copiedEventLink ? (
              <>
                <Check className="w-4 h-4 text-green-400" />
                <span className="text-green-400">คัดลอกลิงก์แล้ว!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" />
                <span>แชร์กิจกรรม</span>
              </>
            )}
          </button>

          {/* ปุ่มลบกิจกรรมสำหรับ Admin */}
          {isAdmin && eventInfo && (
            <DeleteEventButton eventId={eventId} eventTitle={eventInfo.name} />
          )}
        </div>

        {/* ปุ่มสลับมุมมองจำลองภาพเบลอสำหรับ Admin */}
        {isAdmin && activeView === "GALLERY" && (
          <button
            type="button"
            onClick={() => setSimulateUserBlurView((prev) => !prev)}
            className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 transition cursor-pointer flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            {simulateUserBlurView
              ? "กำลังจำลองมุมมองภาพเบลอ (User)"
              : "สลับดูมุมมองภาพเบลอ (User)"}
          </button>
        )}
      </div>

      {/* ถาดอัปโหลดรูปภาพ (เปิด-ปิดได้จากปุ่มด้านบน) */}
      {!isGuest && showUploader && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-blue-200">
          <div className="mb-3">
            <h3 className="text-base font-bold text-gray-900">
              อัปโหลดรูปภาพเข้ากิจกรรม (คัดกรองและข้ามไฟล์ซ้ำด้วย SHA-256
              อัตโนมัติ)
            </h3>
            <p className="text-xs text-gray-500">
              เลือกอัปโหลดได้ทั้งแบบไฟล์รูปภาพหรือเลือกทั้งโฟลเดอร์
            </p>
          </div>
          <ImageUploadDropzone
            eventId={eventId}
            onSuccess={() => {
              setShowUploader(false);
              fetchPhotos();
              if (isAdmin) {
                setActiveView("STACK");
              }
            }}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* มุมมองที่ 1: หน้ารูปภาพที่ต้องอนุมัติ (แสดงเมื่อ Admin กดปุ่ม รูปภาพที่ต้องอนุมัติ) */}
      {/* ===================================================================== */}
      {isAdmin && activeView === "PENDING" && (
        <div className="bg-amber-50/40 p-6 rounded-2xl border border-amber-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/70 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-600" />
                หน้ารูปภาพที่ต้องอนุมัติ ({pendingPhotos.length} รูป)
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                รูปภาพที่สมาชิกอัปโหลดเข้ามา หากกด <strong>ยินยอม</strong>{" "}
                ระบบจะส่งไปให้ AI เบลอหน้าและเก็บเข้า Stack หากกด{" "}
                <strong>ปฏิเสธ</strong> ระบบจะลบรูปทิ้งทันที
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView("GALLERY")}
              className="text-xs font-bold text-gray-600 hover:text-gray-900 px-3 py-1.5 bg-white rounded-xl border border-gray-200 self-start cursor-pointer"
            >
              &larr; กลับไปดูรูปแกลเลอรี
            </button>
          </div>

          {pendingPhotos.length === 0 ? (
            <div className="py-16 text-center text-gray-400 bg-white rounded-xl border border-gray-100">
              ไม่มีรูปภาพที่รออนุมัติในขณะนี้
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {pendingPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="border border-gray-200 rounded-2xl overflow-hidden bg-white flex flex-col shadow-xs"
                >
                  <div className="relative aspect-square bg-gray-900">
                    <img
                      src={photo.url}
                      className="w-full h-full object-cover"
                      alt="pending"
                    />
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="text-[11px] text-gray-500 truncate">
                      โดย:{" "}
                      <span className="font-bold text-gray-800">
                        {photo.uploadedBy?.name || "ผู้ใช้งาน"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleQueueAction(photo.id, "APPROVE_PHOTO")
                        }
                        disabled={queueProcessingId === photo.id}
                        className="bg-green-600 hover:bg-green-700 text-white py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> ยินยอม
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleQueueAction(photo.id, "REJECT_PHOTO")
                        }
                        disabled={queueProcessingId === photo.id}
                        className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-1.5 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> ปฏิเสธ
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* มุมมองที่ 2: หน้า Stack รอปล่อย Publish (แสดงเมื่อ Admin กดปุ่ม Stack รอปล่อย) */}
      {/* ===================================================================== */}
      {isAdmin && activeView === "STACK" && (
        <div className="bg-indigo-50/40 p-6 rounded-2xl border border-indigo-200 space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-200/70 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-600" />
                หน้า Stack รอปล่อย Publish ({stackedPhotos.length} รูป)
              </h3>
              <p className="text-xs text-gray-600 mt-1">
                รูปภาพที่ผ่านการอนุมัติและส่งให้ AI เบลอใบหน้าแล้ว เมื่อกด{" "}
                <strong>Publish ทั้งหมด</strong>{" "}
                รูปเหล่านี้จะถูกเผยแพร่ขึ้นสู่แกลเลอรีทันที
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePublishStack}
                disabled={
                  queueProcessingId === "PUBLISH_ALL" ||
                  stackedPhotos.length === 0
                }
                className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl flex items-center gap-2 text-sm font-bold shadow-xs transition disabled:bg-gray-300 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Publish ทั้งหมด (
                {stackedPhotos.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveView("GALLERY")}
                className="text-xs font-bold text-gray-600 hover:text-gray-900 px-3 py-2.5 bg-white rounded-xl border border-gray-200 cursor-pointer"
              >
                &larr; กลับแกลเลอรี
              </button>
            </div>
          </div>

          {stackedPhotos.length === 0 ? (
            <div className="py-16 text-center text-gray-400 bg-white rounded-xl border border-gray-100">
              ยังไม่มีรูปภาพใน Stack รอปล่อย Publish
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {stackedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-900 aspect-square"
                >
                  <img
                    src={photo.blurredUrl || photo.url}
                    className="w-full h-full object-cover"
                    alt="stacked"
                  />
                  <div className="absolute top-2 left-2">
                    {photo.status === "COMPLETED" ? (
                      <span className="bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                        เบลอหน้าเสร็จสิ้น
                      </span>
                    ) : (
                      <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />{" "}
                        กำลังเบลอ...
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* มุมมองที่ 3: แกลเลอรีรูปภาพหลัก (แสดงเป็นค่าเริ่มต้น) */}
      {/* ===================================================================== */}
      {activeView === "GALLERY" && (
        <>
          {/* แถบควบคุมการเปิด-ปิด Layer กรอบสีทั้ง 3 ประเภท (แสดงเฉพาะ Admin) */}
          {isAdmin && (
            <div className="bg-white px-4 py-3 rounded-2xl shadow-xs border border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>เปิด-ปิด Layer ตำแหน่งใบหน้า (Location Layers):</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLayers((prev) => ({
                      ...prev,
                      greenRegistered: !prev.greenRegistered,
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                    layers.greenRegistered
                      ? "bg-green-50 border-green-500 text-green-800"
                      : "bg-gray-50 border-gray-200 text-gray-400"
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
                  กรอบเขียว: มีรายชื่อและมาเข้าร่วม
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLayers((prev) => ({
                      ...prev,
                      orangeWalkIn: !prev.orangeWalkIn,
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                    layers.orangeWalkIn
                      ? "bg-amber-50 border-amber-500 text-amber-800"
                      : "bg-gray-50 border-gray-200 text-gray-400"
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  กรอบส้ม: ไม่มีรายชื่อในงาน (แต่มีบัญชี)
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLayers((prev) => ({
                      ...prev,
                      redUnknown: !prev.redUnknown,
                    }))
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                    layers.redUnknown
                      ? "bg-red-50 border-red-500 text-red-800"
                      : "bg-gray-50 border-gray-200 text-gray-400"
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  กรอบแดง: คนนอก (Unknown)
                </button>
              </div>
            </div>
          )}

          {/* ตารางรูปภาพขนาดย่อ (5 คอลัมน์) คลิกเพื่อขยายใหญ่ */}
          {photos.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-500 border border-gray-200">
              ยังไม่มีรูปภาพที่เผยแพร่ในแกลเลอรีนี้
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
              {photos.map((photo) => {
                const faces = photo.faces || [];
                const clearImageUrl = photo.url || photo.originalUrl || "";
                const blurredImageUrl = photo.blurredUrl || clearImageUrl;

                const unlockedFaces = isGuest
                  ? []
                  : faces.filter(
                      (f) => f.isUnlocked || f.matchStatus === "CONFIRMED",
                    );

                return (
                  <div
                    key={photo.id}
                    id={`photo-${photo.id}`}
                    onClick={() => setSelectedPhotoId(photo.id)}
                    className={`group relative rounded-xl overflow-hidden shadow-xs hover:shadow-md bg-gray-900 cursor-pointer transition-all aspect-square ${
                      highlightPhotoId === photo.id
                        ? "ring-4 ring-blue-500 scale-[1.02]"
                        : ""
                    }`}
                  >
                    <div className="absolute bottom-2 right-2 z-20 bg-black/60 text-white p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition pointer-events-none">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>

                    <div className="relative w-full h-full">
                      {!shouldApplyBlurRestriction ? (
                        <img
                          src={clearImageUrl}
                          alt="Admin Clear View"
                          onLoad={(e) => handleImageLoaded(photo.id, e)}
                          className="absolute inset-0 w-full h-full object-cover select-none group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <>
                          <img
                            src={blurredImageUrl}
                            alt="Blurred Event"
                            onLoad={(e) => handleImageLoaded(photo.id, e)}
                            className="absolute inset-0 w-full h-full object-cover select-none"
                          />

                          {unlockedFaces.map((face) => {
                            const box = getFaceBoxPercent(photo.id, face);
                            const x2 = box.left + box.width;
                            const y2 = box.top + box.height;
                            const polygon = `polygon(${box.left}% ${box.top}%, ${x2}% ${box.top}%, ${x2}% ${y2}%, ${box.left}% ${y2}%)`;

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

                      {isAdmin &&
                        faces.map((face) => {
                          const cat = getFaceLayerCategory(face);
                          if (cat === "GREEN" && !layers.greenRegistered)
                            return null;
                          if (cat === "ORANGE" && !layers.orangeWalkIn)
                            return null;
                          if (cat === "RED" && !layers.redUnknown) return null;

                          const box = getFaceBoxPercent(photo.id, face);
                          const borderColor =
                            cat === "GREEN"
                              ? "border-green-400 bg-green-400/10"
                              : cat === "ORANGE"
                                ? "border-amber-400 bg-amber-400/15"
                                : "border-red-500 bg-red-500/15";

                          return (
                            <div
                              key={face.id}
                              style={{
                                left: `${box.left}%`,
                                top: `${box.top}%`,
                                width: `${box.width}%`,
                                height: `${box.height}%`,
                              }}
                              className={`absolute z-10 border-2 rounded-sm pointer-events-none ${borderColor}`}
                            />
                          );
                        })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Popup ขยายรูปภาพใหญ่ (Lightbox Modal) */}
      {selectedPhoto && (
        <div
          onClick={() => setSelectedPhotoId(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-gray-200 flex flex-col max-h-[92vh]"
          >
            <div className="px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-gray-50">
              <div className="text-sm font-bold text-gray-800">
                ดูรูปภาพขนาดขยาย (คลิกที่กรอบใบหน้าของคุณเพื่อ ปลดเบลอ หรือ
                ถอนความยินยอม)
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isGuest &&
                  myFacesInSelectedPhoto.map((myFace) => {
                    const isCurrentlyUnlocked =
                      myFace.isUnlocked || myFace.matchStatus === "CONFIRMED";
                    return (
                      <button
                        key={myFace.id}
                        type="button"
                        disabled={isTogglingConsent}
                        onClick={() =>
                          handleToggleFaceUnlock(myFace.id, isCurrentlyUnlocked)
                        }
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl transition disabled:opacity-50 cursor-pointer ${
                          isCurrentlyUnlocked
                            ? "bg-amber-600 hover:bg-amber-700 text-white"
                            : "bg-green-600 hover:bg-green-700 text-white"
                        }`}
                      >
                        {isCurrentlyUnlocked ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            ถอนความยินยอมใบหน้า (กลับไปเบลอ)
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            ปลดเบลอใบหน้าของฉัน
                          </>
                        )}
                      </button>
                    );
                  })}

                {isAdmin && (
                  <button
                    type="button"
                    disabled={isDeletingPhoto}
                    onClick={() => handleAdminDeletePhoto(selectedPhoto.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition disabled:opacity-50 cursor-pointer"
                  >
                    {isDeletingPhoto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        กำลังลบ...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        ลบรูปภาพ
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedPhotoId(null)}
                  className="p-1.5 text-gray-500 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-gray-950 flex-1 overflow-auto flex items-center justify-center">
              {(() => {
                const faces = selectedPhoto.faces || [];
                const clearImageUrl =
                  selectedPhoto.url || selectedPhoto.originalUrl || "";
                const blurredImageUrl =
                  selectedPhoto.blurredUrl || clearImageUrl;

                const unlockedFaces = isGuest
                  ? []
                  : faces.filter(
                      (f) => f.isUnlocked || f.matchStatus === "CONFIRMED",
                    );

                const interactiveFaces = isGuest
                  ? []
                  : isAdmin
                    ? faces.filter((face) => {
                        const cat = getFaceLayerCategory(face);
                        if (cat === "GREEN" && !layers.greenRegistered)
                          return false;
                        if (cat === "ORANGE" && !layers.orangeWalkIn)
                          return false;
                        if (cat === "RED" && !layers.redUnknown) return false;
                        return true;
                      })
                    : faces.filter((f) => {
                        const ownerId = f.matchedUserId ?? f.userId;
                        return ownerId === currentUserId;
                      });

                return (
                  <div className="relative inline-block max-h-[75vh]">
                    {!shouldApplyBlurRestriction ? (
                      <img
                        src={clearImageUrl}
                        alt="Admin Clear Large"
                        onLoad={(e) => handleImageLoaded(selectedPhoto.id, e)}
                        className="max-h-[75vh] w-auto object-contain select-none rounded-lg"
                      />
                    ) : (
                      <>
                        <img
                          src={blurredImageUrl}
                          alt="Blurred Large"
                          onLoad={(e) => handleImageLoaded(selectedPhoto.id, e)}
                          className="max-h-[75vh] w-auto object-contain select-none rounded-lg"
                        />

                        {unlockedFaces.map((face) => {
                          const box = getFaceBoxPercent(selectedPhoto.id, face);
                          const x2 = box.left + box.width;
                          const y2 = box.top + box.height;
                          const polygon = `polygon(${box.left}% ${box.top}%, ${x2}% ${box.top}%, ${x2}% ${y2}%, ${box.left}% ${y2}%)`;

                          return (
                            <img
                              key={face.id}
                              src={clearImageUrl}
                              alt="Unlocked Face Large"
                              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none rounded-lg"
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
                      const box = getFaceBoxPercent(selectedPhoto.id, face);
                      const isFaceUnlocked =
                        face.isUnlocked || face.matchStatus === "CONFIRMED";
                      const cat = getFaceLayerCategory(face);

                      const adminBoxStyle =
                        cat === "GREEN"
                          ? "border-green-400 bg-green-400/15 hover:bg-green-400/30"
                          : cat === "ORANGE"
                            ? "border-amber-400 bg-amber-400/20 hover:bg-amber-400/35"
                            : "border-red-500 bg-red-500/20 hover:bg-red-500/35";

                      const userBoxStyle = isFaceUnlocked
                        ? "border-green-400 hover:border-amber-400 bg-transparent hover:bg-amber-400/20"
                        : "border-yellow-400 bg-yellow-400/20 hover:bg-yellow-400/40";

                      const labelText =
                        cat === "GREEN"
                          ? `${face.matchedUser?.name || "สมาชิก"}`
                          : cat === "ORANGE"
                            ? `${face.matchedUser?.name || "สมาชิก"} (นอกรายชื่อ)`
                            : "Unknown (คนนอก)";

                      return (
                        <button
                          key={face.id}
                          type="button"
                          disabled={isTogglingConsent}
                          onClick={() =>
                            handleToggleFaceUnlock(face.id, isFaceUnlocked)
                          }
                          style={{
                            left: `${box.left}%`,
                            top: `${box.top}%`,
                            width: `${box.width}%`,
                            height: `${box.height}%`,
                          }}
                          className={`absolute z-10 border-2 rounded transition flex items-end justify-center p-1 cursor-pointer ${
                            isAdmin ? adminBoxStyle : userBoxStyle
                          }`}
                        >
                          <span className="bg-black/85 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap flex items-center gap-1 shadow">
                            {isAdmin ? (
                              <>
                                {isFaceUnlocked ? (
                                  <Unlock className="w-3 h-3 text-green-400" />
                                ) : (
                                  <Lock className="w-3 h-3 text-red-400" />
                                )}
                                <span>{labelText}</span>
                              </>
                            ) : isFaceUnlocked ? (
                              <>
                                <EyeOff className="w-3 h-3 text-amber-400" />
                                <span>ถอนความยินยอม (เบลอ)</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3 text-yellow-400" />
                                <span>คลิกปลดเบลอหน้าคุณ</span>
                              </>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}