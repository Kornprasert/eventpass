// ไฟล์: components/PhotoGallery.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Check,
  UploadCloud,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  Link2,
  Maximize2,
  Eye,
  Images,
} from "lucide-react";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";
import AutoUnlockButton from "@/components/AutoUnlockButton";
import EditEventDetailsModal from "@/components/EditEventDetailsModal";
import EventMemberSelectModal from "@/components/EventMemberSelectModal";
import EventAttendancePanel from "@/components/EventAttendancePanel";
import DeleteEventButton from "@/components/DeleteEventButton";

import { EventPhoto, LayerState } from "@/components/gallery/types";
import GalleryPhotoCanvas from "@/components/gallery/GalleryPhotoCanvas";
import PhotoLightboxModal from "@/components/gallery/PhotoLightboxModal";
import AdminQueueViews from "@/components/gallery/AdminQueueViews";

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

  const [activeView, setActiveView] = useState<"GALLERY" | "PENDING" | "STACK">(
    "GALLERY",
  );
  const [pendingPhotos, setPendingPhotos] = useState<EventPhoto[]>([]);
  const [stackedPhotos, setStackedPhotos] = useState<EventPhoto[]>([]);
  const [queueProcessingId, setQueueProcessingId] = useState<string | null>(
    null,
  );

  const [photoDims, setPhotoDims] = useState<
    Record<string, { w: number; h: number }>
  >({});

  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [isTogglingConsent, setIsTogglingConsent] = useState(false);

  const [layers, setLayers] = useState<LayerState>({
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
      const res = await fetch(`/api/events/${eventId}`, { cache: "no-store" });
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

        setPhotos(allPhotos.filter((p) => p.isPublished));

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

  useEffect(() => {
    if (!isAdmin || activeView !== "STACK") return;
    const timer = setInterval(fetchPhotos, 5000);
    return () => clearInterval(timer);
  }, [isAdmin, activeView, fetchPhotos]);

  useEffect(() => {
    if (!loading && highlightPhotoId) {
      if (photos.some((p) => p.id === highlightPhotoId)) {
        setActiveView("GALLERY");
        setSelectedPhotoId(highlightPhotoId);
      }
      const el = document.getElementById(`photo-${highlightPhotoId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [loading, highlightPhotoId, photos]);

  const handleShareEvent = () => {
    const eventUrl = `${window.location.origin}/events/${eventId}`;
    navigator.clipboard.writeText(eventUrl).then(() => {
      setCopiedEventLink(true);
      setTimeout(() => setCopiedEventLink(false), 2000);
    });
  };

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

  return (
    <div className="space-y-6">
      {/* แถบเครื่องมือด้านบนสุด */}
      <div className="bg-white p-4 rounded-2xl shadow-xs border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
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

          <AutoUnlockButton
            eventId={eventId}
            isGuest={isGuest}
            onUpdated={fetchPhotos}
          />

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

              <EventAttendancePanel eventId={eventId} />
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

          {isAdmin && eventInfo && (
            <DeleteEventButton eventId={eventId} eventTitle={eventInfo.name} />
          )}
        </div>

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

      {/* ถาดอัปโหลดรูปภาพ */}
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
              if (isAdmin) setActiveView("STACK");
            }}
          />
        </div>
      )}

      {/* มุมมองจัดการคิวของ Admin (PENDING / STACK) */}
      {isAdmin && (activeView === "PENDING" || activeView === "STACK") && (
        <AdminQueueViews
          activeView={activeView}
          pendingPhotos={pendingPhotos}
          stackedPhotos={stackedPhotos}
          queueProcessingId={queueProcessingId}
          onBackToGallery={() => setActiveView("GALLERY")}
          onQueueAction={handleQueueAction}
          onPublishStack={handlePublishStack}
        />
      )}

      {/* มุมมองแกลเลอรีหลัก */}
      {activeView === "GALLERY" && (
        <>
          {/* แถบควบคุมเปิด-ปิด Layer กรอบ 3 สีสำหรับ Admin */}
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

          {/* ตารางรูปภาพแกลเลอรี (3 คอลัมน์ขนาดใหญ่) */}
          {photos.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center text-gray-500 border border-gray-200">
              ยังไม่มีรูปภาพที่เผยแพร่ในแกลเลอรีนี้
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  id={`photo-${photo.id}`}
                  onClick={() => setSelectedPhotoId(photo.id)}
                  className={`group relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl bg-gray-900 cursor-pointer transition-all aspect-square ${
                    highlightPhotoId === photo.id
                      ? "ring-4 ring-blue-500 scale-[1.01]"
                      : ""
                  }`}
                >
                  <div className="absolute bottom-3 right-3 z-20 bg-black/65 text-white px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition pointer-events-none flex items-center gap-1.5 text-xs font-medium">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>ขยายรูปภาพ</span>
                  </div>

                  <GalleryPhotoCanvas
                    photo={photo}
                    mode="thumbnail"
                    isAdmin={isAdmin}
                    isGuest={isGuest}
                    currentUserId={currentUserId}
                    shouldApplyBlurRestriction={shouldApplyBlurRestriction}
                    layers={layers}
                    memberUserIds={memberUserIds}
                    dim={photoDims[photo.id]}
                    onImageLoaded={handleImageLoaded}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* หน้าต่าง Popup ขยายรูปใหญ่ */}
      {selectedPhoto && (
        <PhotoLightboxModal
          photo={selectedPhoto}
          isAdmin={isAdmin}
          isGuest={isGuest}
          currentUserId={currentUserId}
          shouldApplyBlurRestriction={shouldApplyBlurRestriction}
          layers={layers}
          memberUserIds={memberUserIds}
          dim={photoDims[selectedPhoto.id]}
          isDeletingPhoto={isDeletingPhoto}
          isTogglingConsent={isTogglingConsent}
          onClose={() => setSelectedPhotoId(null)}
          onDeletePhoto={handleAdminDeletePhoto}
          onToggleFaceUnlock={handleToggleFaceUnlock}
          onImageLoaded={handleImageLoaded}
        />
      )}
    </div>
  );
}