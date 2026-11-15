// ไฟล์: components/gallery/GalleryPhotoCanvas.tsx
"use client";

import { Unlock, EyeOff } from "lucide-react";
import {
  DetectedFace,
  EventPhoto,
  LayerState,
  getFaceBoxPercent,
  getFaceLayerCategory,
} from "./types";

interface GalleryPhotoCanvasProps {
  photo: EventPhoto;
  mode: "thumbnail" | "lightbox";
  isAdmin: boolean;
  isGuest: boolean;
  currentUserId: string | null;
  shouldApplyBlurRestriction: boolean;
  layers: LayerState;
  memberUserIds: Set<string>;
  dim?: { w: number; h: number };
  onImageLoaded: (
    photoId: string,
    e: React.SyntheticEvent<HTMLImageElement>
  ) => void;
  onToggleFaceUnlock?: (faceId: string, currentUnlocked: boolean) => void;
  isTogglingConsent?: boolean;
}

export default function GalleryPhotoCanvas({
  photo,
  mode,
  isAdmin,
  isGuest,
  currentUserId,
  shouldApplyBlurRestriction,
  layers,
  memberUserIds,
  dim,
  onImageLoaded,
  onToggleFaceUnlock,
  isTogglingConsent = false,
}: GalleryPhotoCanvasProps) {
  const faces = photo.faces || [];
  const clearImageUrl = photo.url || photo.originalUrl || "";
  const blurredImageUrl = photo.blurredUrl || clearImageUrl;

  const unlockedFaces = isGuest
    ? []
    : faces.filter((f) => f.isUnlocked || f.matchStatus === "CONFIRMED");

  // แสดงกรอบใบหน้าเฉพาะตอนคลิกขยายรูปใหญ่ (mode === "lightbox") เท่านั้น
  const lightboxFaces: DetectedFace[] =
    mode !== "lightbox" || isGuest
      ? []
      : isAdmin
        ? faces.filter((face) => {
            const cat = getFaceLayerCategory(face, memberUserIds);
            if (cat === "GREEN" && !layers.greenRegistered) return false;
            if (cat === "ORANGE" && !layers.orangeWalkIn) return false;
            if (cat === "RED" && !layers.redUnknown) return false;
            return true;
          })
        : faces.filter((f) => {
            const ownerId = f.matchedUserId ?? f.userId;
            return ownerId === currentUserId;
          });

  const isThumbnail = mode === "thumbnail";
  const baseImgClass = isThumbnail
    ? "absolute inset-0 w-full h-full object-cover select-none"
    : "max-h-[75vh] w-auto object-contain select-none rounded-lg";

  const overlayImgClass = isThumbnail
    ? "absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
    : "absolute inset-0 w-full h-full object-contain pointer-events-none select-none rounded-lg";

  return (
    <div
      className={
        isThumbnail
          ? "relative w-full h-full"
          : "relative inline-block max-h-[75vh]"
      }
    >
      {/* Layer 0 & Layer 1: รูปภาพพื้นหลังและเลเยอร์เจาะรูปลดเบลอเฉพาะคนที่ยินยอม */}
      {!shouldApplyBlurRestriction ? (
        <img
          src={clearImageUrl}
          alt="Clear View"
          onLoad={(e) => onImageLoaded(photo.id, e)}
          className={`${baseImgClass} ${
            isThumbnail
              ? "group-hover:scale-105 transition-transform duration-300"
              : ""
          }`}
        />
      ) : (
        <>
          <img
            src={blurredImageUrl}
            alt="Blurred Base"
            onLoad={(e) => onImageLoaded(photo.id, e)}
            className={baseImgClass}
          />

          {unlockedFaces.map((face) => {
            const box = getFaceBoxPercent(dim, face);
            const x2 = box.left + box.width;
            const y2 = box.top + box.height;
            const polygon = `polygon(${box.left}% ${box.top}%, ${x2}% ${box.top}%, ${x2}% ${y2}%, ${box.left}% ${y2}%)`;

            return (
              <img
                key={face.id}
                src={clearImageUrl}
                alt="Unlocked Face"
                className={overlayImgClass}
                style={{
                  clipPath: polygon,
                  WebkitClipPath: polygon,
                }}
              />
            );
          })}
        </>
      )}

      {/* แสดงกรอบใบหน้าเฉพาะตอนขยายรูปใหญ่ (Popup Lightbox) เท่านั้น */}
      {!isThumbnail &&
        lightboxFaces.map((face) => {
          const box = getFaceBoxPercent(dim, face);
          const isFaceUnlocked =
            face.isUnlocked || face.matchStatus === "CONFIRMED";
          const cat = getFaceLayerCategory(face, memberUserIds);

          // กรณีเป็น Admin: ดูได้อย่างเดียวว่าใครเป็นใคร (กดเบลอ/ปลดเบลอตามใจไม่ได้)
          // และถ้าเป็นกรอบสีแดง (RED) จะไม่แสดงป้ายข้อความใดๆ
          if (isAdmin) {
            const adminBoxStyle =
              cat === "GREEN"
                ? "border-green-400 bg-green-400/10"
                : cat === "ORANGE"
                  ? "border-amber-400 bg-amber-400/15"
                  : "border-red-500 bg-red-500/10";

            const labelText =
              cat === "GREEN"
                ? `${face.matchedUser?.name || "สมาชิก"}`
                : cat === "ORANGE"
                  ? `${face.matchedUser?.name || "สมาชิก"} (นอกรายชื่อ)`
                  : null; // สีแดงไม่ต้องแสดงข้อความ

            return (
              <div
                key={face.id}
                style={{
                  left: `${box.left}%`,
                  top: `${box.top}%`,
                  width: `${box.width}%`,
                  height: `${box.height}%`,
                }}
                className={`absolute z-10 border-2 rounded flex items-end justify-center p-1 pointer-events-none select-none ${adminBoxStyle}`}
              >
                {labelText && (
                  <span className="bg-black/85 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap shadow">
                    {labelText}
                  </span>
                )}
              </div>
            );
          }

          // กรณีเป็น User ทั่วไป: กดปลดเบลอ หรือ ถอนความยินยอมเฉพาะใบหน้าของตัวเองได้
          const userBoxStyle = isFaceUnlocked
            ? "border-green-400 hover:border-amber-400 bg-transparent hover:bg-amber-400/20"
            : "border-yellow-400 bg-yellow-400/20 hover:bg-yellow-400/40";

          return (
            <button
              key={face.id}
              type="button"
              disabled={isTogglingConsent}
              onClick={() =>
                onToggleFaceUnlock &&
                onToggleFaceUnlock(face.id, isFaceUnlocked)
              }
              style={{
                left: `${box.left}%`,
                top: `${box.top}%`,
                width: `${box.width}%`,
                height: `${box.height}%`,
              }}
              className={`absolute z-10 border-2 rounded transition flex items-end justify-center p-1 cursor-pointer ${userBoxStyle}`}
            >
              <span className="bg-black/85 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap flex items-center gap-1 shadow">
                {isFaceUnlocked ? (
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
}