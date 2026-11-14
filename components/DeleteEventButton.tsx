// ไฟล์: components/DeleteEventButton.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, AlertTriangle, X } from "lucide-react";

export default function DeleteEventButton({
  eventId,
  eventTitle,
}: {
  eventId: string;
  eventTitle: string;
}) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setShowModal(false);
        router.push("/dashboard");
        router.refresh();
      } else {
        const data = await res.json();
        alert(data.error || "ไม่สามารถลบกิจกรรมได้");
        setIsDeleting(false);
      }
    } catch {
      alert("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      setIsDeleting(false);
    }
  };

  return (
    <>
      {/* ปุ่มกดเปิด Popup ลบกิจกรรม */}
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl shadow-sm transition cursor-pointer"
      >
        <Trash2 className="w-4 h-4" />
        <span>ลบกิจกรรม</span>
      </button>

      {/* Popup ยืนยันการลบกิจกรรม */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 relative">
            <button
              type="button"
              onClick={() => !isDeleting && setShowModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-7 h-7" />
              </div>

              <h3 className="text-xl font-bold text-gray-900">
                ยืนยันการลบกิจกรรม?
              </h3>
              <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                คุณต้องการลบกิจกรรม{" "}
                <span className="font-bold text-gray-900">
                  &ldquo;{eventTitle}&rdquo;
                </span>{" "}
                ใช่หรือไม่? <br />
                <span className="text-red-600 font-semibold">
                  รูปภาพ ข้อมูลใบหน้า
                  และการแจ้งเตือนทั้งหมดในกิจกรรมนี้จะถูกลบอย่างถาวร
                </span>
              </p>

              <div className="grid grid-cols-2 gap-3 w-full mt-6">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setShowModal(false)}
                  className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-xl transition disabled:opacity-50"
                >
                  ปฏิเสธ (ยกเลิก)
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-50"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      กำลังลบ...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      ยืนยันการลบ
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
