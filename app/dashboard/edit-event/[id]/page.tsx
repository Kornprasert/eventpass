// ไฟล์: app/dashboard/edit-event/[id]/page.tsx
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import PhotoGallery from "@/components/PhotoGallery";
import ExcelMemberImportModal from "@/components/ExcelMemberImportModal";
import DeleteEventButton from "@/components/DeleteEventButton";
import { Layers, Users } from "lucide-react";

interface EditEventPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEventPage({ params }: EditEventPageProps) {
  const { id } = await params;

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  const userRole = (dbUser?.role || "").toLowerCase();

  const event = await prisma.event.findUnique({
    where: { id: id },
    include: {
      photos: {
        orderBy: { createdAt: "desc" },
      },
      members: {
        select: { id: true },
      },
    },
  });

  if (!event) {
    notFound();
  }

  if (event.adminId !== session.user.id && userRole !== "admin") {
    redirect("/dashboard");
  }

  const totalPhotos = event.photos.length;
  const stackedPhotosCount = event.photos.filter((p) => !p.isPublished).length;
  const publishedPhotosCount = event.photos.filter(
    (p) => p.isPublished && p.status === "COMPLETED",
  ).length;
  const duplicatePhotosCount = event.photos.filter((p) => p.isDuplicate).length;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen text-black font-sans space-y-8">
      <div>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-blue-600 hover:text-blue-800 mb-4 inline-block transition"
        >
          &larr; กลับหน้า Dashboard
        </Link>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{event.name}</h1>
            <p className="text-gray-500 mt-1">
              {event.description || "ไม่มีคำอธิบายกิจกรรม"} | จัดขึ้นเมื่อ:{" "}
              {new Date(event.date).toLocaleDateString("th-TH")}
            </p>
          </div>

          {/* ปุ่มจัดการกิจกรรม: อัปโหลด, Import สมาชิก, และปุ่มลบกิจกรรมพร้อม Popup */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/dashboard/admin/events/${event.id}/upload`}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
            >
              <Layers className="w-4 h-4" />
              <span>อัปโหลด / จัดการคิวรูป</span>
            </Link>

            <ExcelMemberImportModal eventId={event.id} />

            {/* ปุ่มลบกิจกรรมพร้อม Popup ยืนยัน */}
            <DeleteEventButton eventId={event.id} eventTitle={event.name} />
          </div>
        </div>
      </div>

      {/* ส่วนสถิติ (Stats) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">
            รูปภาพทั้งหมดในระบบ
          </h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{totalPhotos}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">
            รูปในคิว / รอปล่อย Publish
          </h3>
          <p className="text-3xl font-bold text-amber-600 mt-2">
            {stackedPhotosCount}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">
            เผยแพร่แล้ว (Published)
          </h3>
          <p className="text-3xl font-bold text-green-600 mt-2">
            {publishedPhotosCount}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">
            สมาชิกที่ Import แล้ว
          </h3>
          <p className="text-3xl font-bold text-blue-600 mt-2 flex items-center gap-2">
            <Users className="w-6 h-6 inline" />
            <span>{event.members.length} คน</span>
          </p>
        </div>
      </div>

      {duplicatePhotosCount > 0 && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-800 text-sm font-medium">
            <span className="text-xl">⚠️</span>
            <span>
              ตรวจพบรูปภาพที่มีความซ้ำกันในระบบจำนวน {duplicatePhotosCount} รูป
              กรุณาตรวจสอบก่อนกด Publish
            </span>
          </div>
          <Link
            href={`/dashboard/admin/events/${event.id}/upload?tab=DUPLICATES`}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition shrink-0"
          >
            จัดการรูปซ้ำทันที
          </Link>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm min-h-[500px]">
        <PhotoGallery eventId={event.id} currentUserId={session.user.id} />
      </div>
    </div>
  );
}
