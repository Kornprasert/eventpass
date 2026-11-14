// ไฟล์: app/dashboard/admin/events/[eventId]/upload/page.tsx
"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Send,
  X,
  Check,
  Loader2,
  ArrowLeft,
  Layers,
  Clock,
} from "lucide-react";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";

export default function AdminUploadPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = use(params);
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "STACK" ? "STACK" : "PENDING";

  const [activeTab, setActiveTab] = useState<"PENDING" | "STACK">(initialTab);
  const [stackedPhotos, setStackedPhotos] = useState<any[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setStackedPhotos(data.stackedPhotos || []);
        setPendingPhotos(data.pendingApprovalPhotos || []);
      }
    } catch (error) {
      console.error("Fetch Data Error:", error);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 5000);
    return () => clearInterval(timer);
  }, [fetchData]);

  // ฟังก์ชันกดยินยอม หรือ ปฏิเสธ รูปที่ User อัปโหลด
  const handleAction = async (
    photoId: string,
    action: "APPROVE_PHOTO" | "REJECT_PHOTO",
  ) => {
    if (
      action === "REJECT_PHOTO" &&
      !confirm("ยืนยันการปฏิเสธและลบรูปภาพนี้ออกจากระบบทันที?")
    ) {
      return;
    }

    setProcessingId(photoId);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, photoId }),
      });

      if (res.ok) {
        await fetchData();
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการดำเนินการ");
    } finally {
      setProcessingId(null);
    }
  };

  // ฟังก์ชัน Publish รูปใน Stack ทั้งหมดขึ้นแกลเลอรี
  const handlePublish = async () => {
    const readyCount = stackedPhotos.filter(
      (p) => p.status === "COMPLETED",
    ).length;
    if (readyCount === 0) {
      return alert(
        "กรุณารอให้ AI เบลอใบหน้าให้เสร็จอย่างน้อย 1 รูปก่อนกด Publish",
      );
    }
    if (!confirm("ยืนยันการปล่อย (Publish) รูปภาพใน Stack ทั้งหมดสู่แกลเลอรี?"))
      return;

    setProcessingId("PUBLISH_ALL");
    try {
      const res = await fetch(`/api/admin/events/${eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PUBLISH_STACK" }),
      });
      if (res.ok) {
        alert("ปล่อยรูปภาพขึ้นแกลเลอรีสำเร็จ!");
        await fetchData();
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการ Publish");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center text-gray-500">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-2" />
        <p>กำลังโหลดข้อมูลคิวรูปภาพ...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 font-sans text-gray-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href={`/events/${eventId}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800 mb-2"
          >
            <ArrowLeft className="w-4 h-4" /> กลับไปหน้าแกลเลอรีกิจกรรม
          </Link>
          <h1 className="text-2xl font-extrabold text-gray-900">
            จัดการรูปภาพที่ต้องอนุมัติ และคิวรอ Publish
          </h1>
        </div>
      </div>

      {/* กล่องอัปโหลดรูปสำหรับ Admin */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
        <h2 className="text-base font-bold text-gray-800 mb-3">
          อัปโหลดรูปภาพเข้ากิจกรรม (ระบบตรวจสอบและข้ามไฟล์ซ้ำด้วย SHA-256
          อัตโนมัติ)
        </h2>
        <ImageUploadDropzone eventId={eventId} onSuccess={fetchData} />
      </div>

      {/* ปุ่มสลับแท็บ */}
      <div className="flex flex-wrap gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab("PENDING")}
          className={`px-5 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "PENDING"
              ? "border-amber-500 text-amber-600 bg-amber-50/50 rounded-t-xl"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          รูปภาพที่ต้องอนุมัติ ({pendingPhotos.length})
        </button>

        <button
          onClick={() => setActiveTab("STACK")}
          className={`px-5 py-3 font-bold text-sm flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "STACK"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/50 rounded-t-xl"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          <Layers className="w-4 h-4" />
          Stack รอปล่อย Publish ({stackedPhotos.length})
        </button>
      </div>

      {/* เนื้อหาภายในแท็บ */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 min-h-[400px]">
        {/* แท็บที่ 1: รูปภาพที่ต้องอนุมัติ */}
        {activeTab === "PENDING" && (
          <div>
            <p className="text-sm text-gray-600 mb-6">
              รูปภาพที่ผู้ใช้งานอัปโหลดเข้ามา (ผ่านการคัดกรองไฟล์ซ้ำ SHA-256
              แล้ว) หากกด <strong>ยินยอม</strong> ระบบจะส่งไปสกัดเวกเตอร์ใบหน้า
              เบลอหน้า และเก็บเข้า Stack รอปล่อย Publish หากกด{" "}
              <strong>ปฏิเสธ</strong> ระบบจะลบรูปทิ้งทันที
            </p>

            {pendingPhotos.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                ไม่มีรูปภาพที่รออนุมัติในขณะนี้
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {pendingPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="border border-gray-200 rounded-2xl overflow-hidden bg-gray-50 flex flex-col shadow-xs"
                  >
                    <div className="relative aspect-square bg-gray-900">
                      <img
                        src={photo.url}
                        className="w-full h-full object-cover"
                        alt="pending"
                      />
                    </div>
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3 bg-white">
                      <div className="text-xs text-gray-500 truncate">
                        อัปโหลดโดย:{" "}
                        <span className="font-semibold text-gray-800">
                          {photo.uploadedBy?.name || "ผู้ใช้งาน"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() =>
                            handleAction(photo.id, "APPROVE_PHOTO")
                          }
                          disabled={processingId === photo.id}
                          className="bg-green-600 hover:bg-green-700 text-white py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-4 h-4" /> ยินยอม
                        </button>
                        <button
                          onClick={() => handleAction(photo.id, "REJECT_PHOTO")}
                          disabled={processingId === photo.id}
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
        )}

        {/* แท็บที่ 2: Stack รอปล่อย Publish */}
        {activeTab === "STACK" && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <p className="text-sm text-gray-600">
                รูปภาพที่ผ่านการอนุมัติและส่งให้ AI สกัดใบหน้า/เบลอหน้าแล้ว
                เมื่อกด <strong>Publish ทั้งหมด</strong>{" "}
                รูปเหล่านี้จะไปแสดงในแกลเลอรีของงานทันที
              </p>
              <button
                onClick={handlePublish}
                disabled={
                  processingId === "PUBLISH_ALL" || stackedPhotos.length === 0
                }
                className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl flex items-center gap-2 text-sm font-bold shadow-xs transition disabled:bg-gray-300 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Publish ทั้งหมด (
                {stackedPhotos.length})
              </button>
            </div>

            {stackedPhotos.length === 0 ? (
              <div className="py-16 text-center text-gray-400">
                ยังไม่มีรูปภาพใน Stack รอปล่อย Publish
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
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
      </div>
    </div>
  );
}