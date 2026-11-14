// ไฟล์: app/events/[eventId]/page.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import PhotoGallery from "@/components/PhotoGallery";
import { Calendar } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  const session = await auth.api.getSession({ headers: await headers() });

  const userId = session?.user?.id || null;
  const userRole = (session?.user?.role || "guest").toLowerCase();

  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: {
      id: true,
      name: true,
      description: true,
      date: true,
      adminId: true,
    },
  });

  if (!event) {
    return (
      <div className="p-8 text-center text-red-500 font-bold">
        ไม่พบข้อมูลกิจกรรมนี้
      </div>
    );
  }

  const isAdmin = Boolean(
    userId && (userRole === "admin" || event.adminId === userId),
  );

  return (
    <div className="min-h-screen bg-gray-50/60 py-8 px-4 md:px-8 font-sans text-gray-900">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ปุ่มย้อนกลับ */}
        <div>
          {userId ? (
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 transition"
            >
              &larr; กลับหน้า Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 transition"
            >
              &larr; เข้าสู่ระบบเพื่อปลดล็อกใบหน้าของคุณ
            </Link>
          )}
        </div>

        {/* การ์ดส่วนหัวของกิจกรรม แสดงชื่อ คำอธิบาย และวันที่จัดงานชัดเจน */}
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-xs border border-gray-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">
              {event.name}
            </h1>
            <p className="text-sm md:text-base text-gray-600">
              {event.description || "ไม่มีคำอธิบายกิจกรรม"}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 pt-1">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>
                วันที่จัดกิจกรรม:{" "}
                {new Date(event.date).toLocaleDateString("th-TH", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center shrink-0">
            {isAdmin ? (
              <Link
                href={`/dashboard/edit-event/${event.id}`}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs"
              >
                สลับไปหน้าจัดการระบบ (Admin)
              </Link>
            ) : !userId ? (
              <span className="bg-gray-100 border border-gray-200 text-gray-700 text-xs font-bold px-3.5 py-2 rounded-xl">
                โหมดผู้เยี่ยมชม (Guest - ภาพเบลอ)
              </span>
            ) : null}
          </div>
        </div>

        {/* แกลเลอรีรูปภาพ (แสดงขนาดใหญ่ 3 คอลัมน์เต็มความกว้าง ไม่ถูกบีบ) */}
        <PhotoGallery eventId={eventId} currentUserId={userId} />
      </div>
    </div>
  );
}