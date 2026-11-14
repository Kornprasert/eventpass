// ไฟล์: components/EditEventDetailsModal.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Pencil,
  Type,
  Calendar,
  AlignLeft,
  Loader2,
  X,
  Save,
} from "lucide-react";

interface EditEventDetailsModalProps {
  eventId: string;
  initialName: string;
  initialDescription: string | null;
  initialDate: string | Date;
  onUpdated?: () => void;
}

export default function EditEventDetailsModal({
  eventId,
  initialName,
  initialDescription,
  initialDate,
  onUpdated,
}: EditEventDetailsModalProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const formatDateForInput = (d: string | Date) => {
    try {
      const dateObj = new Date(d);
      return dateObj.toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription || "");
  const [date, setDate] = useState(formatDateForInput(initialDate));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setDescription(initialDescription || "");
      setDate(formatDateForInput(initialDate));
    }
  }, [isOpen, initialName, initialDescription, initialDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !date) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, date }),
      });

      if (res.ok) {
        setIsOpen(false);
        if (onUpdated) onUpdated();
        router.refresh();
      } else {
        const data = await res.json();
        alert("ไม่สามารถแก้ไขกิจกรรมได้: " + (data.error || "เกิดข้อผิดพลาด"));
      }
    } catch {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl shadow-sm transition cursor-pointer"
      >
        <Pencil className="w-4 h-4" />
        <span>แก้ไขกิจกรรม</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white p-6 sm:p-8 border border-gray-100 rounded-2xl shadow-2xl relative">
            <button
              type="button"
              onClick={() => !isSaving && setIsOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* ส่วนหัว */}
            <div className="text-center mb-6">
              <div className="mx-auto bg-amber-50 w-14 h-14 flex items-center justify-center rounded-2xl mb-3 shadow-xs border border-amber-100">
                <Pencil className="w-7 h-7 text-amber-600" />
              </div>
              <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
                แก้ไขข้อมูลแกลเลอรีกิจกรรม
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                ปรับปรุงชื่อกิจกรรม วันที่จัดงาน หรือรายละเอียดของแกลเลอรีนี้
              </p>
            </div>

            {/* ฟอร์มแก้ไขกิจกรรม (เหมือนหน้าสร้างกิจกรรม) */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-5 text-left">
              {/* ชื่อกิจกรรม */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  ชื่อกิจกรรม <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Type className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น งานรับปริญญา 2569"
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              {/* วันที่จัดกิจกรรม */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  วันที่จัดกิจกรรม <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              {/* รายละเอียดกิจกรรม */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  รายละเอียดกิจกรรม (ถ้ามี)
                </label>
                <div className="relative">
                  <div className="absolute top-3 left-0 pl-3 pointer-events-none">
                    <AlignLeft className="h-5 w-5 text-gray-400" />
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="คำอธิบายเพิ่มเติมเกี่ยวกับงานนี้..."
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-xl h-28 resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              {/* ปุ่มยกเลิก และ บันทึก */}
              <div className="grid grid-cols-2 gap-3 mt-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsOpen(false)}
                  className="w-full py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-sm rounded-xl transition cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !name || !date}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 px-4 rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-md disabled:bg-gray-300 disabled:text-gray-500 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      กำลังบันทึก...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      บันทึกการแก้ไข
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}