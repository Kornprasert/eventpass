"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

export default function WaitingApprovalPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border text-center">
        <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl block animate-pulse">⏳</span>
        </div>

        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          กำลังรอการยืนยันบัญชี
        </h1>
        <p className="text-gray-600 mb-6 leading-relaxed text-sm">
          ระบบได้รับข้อมูลใบหน้าของคุณเรียบร้อยแล้ว
          <br />
          ขณะนี้กำลังอยู่ในขั้นตอนการตรวจสอบกับรายชื่อ (Excel)
          <br />
          โดยผู้ดูแลระบบ (Admin)
        </p>

        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800 text-sm mb-8 text-left">
          <strong>หมายเหตุ:</strong> การตรวจสอบอาจใช้เวลาสักครู่
          เมื่อแอดมินอนุมัติแล้ว คุณจะสามารถเข้าใช้งานระบบค้นหารูปภาพได้ทันที
        </div>

        <Link
          href="/dashboard"
          className="block w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition"
        >
          กลับไปที่หน้าหลัก (Dashboard)
        </Link>
      </div>
    </div>
  );
}
