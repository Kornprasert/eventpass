// ไฟล์: components/gallery/AdminQueueViews.tsx
"use client";

import { Clock, Check, X, Layers, Send, Loader2 } from "lucide-react";
import { EventPhoto } from "./types";

interface AdminQueueViewsProps {
  activeView: "PENDING" | "STACK";
  pendingPhotos: EventPhoto[];
  stackedPhotos: EventPhoto[];
  queueProcessingId: string | null;
  onBackToGallery: () => void;
  onQueueAction: (
    photoId: string,
    action: "APPROVE_PHOTO" | "REJECT_PHOTO"
  ) => void;
  onPublishStack: () => void;
}

export default function AdminQueueViews({
  activeView,
  pendingPhotos,
  stackedPhotos,
  queueProcessingId,
  onBackToGallery,
  onQueueAction,
  onPublishStack,
}: AdminQueueViewsProps) {
  if (activeView === "PENDING") {
    return (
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
            onClick={onBackToGallery}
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="text-xs text-gray-500 truncate">
                    อัปโหลดโดย:{" "}
                    <span className="font-bold text-gray-800">
                      {photo.uploadedBy?.name || "ผู้ใช้งาน"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onQueueAction(photo.id, "APPROVE_PHOTO")}
                      disabled={queueProcessingId === photo.id}
                      className="bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> ยินยอม
                    </button>
                    <button
                      type="button"
                      onClick={() => onQueueAction(photo.id, "REJECT_PHOTO")}
                      disabled={queueProcessingId === photo.id}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> ปฏิเสธ
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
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
            onClick={onPublishStack}
            disabled={
              queueProcessingId === "PUBLISH_ALL" || stackedPhotos.length === 0
            }
            className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl flex items-center gap-2 text-sm font-bold shadow-xs transition disabled:bg-gray-300 cursor-pointer"
          >
            <Send className="w-4 h-4" /> Publish ทั้งหมด (
            {stackedPhotos.length})
          </button>
          <button
            type="button"
            onClick={onBackToGallery}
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stackedPhotos.map((photo) => (
            <div
              key={photo.id}
              className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-900 aspect-square shadow-xs"
            >
              <img
                src={photo.blurredUrl || photo.url}
                className="w-full h-full object-cover"
                alt="stacked"
              />
              <div className="absolute top-3 left-3">
                {photo.status === "COMPLETED" ? (
                  <span className="bg-green-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow">
                    เบลอหน้าเสร็จสิ้น
                  </span>
                ) : (
                  <span className="bg-amber-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />{" "}
                    กำลังเบลอ...
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}