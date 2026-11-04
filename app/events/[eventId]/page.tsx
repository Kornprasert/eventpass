import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import PhotoGallery from "@/components/PhotoGallery";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  // ดึง Session ของผู้ใช้ปัจจุบัน
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;
  const userRole = (session.user.role || "").toLowerCase();

  // ดึงข้อมูล Event เพื่อเช็กว่าใครเป็นผู้สร้าง (Admin)
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, name: true, adminId: true },
  });

  if (!event) {
    return (
      <div className="p-8 text-center text-red-500 font-bold">
        ไม่พบข้อมูลกิจกรรมนี้
      </div>
    );
  }

  // ตรวจสอบว่าผู้ใช้คนนี้เป็น Admin (หรือเป็นเจ้าของ Event นี้) หรือไม่
  const isAdmin = userRole === "admin" || event.adminId === userId;

  // ถ้าไม่ใช่ Admin ต้องตรวจสอบสิทธิ์ EventMember
  if (!isAdmin) {
    const membership = await prisma.eventMember.findUnique({
      where: {
        eventId_userId: {
          eventId,
          userId,
        },
      },
    });

    return (
      <div className="min-h-screen bg-gray-100 py-8 px-4">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{event.name}</h1>
              <p className="text-sm text-gray-500 mt-1">
                ระบบแกลเลอรีภาพถ่ายกิจกรรมอัจฉริยะ ป้องกันความเป็นส่วนตัวตามหลัก
                PDPA
              </p>
            </div>
            {isAdmin && (
              <span className="bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl self-start">
                Admin Access (สิทธิ์ผู้ดูแลระบบเต็มรูปแบบ)
              </span>
            )}
          </div>

          {/* เรียกใช้ Component แสดงรูปภาพและแผงควบคุม */}
          <PhotoGallery eventId={eventId} currentUserId={userId} />
        </div>
      </div>
    );
  }
}