"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PdpaPage() {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // ล้างสถานะการผ่าน PDPA ชั่วคราวเมื่อเข้ามาหน้านี้
    sessionStorage.removeItem("pdpa_step_passed");
  }, []);

  const handleAcceptPdpa = async () => {
    if (!checked) return;
    setIsLoading(true);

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
        setIsLoading(false);
      }
    } catch (error) {
      console.error("PDPA Error:", error);
      alert("ไม่สามารถติดต่อเซิร์ฟเวอร์ได้");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="bg-white p-8 rounded-2xl shadow-xl max-w-2xl w-full border border-gray-100">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-2">
            ข้อตกลงและเงื่อนไข
          </h1>
          <p className="text-sm text-gray-500">
            การเก็บรวบรวมข้อมูลส่วนบุคคล (PDPA Consent)
          </p>
        </div>

        {/* กล่องข้อความ PDPA (Scrollable) */}
        <div className="h-72 overflow-y-auto border border-gray-200 p-5 rounded-xl text-sm text-gray-700 mb-6 bg-gray-50/50 leading-relaxed shadow-inner">
          <p className="mb-4">
            ระบบ <strong>EventPass</strong>{" "}
            ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของคุณ
            เพื่อให้ระบบสามารถค้นหาและแสดงรูปภาพของคุณในกิจกรรมต่างๆ
            ได้อย่างแม่นยำและปลอดภัย
            เราจำเป็นต้องขอความยินยอมจากคุณในการเก็บรวบรวมและประมวลผลข้อมูล
            ดังรายละเอียดต่อไปนี้:
          </p>

          <h2 className="font-bold text-gray-900 mt-4 mb-1">
            1. ข้อมูลส่วนบุคคลที่เราจัดเก็บ
          </h2>
          <ul className="list-disc pl-5 mb-4 space-y-1">
            <li>
              <strong>ข้อมูลทั่วไป:</strong> ชื่อ-นามสกุล, รหัสประจำตัวนิสิต,
              และอีเมล
            </li>
            <li>
              <strong>ข้อมูลชีวมิติ (Biometric Data):</strong>{" "}
              ภาพถ่ายใบหน้าของคุณจำนวน 5 มุม (หน้าตรง, หันซ้าย, หันขวา, เงยหน้า,
              ก้มหน้า) ซึ่งจะถูกนำไปสกัดเป็น "ข้อมูลเวกเตอร์ใบหน้า (Face
              Embeddings)"
            </li>
          </ul>

          <h2 className="font-bold text-gray-900 mt-4 mb-1">
            2. วัตถุประสงค์ในการใช้งาน (Purpose)
          </h2>
          <ul className="list-disc pl-5 mb-4 space-y-1">
            <li>
              เพื่อใช้เทคโนโลยี AI (Face Recognition)
              ในการค้นหาและเปรียบเทียบใบหน้าของคุณกับรูปภาพทั้งหมดในแกลเลอรีกิจกรรม
            </li>
            <li>
              เพื่อใช้สำหรับ <strong>ปลดเบลอรูปภาพ (Face Unlock)</strong>{" "}
              เฉพาะรูปที่มีใบหน้าของคุณปรากฏอยู่
              ทำให้คุณสามารถเข้าถึงรูปภาพของตนเองได้
              ในขณะที่ยังคงรักษาสิทธิความเป็นส่วนตัว (Privacy) ของผู้อื่น
            </li>
          </ul>

          <h2 className="font-bold text-gray-900 mt-4 mb-1">
            3. การตรวจสอบและการรักษาความปลอดภัย (Security)
          </h2>
          <ul className="list-disc pl-5 mb-4 space-y-1">
            <li>
              ภาพถ่ายใบหน้า 5 มุมของคุณจะถูกส่งให้{" "}
              <strong>ผู้ดูแลระบบ (Admin)</strong>{" "}
              ตรวจสอบความถูกต้องเพื่ออนุมัติบัญชี หากภาพไม่ผ่านเกณฑ์
              ข้อมูลรูปภาพทั้งหมดจะถูกลบทิ้งจากระบบทันที
            </li>
            <li>
              ข้อมูลเวกเตอร์ใบหน้าของคุณจะถูกจัดเก็บอย่างปลอดภัย
              โดยจะไม่มีการนำไปใช้เพื่อวัตถุประสงค์อื่นนอกเหนือจากการค้นหารูปภาพในกิจกรรมที่คุณได้รับสิทธิ์
            </li>
          </ul>

          <h2 className="font-bold text-gray-900 mt-4 mb-1">
            4. สิทธิของคุณในฐานะเจ้าของข้อมูล (Your Rights)
          </h2>
          <ul className="list-disc pl-5 mb-2 space-y-1">
            <li>
              คุณมีสิทธิ์ในการเข้าถึง แก้ไข หรือร้องขอให้ระบบ{" "}
              <strong>"ถอนความยินยอม (Revoke Consent)"</strong> ได้ตลอดเวลา
            </li>
            <li className="text-red-600 font-medium">
              สำคัญ: หากคุณเลือกถอนความยินยอม ระบบจะทำการลบข้อมูลเวกเตอร์ใบหน้า
              5 มุม และภาพถ่ายอ้างอิงของคุณทิ้งทั้งหมดอย่างถาวร
              และคุณจะไม่สามารถใช้ระบบสแกนใบหน้าเพื่อปลดล็อกรูปภาพได้อีก
            </li>
          </ul>
        </div>

        {/* ส่วน Checkbox กดยอมรับ */}
        <label className="flex items-start gap-3 mb-6 cursor-pointer group">
          <div className="flex items-center h-5">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-colors"
            />
          </div>
          <span className="text-sm font-medium text-gray-800 group-hover:text-blue-700 transition-colors">
            ข้าพเจ้าได้อ่านและทำความเข้าใจข้อตกลงข้างต้น และยินยอมให้ EventPass
            เก็บและประมวลผลข้อมูลใบหน้าของข้าพเจ้าตามวัตถุประสงค์ที่ระบุไว้
          </span>
        </label>

        {/* ปุ่ม Submit */}
        <button
          disabled={!checked || isLoading}
          onClick={handleAcceptPdpa}
          className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all shadow-md disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <svg
                className="animate-spin h-5 w-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              กำลังบันทึกข้อมูล...
            </>
          ) : (
            "ยินยอมและไปขั้นตอนสแกนใบหน้า"
          )}
        </button>
      </div>
    </div>
  );
}