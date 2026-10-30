import Link from "next/link";
import React from "react";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  // 1. ดึงข้อมูลที่จำเป็นต้องใช้เช็กสถานะเพิ่มมาด้วย
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { 
      role: true, 
      studentId: true, 
      approvalStatus: true 
    },
  });

  const isAdmin = dbUser?.role === "admin";

  // 2. --- ระบบป้องกัน (Routing Protection) ---
  // ยกเว้นให้ Admin ผ่านได้เสมอ (เผื่อบัญชีแอดมินไม่มีรหัสนิสิต)
  /*
  if (!isAdmin) {
    // ดักที่ 1: ถ้ายังไม่มีรหัสนิสิต แปลว่าเพิ่งยืนยัน OTP ผ่านแต่ยังกรอกข้อมูล/ถ่ายรูปไม่เสร็จ
    if (!dbUser?.studentId) {
      redirect("/register");
    }
    // ดักที่ 2: ถ้าสมัครเสร็จแล้ว แต่แอดมินยังไม่กด Approve
    if (dbUser?.approvalStatus === "PENDING") {
      redirect("/waiting-approval");
    }
  }
    */
  // ----------------------------------------

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-black">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-2xl font-bold text-blue-600">
            EventPass
          </Link>
          
          <div className="hidden md:flex items-center gap-4 text-sm font-medium text-gray-600">
            <Link href="/dashboard" className="hover:text-blue-600 transition">หน้าหลัก</Link>
            
            {isAdmin && (
              <div className="flex items-center gap-4 border-l border-gray-300 pl-4 ml-2">
                <Link href="/dashboard/admin/users" className="text-red-600 hover:text-red-800 transition font-bold">
                  จัดการผู้ใช้ (Admin)
                </Link>
                <Link 
                  href="/dashboard/create-event" 
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition shadow-sm"
                >
                  ➕ สร้างกิจกรรม
                </Link>
              </div>
            )}

            <Link href="/dashboard/profile" className="hover:text-blue-600 transition ml-2">โปรไฟล์</Link>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full">
        {children}
      </main>
    </div>
  );
}