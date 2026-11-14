// ไฟล์: app/events/[eventId]/page.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import PhotoGallery from "@/components/PhotoGallery";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  // ดึง Session (ถ้าไม่ได้ Login จะได้ค่าเป็น null ซึ่งเข้าชมในฐานะ Guest ได้)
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
    <div className="min-h-screen bg-gray-100 py-8 px-4 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {event.description ||
                "ระบบแกลเลอรีภาพถ่ายกิจกรรมอัจฉริยะ ป้องกันความเป็นส่วนตัวตามหลัก PDPA"}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            {isAdmin ? (
              <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl">
                Admin Access (ผู้ดูแลระบบ)
              </span>
            ) : !userId ? (
              <div className="flex items-center gap-2">
                <span className="bg-gray-200 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-xl">
                  โหมดผู้เยี่ยมชม (Guest - ภาพเบลอ)
                </span>
                <Link
                  href="/login"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl transition"
                >
                  เข้าสู่ระบบเพื่อปลดล็อกใบหน้า
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* ส่ง currentUserId (ถ้าไม่ล็อกอินเป็น null) ไปให้ PhotoGallery จัดการ */}
        <PhotoGallery eventId={eventId} currentUserId={userId} />
      </div>
    </div>
  );
}
