"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { authClient } from "@/lib/authClient";
import Link from "next/link";

export default function EventSearchPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.eventId as string;

  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const { data: session, isPending } = authClient.useSession();

  const handleStartSearch = async () => {
    if (!session) {
      router.push("/login");
      return;
    }

    setIsSearching(true);
    setSearchResult(null);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/events/${eventId}/search`, {
        method: "POST",
      });

      const data = await res.json();

      if (res.ok) {
        setSearchResult(data.message);
      } else {
        setErrorMsg(data.error);
      }
    } catch (error) {
      setErrorMsg("ไม่สามารถติดต่อระบบเซิร์ฟเวอร์ได้");
    } finally {
      setIsSearching(false);
    }
  };

  if (isPending)
    return <div className="p-10 text-center">กำลังโหลดข้อมูล...</div>;

  // ถ้ายังไม่ล็อกอิน ให้แสดงปุ่มล็อกอิน
  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border text-center max-w-md w-full">
          <h2 className="text-xl font-bold mb-4">
            เข้าสู่ระบบเพื่อค้นหารูปภาพ
          </h2>
          <p className="text-gray-600 mb-6">
            คุณจำเป็นต้องเข้าสู่ระบบและลงทะเบียนใบหน้าก่อนเพื่อใช้ฟีเจอร์นี้
          </p>
          <Link
            href="/login"
            className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold inline-block"
          >
            ไปหน้าเข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-3xl mx-auto mb-6">
        <button
          onClick={() => router.push(`/events/${eventId}`)}
          className="text-gray-500 hover:text-gray-800 font-medium transition"
        >
          ← กลับหน้าแกลเลอรี
        </button>
      </div>

      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm p-8 text-center border">
        <h1 className="text-3xl font-bold mb-4 text-gray-800">
          ค้นหารูปภาพของคุณ
        </h1>
        <p className="text-gray-600 mb-8 leading-relaxed">
          ระบบ AI จะนำใบหน้าทั้ง 5 มุมที่คุณลงทะเบียนไว้
          ไปสแกนเปรียบเทียบความเหมือนกับรูปภาพทั้งหมดในกิจกรรมนี้ <br />
          หากค้นพบ ระบบจะส่งต่อให้แอดมินยืนยันความถูกต้องเบื้องต้น
          เพื่อป้องกันการระบุตัวตนผิดพลาด
        </p>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {errorMsg}
          </div>
        )}

        {!searchResult ? (
          <button
            onClick={handleStartSearch}
            disabled={isSearching}
            className={`px-8 py-3 text-lg font-bold text-white rounded-full shadow-sm transition-all flex items-center justify-center gap-3 mx-auto ${
              isSearching
                ? "bg-blue-400 cursor-not-allowed animate-pulse"
                : "bg-blue-600 hover:bg-blue-700 hover:scale-105"
            }`}
          >
            {isSearching ? (
              <>
                <svg
                  className="animate-spin h-5 w-5 text-white"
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
                AI กำลังสแกนหาใบหน้า...
              </>
            ) : (
              "🔍 เริ่มค้นหารูปของฉัน"
            )}
          </button>
        ) : (
          <div className="p-6 bg-green-50 border border-green-200 rounded-lg animate-in zoom-in duration-300">
            <span className="text-4xl mb-2 block">🎉</span>
            <h2 className="text-xl font-bold text-green-800 mb-2">
              สแกนเสร็จสมบูรณ์!
            </h2>
            <p className="text-green-700 font-medium">{searchResult}</p>
            <p className="text-sm text-green-600 mt-4">
              คุณสามารถรอให้แอดมินยืนยันและกลับมาเช็คที่หน้าแกลเลอรีในภายหลัง
            </p>
          </div>
        )}
      </div>

      {/* สรุปสถานะข้อมูลการอนุมัติ (Optional - สามารถผูกกับ API ดึงจำนวนสถานะในอนาคตได้) */}
      <div className="max-w-3xl mx-auto mt-8 bg-white p-6 rounded-xl border shadow-sm">
        <h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">
          กระบวนการยืนยันตัวตน (Double Verification)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800 font-semibold mb-1">
              1. รอ Admin ตรวจสอบ
            </p>
            <p className="text-xs text-yellow-600">
              AI เจอแล้ว รอแอดมินอนุมัติ
            </p>
          </div>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800 font-semibold mb-1">
              2. รอคุณกดยืนยัน
            </p>
            <p className="text-xs text-blue-600">แอดมินส่งมาให้คุณยืนยันซ้ำ</p>
          </div>
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800 font-semibold mb-1">
              3. ปลดล็อกรูปสำเร็จ
            </p>
            <p className="text-xs text-green-600">
              รูปภาพหน้าชัดจะแสดงในแกลเลอรี
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}