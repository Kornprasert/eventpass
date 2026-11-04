"use client";

import { useState, useEffect, useCallback } from "react";
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Send,
  X,
  Check,
  Trash2,
} from "lucide-react";
import ImageUploadDropzone from "@/components/ImageUploadDropzone"; // คอมโพเนนต์อัปโหลดของคุณ

export default function AdminUploadPage({
  params,
}: {
  params: { eventId: string };
}) {
  const [activeTab, setActiveTab] = useState<
    "STACK" | "PENDING" | "DUPLICATES"
  >("STACK");
  const [stackedPhotos, setStackedPhotos] = useState<any[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<any[]>([]);
  const [duplicateNotifs, setDuplicateNotifs] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/events/${params.eventId}/upload`);
      const data = await res.json();
      if (res.ok) {
        setStackedPhotos(data.stackedPhotos || []);
        setPendingPhotos(data.pendingApprovalPhotos || []);

        // กรองเอาเฉพาะแจ้งเตือนที่เป็นรูปซ้ำ
        const dups = (data.adminNotifications || []).filter(
          (n: any) => n.type === "DUPLICATE_PHOTO",
        );
        setDuplicateNotifs(dups);
      }
    } catch (error) {
      console.error("Fetch Data Error:", error);
    } finally {
      setLoading(false);
    }
  }, [params.eventId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ฟังก์ชัน Publish แกลเลอรี
  const handlePublish = async () => {
    if (!confirm("ยืนยันการ Publish รูปภาพในคิวทั้งหมดสู่สาธารณะ?")) return;
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/events/${params.eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "PUBLISH_STACK" }),
      });
      if (res.ok) {
        alert("Publish สำเร็จ!");
        fetchData();
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาด");
    } finally {
      setProcessing(false);
    }
  };

  // ฟังก์ชัน อนุมัติ/ปฏิเสธ รูปจาก User
  const handleApproval = async (
    photoId: string,
    action: "APPROVE_PHOTO" | "REJECT_PHOTO",
  ) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/events/${params.eventId}/upload`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, photoId }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาด");
    } finally {
      setProcessing(false);
    }
  };

  // ฟังก์ชัน ลบรูปซ้ำ
  const handleDeleteDuplicate = async (
    photoId: string,
    notificationId: string,
  ) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/events/${params.eventId}/upload`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId, notificationId }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาด");
    } finally {
      setProcessing(false);
    }
  };

  if (loading)
    return <div className="p-10 text-center">กำลังโหลดข้อมูล...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">
        จัดการรูปภาพและคิว (Admin)
      </h1>

      {/* ส่วนอัปโหลดรูปของ Admin */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border">
        <h2 className="text-lg font-bold mb-4">
          อัปโหลดรูปภาพ (รัน AI อัตโนมัติ)
        </h2>
        <ImageUploadDropzone eventId={params.eventId} onSuccess={fetchData} />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button
          onClick={() => setActiveTab("STACK")}
          className={`px-4 py-2 font-semibold ${activeTab === "STACK" ? "border-b-2 border-indigo-600 text-indigo-600" : "text-gray-500"}`}
        >
          คิวรอ Publish ({stackedPhotos.length})
        </button>
        <button
          onClick={() => setActiveTab("PENDING")}
          className={`px-4 py-2 font-semibold ${activeTab === "PENDING" ? "border-b-2 border-amber-600 text-amber-600" : "text-gray-500"}`}
        >
          รอนุมัติจาก User ({pendingPhotos.length})
        </button>
        <button
          onClick={() => setActiveTab("DUPLICATES")}
          className={`px-4 py-2 font-semibold ${activeTab === "DUPLICATES" ? "border-b-2 border-red-600 text-red-600" : "text-gray-500"}`}
        >
          รูปซ้ำ ({duplicateNotifs.length})
        </button>
      </div>

      {/* เนื้อหาแต่ละ Tab */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border min-h-[400px]">
        {/* Tab 1: STACK */}
        {activeTab === "STACK" && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <p className="text-gray-600">
                รูปภาพที่ผ่านการอนุมัติและประมวลผลแล้ว รอปล่อยสู่สาธารณะ
              </p>
              <button
                onClick={handlePublish}
                disabled={processing || stackedPhotos.length === 0}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center gap-2 font-semibold disabled:bg-gray-300"
              >
                <Send className="w-4 h-4" /> Publish ทั้งหมด
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stackedPhotos.map((photo) => (
                <img
                  key={photo.id}
                  src={photo.url}
                  className="w-full aspect-square object-cover rounded-xl border"
                  alt="stacked"
                />
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: PENDING */}
        {activeTab === "PENDING" && (
          <div>
            <p className="text-gray-600 mb-4">
              รูปภาพที่สมาชิกอัปโหลดเข้ามา รอให้คุณตรวจและอนุมัติเพื่อส่งให้ AI
              ทำงานต่อ
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {pendingPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative group border rounded-xl overflow-hidden"
                >
                  <img
                    src={photo.url}
                    className="w-full aspect-square object-cover"
                    alt="pending"
                  />
                  <div className="absolute inset-0 bg-black/60 flex flex-col justify-center items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                    <span className="text-white text-xs mb-2">
                      จาก: {photo.uploadedBy?.name}
                    </span>
                    <button
                      onClick={() => handleApproval(photo.id, "APPROVE_PHOTO")}
                      disabled={processing}
                      className="bg-green-500 text-white px-3 py-1.5 rounded-lg text-sm flex items-center gap-1 hover:bg-green-600"
                    >
                      <Check className="w-4 h-4" /> อนุมัติ (รัน AI)
                    </button>
                    <button
                      onClick={() => handleApproval(photo.id, "REJECT_PHOTO")}
                      disabled={processing}
                      className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm flex items-center gap-1 hover:bg-red-600"
                    >
                      <X className="w-4 h-4" /> ปฏิเสธ (ลบทิ้ง)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: DUPLICATES */}
        {activeTab === "DUPLICATES" && (
          <div>
            <p className="text-gray-600 mb-4">
              ระบบตรวจพบว่ารูปเหล่านี้มีความซ้ำซ้อนกับรูปที่มีอยู่ในงานแล้ว
              กรุณาลบออก
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {duplicateNotifs.map((notif) => (
                <div
                  key={notif.id}
                  className="border border-red-200 rounded-xl overflow-hidden bg-red-50 p-2"
                >
                  <img
                    src={notif.photo?.url}
                    className="w-full aspect-square object-cover rounded-lg mb-2"
                    alt="dup"
                  />
                  <button
                    onClick={() =>
                      handleDeleteDuplicate(notif.photoId, notif.id)
                    }
                    disabled={processing}
                    className="w-full bg-red-600 text-white py-1.5 rounded-lg text-sm flex justify-center items-center gap-1 hover:bg-red-700"
                  >
                    <Trash2 className="w-4 h-4" /> ลบรูปซ้ำ
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}