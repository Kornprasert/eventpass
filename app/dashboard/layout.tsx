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

  // ไฟล์: app/dashboard/layout.tsx (แก้เฉพาะส่วนดึง dbUser และ if (!isAdmin))
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      studentId: true,
      pdpaConsent: true,
      onboardingComplete: true,
      approvalStatus: true,
    },
  });

  const isAdmin = (dbUser?.role || "").toLowerCase() === "admin";

  if (!isAdmin) {
    // 1. ถ้าไม่มีรหัสนิสิตเลย แปลว่ายังไม่ใช่สมาชิกที่สมบูรณ์ ให้ไปหน้าสมัครสมาชิก
    if (!dbUser?.studentId) {
      redirect("/register");
    }
    // 2. ถ้าเป็นสมาชิกแล้ว แต่เพิ่งกดเพิกถอนใบหน้า/ความยินยอม ให้ไปเริ่มกดยอมรับ PDPA -> สแกนหน้าใหม่
    if (!dbUser?.pdpaConsent || !dbUser?.onboardingComplete) {
      redirect("/onboarding/pdpa");
    }
    // 3. ถ้ารอแอดมินอนุมัติ
    if (dbUser?.approvalStatus === "PENDING") {
      redirect("/onboarding/waiting");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-black">
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-2xl font-bold text-blue-600">
            EventPass
          </Link>

          <div className="hidden md:flex items-center gap-4 text-sm font-medium text-gray-600">
            <Link href="/dashboard" className="hover:text-blue-600 transition">
              หน้าหลัก
            </Link>

            {isAdmin && (
              <div className="flex items-center gap-4 border-l border-gray-300 pl-4 ml-2">
                <Link
                  href="/dashboard/admin/users"
                  className="text-red-600 hover:text-red-800 transition font-bold"
                >
                  Admin Panel
                </Link>
              </div>
            )}

            <Link
              href="/dashboard/profile"
              className="hover:text-blue-600 transition ml-2"
            >
              โปรไฟล์
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1 w-full">{children}</main>
    </div>
  );
}