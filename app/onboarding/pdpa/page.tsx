"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PdpaPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    // ล้างสถานะการผ่าน PDPA ชั่วคราวเมื่อเข้ามาหน้านี้
    sessionStorage.removeItem("pdpa_step_passed");
  }, []);

  const handleAcceptPdpa = async () => {
    if (!checked) return;

    try {
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consent: true }),
      });

      if (res.ok) {
        sessionStorage.setItem("pdpa_step_passed", "true");
        router.replace("/onboarding/face-scan");
      } else {
        const errorData = await res.json();
        alert(errorData.message || "เกิดข้อผิดพลาดในการบันทึก PDPA");
      }
    } catch (error) {
      console.error("PDPA Error:", error);
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-lg max-w-lg w-full">
        <h1 className="text-xl font-bold mb-4">
          ข้อตกลงคุ้มครองข้อมูลส่วนบุคคล (PDPA)
        </h1>
        <div className="h-64 overflow-y-auto border p-4 rounded-lg text-sm text-gray-700 mb-4 bg-gray-50 leading-relaxed">
          <p>
            ระบบจะทำการเก็บข้อมูลใบหน้า 5 มุมของท่าน
            เพื่อแปลงเป็นเวกเตอร์สำหรับค้นหาและปกป้องความเป็นส่วนตัวในภาพกิจกรรมทั้งหมดของระบบ
            การยอมรับนี้จะมีผลคุ้มครองและใช้งานได้กับทุกแกลเลอรีโดยท่านไม่ต้องทำขั้นตอนนี้ซ้ำอีก
          </p>
        </div>
        <label className="flex items-center gap-2 mb-6 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-medium text-gray-800">
            ข้าพเจ้ายินยอมให้เก็บและประมวลผลข้อมูลชีวภาพตามเงื่อนไขดังกล่าว
          </span>
        </label>
        <button
          disabled={!checked}
          onClick={handleAcceptPdpa}
          className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-semibold disabled:bg-gray-300 transition hover:bg-blue-700 shadow-sm"
        >
          ยืนยันและไปขั้นตอนสแกนใบหน้า
        </button>
      </div>
    </div>
  );
}