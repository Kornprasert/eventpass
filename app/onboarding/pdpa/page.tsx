"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PDPAPage() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);

  const handleNext = () => {
    // เก็บข้อมูลลง State Management (เช่น Zustand, Context) หรือข้ามไปหน้าถัดไปเลย
    router.push("/onboarding/face-scan");
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded-lg bg-white">
      <h1 className="text-2xl font-bold mb-4">ข้อตกลงและเงื่อนไข (PDPA)</h1>
      <div className="h-40 overflow-y-auto border p-3 text-sm bg-gray-50 mb-4">
        การเก็บรวบรวมข้อมูลใบหน้าเพื่อสกัด Vector...
      </div>
      <label className="flex items-center gap-2 mb-4 cursor-pointer">
        <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
        <span>ฉันยอมรับเงื่อนไข</span>
      </label>
      <button onClick={handleNext} disabled={!agreed} className="w-full bg-blue-600 text-white p-2 disabled:bg-gray-300">
        ต่อไป
      </button>
    </div>
  );
}