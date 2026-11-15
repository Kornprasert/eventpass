// ไฟล์: components/gallery/PhotoLightboxModal.tsx
"use client";

import { X, Trash2, Loader2, Unlock, EyeOff } from "lucide-react";
import { EventPhoto, LayerState } from "./types";
import GalleryPhotoCanvas from "./GalleryPhotoCanvas";

interface PhotoLightboxModalProps {
  photo: EventPhoto;
  isAdmin: boolean;
  isGuest: boolean;
  currentUserId: string | null;
  shouldApplyBlurRestriction: boolean;
  layers: LayerState;
  memberUserIds: Set<string>;
  dim?: { w: number; h: number };
  isDeletingPhoto: boolean;
  isTogglingConsent: boolean;
  onClose: () => void;
  onDeletePhoto: (photoId: string) => void;
  onToggleFaceUnlock: (faceId: string, currentUnlocked: boolean) => void;
  onImageLoaded: (
    photoId: string,
    e: React.SyntheticEvent<HTMLImageElement>
  ) => void;
}

export default function PhotoLightboxModal({
  photo,
  isAdmin,
  isGuest,
  currentUserId,
  shouldApplyBlurRestriction,
  layers,
  memberUserIds,
  dim,
  isDeletingPhoto,
  isTogglingConsent,
  onClose,
  onDeletePhoto,
  onToggleFaceUnlock,
  onImageLoaded,
}: PhotoLightboxModalProps) {
  // ค้นหาใบหน้าของ User ปัจจุบันในรูปนี้ เพื่อแสดงปุ่มถอนความยินยอมด้านบนด้วย
  const myFacesInPhoto = currentUserId
    ? (photo.faces || []).filter(
        (f) => (f.matchedUserId ?? f.userId) === currentUserId
      )
    : [];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-gray-200 flex flex-col max-h-[92vh]"
      >
        {/* แถบด้านบนของ Popup */}
        <div className="px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-gray-50">
          <div className="text-sm font-bold text-gray-800">
            {isAdmin
              ? "ดูรูปภาพขนาดขยายและตรวจสอบรายชื่อจากกรอบใบหน้า"
              : "ดูรูปภาพขนาดขยาย (คลิกที่กรอบใบหน้าเพื่อ ปลดเบลอ หรือ ถอนความยินยอม)"}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* ปุ่มสลับ ปลดเบลอ / ถอนความยินยอม สำหรับเจ้าของใบหน้า */}
            {!isGuest &&
              myFacesInPhoto.map((myFace) => {
                const isCurrentlyUnlocked =
                  myFace.isUnlocked || myFace.matchStatus === "CONFIRMED";
                return (
                  <button
                    key={myFace.id}
                    type="button"
                    disabled={isTogglingConsent}
                    onClick={() =>
                      onToggleFaceUnlock(myFace.id, isCurrentlyUnlocked)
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

            {/* ปุ่มลบรูปภาพสำหรับ Admin */}
            {isAdmin && (
              <button
                type="button"
                disabled={isDeletingPhoto}
                onClick={() => onDeletePhoto(photo.id)}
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
              onClick={onClose}
              className="p-1.5 text-gray-500 hover:text-gray-800 hover:bg-gray-200 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* พื้นที่แสดงรูปภาพขยาย */}
        <div className="p-4 bg-gray-950 flex-1 overflow-auto flex items-center justify-center">
          <GalleryPhotoCanvas
            photo={photo}
            mode="lightbox"
            isAdmin={isAdmin}
            isGuest={isGuest}
            currentUserId={currentUserId}
            shouldApplyBlurRestriction={shouldApplyBlurRestriction}
            layers={layers}
            memberUserIds={memberUserIds}
            dim={dim}
            onImageLoaded={onImageLoaded}
            onToggleFaceUnlock={onToggleFaceUnlock}
            isTogglingConsent={isTogglingConsent}
          />
        </div>
      </div>
    </div>
  );
}