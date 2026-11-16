// ไฟล์: components/AutoUnlockButton.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ScanFace,
  Loader2,
  Check,
  X,
  CheckCircle2,
  Sparkles,
  EyeOff,
} from "lucide-react";

interface MatchedFaceItem {
  faceId: string;
  photoId: string;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
  isUnlocked: boolean;
  matchStatus: string;
  url: string;
  blurredUrl: string | null;
  minDistance: number;
}

export default function AutoUnlockButton({
  eventId,
  isGuest,
  onUpdated,
}: {
  eventId: string;
  isGuest?: boolean;
  onUpdated?: () => Promise<void> | void;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [matches, setMatches] = useState<MatchedFaceItem[]>([]);
  const [processingFaceId, setProcessingFaceId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // เก็บขนาดความกว้าง/ยาวจริงของรูปแต่ละใบ เพื่อแปลงค่าพิกเซลเป็น % สำหรับรูปเก่า
  const [imgDims, setImgDims] = useState<
    Record<string, { w: number; h: number }>
  >({});

  const getBoxPercent = (item: MatchedFaceItem) => {
    const dim = imgDims[item.photoId];
    let x = Number(item.bboxX ?? 0);
    let y = Number(item.bboxY ?? 0);
    let w = Number(item.bboxWidth ?? 0);
    let h = Number(item.bboxHeight ?? 0);

    // ถ้าค่าถูกเก็บเป็นพิกเซล (> 100) ให้หารด้วยขนาดรูปจริงเพื่อแปลงเป็น % (0-100)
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

  const handleOpenAndSearch = async () => {
    if (isGuest) {
      router.push("/login");
      return;
    }

    setIsOpen(true);
    setIsSearching(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/events/${eventId}/search`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "ไม่สามารถค้นหาใบหน้าได้");
      } else {
        setMatches(data.matches || []);
      }
    } catch {
      setErrorMsg("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    } finally {
      setIsSearching(false);
    }
  };

  const handleDecision = async (
    faceId: string,
    decision: "CONFIRM" | "REJECT" | "REVOKE_SINGLE",
  ) => {
    setProcessingFaceId(faceId);
    try {
      const res = await fetch("/api/user/confirm-face", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          detectedFaceId: faceId,
          forceUnlockState: decision === "CONFIRM",
          action: decision,
        }),
      });

      if (res.ok) {
        if (decision === "CONFIRM") {
          setMatches((prev) =>
            prev.map((m) =>
              m.faceId === faceId
                ? { ...m, isUnlocked: true, matchStatus: "CONFIRMED" }
                : m,
            ),
          );
        } else if (decision === "REVOKE_SINGLE") {
          // กดถอนความยินยอม -> สลับสถานะกลับไปเบลอ (PENDING_USER) โดยรูปยังอยู่ในรายการให้กดใหม่ได้
          setMatches((prev) =>
            prev.map((m) =>
              m.faceId === faceId
                ? { ...m, isUnlocked: false, matchStatus: "PENDING_USER" }
                : m,
            ),
          );
        } else {
          // กดไม่ใช่ฉัน (REJECT) -> เอาออกจากรายการและคืนเข้ากองกลาง
          setMatches((prev) => prev.filter((m) => m.faceId !== faceId));
        }

        // สั่งให้ PhotoGallery ด้านหลังโหลดข้อมูลใหม่ทันทีเพื่ออัปเดตสถานะเบลอ/ปลดเบลอ
        if (onUpdated) {
          await onUpdated();
        }
        router.refresh();
      } else {
        const err = await res.json();
        alert(err.error || "ดำเนินการไม่สำเร็จ");
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setProcessingFaceId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpenAndSearch}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
      >
        <ScanFace className="w-4 h-4" />
        <span>ค้นหาใบหน้าของฉัน</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-100 text-purple-600 rounded-xl">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-gray-900">
                    ผลการค้นหาใบหน้าของคุณ (เปรียบเทียบจากเวกเตอร์ 5 มุม)
                  </h3>
                  <p className="text-xs text-gray-500">
                    กด <strong>&ldquo;ใช่ฉัน&rdquo;</strong>{" "}
                    เพื่อปลดเบลอรูปภาพในแกลเลอรี หรือ{" "}
                    <strong>&ldquo;ไม่ใช่ฉัน&rdquo;</strong>{" "}
                    เพื่อลบออกจากการแจ้งเตือน
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              {isSearching ? (
                <div className="py-16 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-10 h-10 text-purple-600 animate-spin mb-3" />
                  <p className="text-base font-bold text-gray-800">
                    AI กำลังเปรียบเทียบเวกเตอร์ใบหน้าทั้ง 5 มุมของคุณ...
                  </p>
                </div>
              ) : errorMsg ? (
                <div className="py-12 text-center">
                  <p className="text-red-600 font-bold mb-2">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="mt-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold rounded-xl cursor-pointer"
                  >
                    ปิดหน้าต่าง
                  </button>
                </div>
              ) : matches.length === 0 ? (
                <div className="py-16 text-center text-gray-500">
                  ไม่พบรูปภาพที่ตรงกับใบหน้าของคุณในกิจกรรมนี้
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                  {matches.map((item) => {
                    const box = getBoxPercent(item);
                    const x2 = box.left + box.width;
                    const y2 = box.top + box.height;
                    const polygon = `polygon(${box.left}% ${box.top}%, ${x2}% ${box.top}%, ${x2}% ${y2}%, ${box.left}% ${y2}%)`;
                    const isAlreadyConfirmed =
                      item.isUnlocked || item.matchStatus === "CONFIRMED";

                    return (
                      <div
                        key={item.faceId}
                        className="border border-gray-200 rounded-2xl overflow-hidden bg-gray-50 flex flex-col shadow-xs"
                      >
                        <div className="relative aspect-square bg-gray-900 overflow-hidden">
                          <img
                            src={item.blurredUrl || item.url}
                            alt="Blurred Base"
                            onLoad={(e) => {
                              const img = e.currentTarget;
                              if (img.naturalWidth && img.naturalHeight) {
                                setImgDims((prev) => ({
                                  ...prev,
                                  [item.photoId]: {
                                    w: img.naturalWidth,
                                    h: img.naturalHeight,
                                  },
                                }));
                              }
                            }}
                            className="w-full h-full object-contain select-none"
                          />

                          {/* แสดงภาพชัดเจาะรูเฉพาะเมื่อกดยืนยันแล้วเท่านั้น เพื่อป้องกันการแอบดูหน้าคนอื่นก่อนกดยืนยัน */}
                          {isAlreadyConfirmed ? (
                            <img
                              src={item.url}
                              alt="Face Preview"
                              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                              style={{
                                clipPath: polygon,
                                WebkitClipPath: polygon,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                left: `${box.left}%`,
                                top: `${box.top}%`,
                                width: `${box.width}%`,
                                height: `${box.height}%`,
                              }}
                              className="absolute border-2 border-dashed border-yellow-400 bg-yellow-400/10 rounded pointer-events-none"
                            />
                          )}
                        </div>

                        <div className="p-3.5 bg-white flex flex-col gap-2">
                          {isAlreadyConfirmed ? (
                            <div className="flex flex-col gap-2">
                              <div className="py-2 px-3 bg-green-50 text-green-700 border border-green-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                ปลดเบลอในแกลเลอรีแล้ว
                              </div>
                              <button
                                type="button"
                                disabled={processingFaceId === item.faceId}
                                onClick={() =>
                                  handleDecision(item.faceId, "REVOKE_SINGLE")
                                }
                                className="w-full py-2 px-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer shadow-xs"
                              >
                                <EyeOff className="w-4 h-4" />
                                ถอนความยินยอม
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                disabled={processingFaceId === item.faceId}
                                onClick={() =>
                                  handleDecision(item.faceId, "CONFIRM")
                                }
                                className="bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-4 h-4" /> ใช่ฉัน (ปลดเบลอ)
                              </button>
                              <button
                                type="button"
                                disabled={processingFaceId === item.faceId}
                                onClick={() =>
                                  handleDecision(item.faceId, "REJECT")
                                }
                                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                              >
                                <X className="w-4 h-4" /> ไม่ใช่ฉัน
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}