// ไฟล์: app/onboarding/pdpa/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";

export default function PDPAConsentPage() {
  const [accepted, setAccepted] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [isExistingUser, setIsExistingUser] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function verifyAccess() {
      // 1. เช็กก่อนว่ามีข้อมูลสมัครใหม่แบบ All-or-Nothing ใน sessionStorage หรือไม่
      const raw = sessionStorage.getItem("pendingRegistration");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.otpVerified) {
            setIsExistingUser(false);
            setIsChecking(false);
            return;
          }
        } catch {
          // ถ้า JSON พัง ให้ไปเช็ก Session ต่อ
        }
      }

      // 2. ถ้าไม่มีใน sessionStorage ให้เช็กว่าเป็นสมาชิกเดิมที่ล็อกอินอยู่หรือไม่ (กรณีเพิกถอนใบหน้าแล้วมาสแกนใหม่)
      const { data: sessionData } = await authClient.getSession();
      if (sessionData?.session && sessionData?.user) {
        setIsExistingUser(true);
        setIsChecking(false);
        return;
      }

      // 3. ถ้าไม่ใช่ทั้งสองอย่าง ให้ดีดกลับไปหน้า Register
      router.replace("/register");
    }

    verifyAccess();
  }, [router]);

  const handleNext = async () => {
    if (!accepted) return alert("กรุณากดยอมรับเงื่อนไขก่อนดำเนินการต่อ");

    if (isExistingUser) {
      // กรณีสมาชิกเดิม: บันทึกสถานะว่าผ่านหน้า PDPA แล้วใน sessionStorage ชั่วคราว แล้วไปหน้าสแกนใบหน้า
      sessionStorage.setItem("rescanPdpaAccepted", "true");
      router.push("/onboarding/face-scan");
      return;
    }

    // กรณีผู้สมัครใหม่ All-or-Nothing
    const raw = sessionStorage.getItem("pendingRegistration");
    if (!raw) {
      alert("ข้อมูลการสมัครหมดอายุ กรุณาเริ่มสมัครใหม่อีกครั้ง");
      router.replace("/register");
      return;
    }

    const parsed = JSON.parse(raw);
    parsed.pdpaAccepted = true;
    sessionStorage.setItem("pendingRegistration", JSON.stringify(parsed));

    router.push("/onboarding/face-scan");
  };

  const handleCancel = async () => {
    if (isExistingUser) {
      await authClient.signOut();
      router.replace("/login");
      return;
    }
    sessionStorage.removeItem("pendingRegistration");
    router.replace("/register");
  };

  if (isChecking) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans text-black">
      <div className="max-w-lg w-full bg-white p-8 rounded-2xl shadow-lg border border-gray-100">
        <div className="text-center mb-6">
          <span className="bg-blue-100 text-blue-700 text-xs font-bold px-3 py-1 rounded-full">
            {isExistingUser ? "ตั้งค่าข้อมูลชีวมิติใหม่" : "ขั้นตอนที่ 3 จาก 4"}
          </span>
          <h1 className="text-2xl font-bold text-gray-900 mt-3">
            ข้อตกลงการใช้ข้อมูลส่วนบุคคล (PDPA)
          </h1>
        </div>

        <div className="bg-gray-50 p-5 rounded-xl text-sm text-gray-600 h-64 overflow-y-auto mb-6 border border-gray-200 leading-relaxed space-y-3">
          <p className="font-bold text-gray-800">
            ประกาศความเป็นส่วนตัวสำหรับข้อมูลชีวมิติ (Biometric Data)
          </p>
          <p>
            แอปพลิเคชัน EventPass
            มีความจำเป็นต้องเก็บรวบรวมและประมวลผลข้อมูลใบหน้าของท่านในรูปแบบรหัสเวกเตอร์คณิตศาสตร์
            512 มิติ (512-Dimensional Face Embedding)
            ตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (มาตรา 26)
            โดยมีวัตถุประสงค์ดังนี้:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              เพื่อใช้ในการค้นหาและจับคู่ภาพถ่ายของท่านภายในงานกิจกรรมขององค์กร
            </li>
            <li>
              เพื่อใช้ในการปลดล็อกภาพเบลอเฉพาะใบหน้าของท่านเมื่อท่านกดยืนยันสิทธิ์
            </li>
            <li>
              ระบบจะปกปิดใบหน้าของท่านเป็นภาพเบลอโดยอัตโนมัติ (Privacy by
              Default) จนกว่าท่านจะกดให้ความยินยอมในแต่ละภาพ
            </li>
            <li>
              ท่านมีสิทธิถอนความยินยอมเพื่อให้ระบบกลับไปเบลอใบหน้าของท่านเมื่อใดก็ได้
              (มาตรา 19)
            </li>
            {/* เพิ่มเติมเพื่อให้สอดคล้องกับระบบลบข้อมูลจริงในโปรเจกต์ */}
            <li>
              ท่านมีสิทธิขอให้ผู้ดูแลระบบลบข้อมูลบัญชีและเวกเตอร์ใบหน้าของท่านออกจากระบบได้ตลอดเวลา
              (มาตรา 33)
            </li>
          </ul>
        </div>

        <label className="flex items-start gap-3 mb-6 cursor-pointer select-none p-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition">
          <input
            type="checkbox"
            className="w-5 h-5 mt-0.5 accent-blue-600 rounded"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
          />
          <span className="text-sm font-medium text-gray-800">
            ข้าพเจ้ารับทราบวัตถุประสงค์
            และให้ความยินยอมโดยชัดแจ้งในการประมวลผลข้อมูลชีวมิติเพื่อใช้งานระบบ
            EventPass
          </span>
        </label>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="w-1/3 py-3 rounded-xl font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition"
          >
            {isExistingUser ? "ออกจากระบบ" : "ยกเลิก"}
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={!accepted}
            className="w-2/3 bg-blue-600 text-white py-3 rounded-xl font-bold disabled:bg-gray-300 hover:bg-blue-700 transition shadow-md"
          >
            ยอมรับและไปหน้าสแกนใบหน้า
          </button>
        </div>
      </div>
    </div>
  );
}