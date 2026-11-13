"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  Type,
  AlignLeft,
  Calendar,
  Loader2,
  ArrowRight,
} from "lucide-react";

export default function CreateEventPage() {
  const router = useRouter();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, date }),
      });

      if (res.ok) {
        const data = await res.json();
        // สร้างสำเร็จ โยนไปหน้าจัดการรูปรอเลย
        router.push(`/dashboard/edit-event/${data.data.id}`);
      } else {
        const data = await res.json();
        alert("ไม่สามารถสร้างกิจกรรมได้: " + (data.error || "เกิดข้อผิดพลาด"));
        setIsLoading(false);
      }
    } catch (error) {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
      setIsLoading(false);
    }
  };
  
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const res = await fetch("/api/auth/get-session");
        const session = await res.json();

        if (session?.user?.role !== "admin") {
          router.replace("/dashboard");
        } else {
          setIsCheckingAuth(false);
        }
      } catch (error) {
        router.replace("/dashboard");
      }
    };
    checkAdmin();
  }, [router]);

  // หน้าจอโหลดระหว่างตรวจสอบสิทธิ์ Admin
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50/50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-4" />
        <p className="text-sm text-gray-500 font-medium">
          กำลังตรวจสอบสิทธิ์...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/50 p-4 font-sans">
      <div className="w-full max-w-lg bg-white p-8 border border-gray-100 rounded-2xl shadow-xl">
        {/* ส่วนหัว */}
        <div className="text-center mb-8">
          <div className="mx-auto bg-blue-50 w-16 h-16 flex items-center justify-center rounded-2xl mb-4 shadow-sm border border-blue-100">
            <CalendarPlus className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            สร้างกิจกรรมใหม่
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            กรอกข้อมูลพื้นฐานเพื่อสร้างแกลเลอรีสำหรับกิจกรรมของคุณ
          </p>
        </div>

        {/* ฟอร์มสร้างกิจกรรม */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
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

          {/* ปุ่ม Submit */}
          <button
            type="submit"
            disabled={isLoading || !name || !date}
            className="w-full mt-2 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                กำลังสร้างกิจกรรม...
              </>
            ) : (
              <>
                สร้างกิจกรรม <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}