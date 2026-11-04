"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PdpaPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // ล้างสถานะการผ่าน PDPA ชั่วคราวทุกครั้งที่กลับมาหน้านี้ เพื่อบังคับให้เริ่มนับหนึ่งใหม่
    sessionStorage.removeItem("pdpa_step_passed");
  }, []);

  const handleAcceptPdpa = async () => {
    if (!checked) return;

    const res = await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: true }),
    });

    if (res.ok) {
      // บันทึกตั๋วชั่วคราวว่าเพิ่งกดผ่านหน้า PDPA ในรอบนี้
      sessionStorage.setItem("pdpa_step_passed", "true");
      router.replace("/onboarding/face-scan");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-6 rounded-2xl shadow-lg max-w-lg w-full">
        <h1 className="text-xl font-bold mb-4">
          ข้อตกลงคุ้มครองข้อมูลส่วนบุคคล (PDPA)
        </h1>
        <div className="h-64 overflow-y-auto border p-4 rounded-lg text-sm text-gray-700 mb-4 bg-gray-50">
          <p>
            ระบบจะทำการเก็บข้อมูลใบหน้า 5
            มุมของท่านเพื่อแปลงเป็นเวกเตอร์สำหรับค้นหาและปกป้องความเป็นส่วนตัวในภาพกิจกรรมขององค์กร
            หากท่านออกจากขั้นตอนก่อนสแกนใบหน้าครบ 5 มุม
            ระบบจะยกเลิกการทำรายการและต้องเริ่มต้นขั้นตอนนี้ใหม่ทั้งหมด...
          </p>
        </div>
        <label className="flex items-center gap-2 mb-6 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-sm font-medium">
            ข้าพเจ้ายินยอมให้เก็บและประมวลผลข้อมูลชีวภาพ
          </span>
        </label>
        <button
          disabled={!checked}
          onClick={handleAcceptPdpa}
          className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-semibold disabled:bg-gray-300"
        >
          ยืนยันและไปขั้นตอนสแกนใบหน้า
        </button>
      </div>
    </div>
  );
}