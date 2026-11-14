// ไฟล์: app/events/[eventId]/page.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import PhotoGallery from "@/components/PhotoGallery";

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
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen text-black font-sans space-y-6">
      {/* ส่วนหัว: ปุ่มกลับหน้า Dashboard และข้อมูลกิจกรรมครบถ้วนเหมือนหน้า Admin */}
      <div>
        {userId ? (
          <Link
            href="/dashboard"
            className="text-sm font-medium text-blue-600 hover:text-blue-800 mb-4 inline-block transition"
          >
            &larr; กลับหน้า Dashboard
          </Link>
        ) : (
          <Link
            href="/login"
            className="text-sm font-medium text-blue-600 hover:text-blue-800 mb-4 inline-block transition"
          >
            &larr; เข้าสู่ระบบเพื่อปลดล็อกใบหน้าของคุณ
          </Link>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{event.name}</h1>
            <p className="text-gray-500 mt-1">
              {event.description || "ไม่มีคำอธิบายกิจกรรม"} | จัดขึ้นเมื่อ:{" "}
              {new Date(event.date).toLocaleDateString("th-TH")}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start">
            {isAdmin ? (
              <Link
                href={`/dashboard/edit-event/${event.id}`}
                className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs"
              >
                สลับไปหน้าจัดการระบบ (Admin)
              </Link>
            ) : !userId ? (
              <span className="bg-gray-200 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-xl">
                โหมดผู้เยี่ยมชม (Guest - ภาพเบลอ)
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* แกลเลอรีรูปภาพ */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm min-h-[500px]">
        <PhotoGallery eventId={eventId} currentUserId={userId} />
      </div>
    </div>
  );
}