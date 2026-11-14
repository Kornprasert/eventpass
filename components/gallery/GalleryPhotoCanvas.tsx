// ไฟล์: components/gallery/GalleryPhotoCanvas.tsx
"use client";

import { Lock, Unlock, EyeOff } from "lucide-react";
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

  // กรองเฉพาะใบหน้าที่ได้รับการปลดเบลอแล้ว
  const unlockedFaces = isGuest
    ? []
    : faces.filter((f) => f.isUnlocked || f.matchStatus === "CONFIRMED");

  // กรองกรอบใบหน้าสำหรับคลิกโต้ตอบ (ใช้ในโหมด Lightbox)
  const interactiveFaces: DetectedFace[] =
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
        isThumbnail ? "relative w-full h-full" : "relative inline-block max-h-[75vh]"
      }
    >
      {/* Layer 0 & Layer 1: รูปภาพพื้นหลังและเลเยอร์เจาะรูปลดเบลอ (Clip-path Polygon) */}
      {!shouldApplyBlurRestriction ? (
        <img
          src={clearImageUrl}
          alt="Clear View"
          onLoad={(e) => onImageLoaded(photo.id, e)}
          className={`${baseImgClass} ${
            isThumbnail ? "group-hover:scale-105 transition-transform duration-300" : ""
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

      {/* Layer 2 (โหมด Thumbnail): แสดงกรอบสีเขียว/ส้ม/แดง สำหรับ Admin */}
      {isThumbnail &&
        isAdmin &&
        faces.map((face) => {
          const cat = getFaceLayerCategory(face, memberUserIds);
          if (cat === "GREEN" && !layers.greenRegistered) return null;
          if (cat === "ORANGE" && !layers.orangeWalkIn) return null;
          if (cat === "RED" && !layers.redUnknown) return null;

          const box = getFaceBoxPercent(dim, face);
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

      {/* Layer 3 (โหมด Lightbox): ปุ่มกรอบใบหน้าสำหรับกดปลดเบลอ หรือ ถอนความยินยอม */}
      {!isThumbnail &&
        onToggleFaceUnlock &&
        interactiveFaces.map((face) => {
          const box = getFaceBoxPercent(dim, face);
          const isFaceUnlocked =
            face.isUnlocked || face.matchStatus === "CONFIRMED";
          const cat = getFaceLayerCategory(face, memberUserIds);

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
              onClick={() => onToggleFaceUnlock(face.id, isFaceUnlocked)}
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
}