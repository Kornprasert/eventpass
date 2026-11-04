import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import ImageUploadDropzone from "@/components/ImageUploadDropzone";
import PhotoGallery from "@/components/PhotoGallery";
import ExcelMemberImportModal from "@/components/ExcelMemberImportModal";
import { Layers, Users, Send } from "lucide-react";

interface EditEventPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditEventPage({ params }: EditEventPageProps) {
  // 1. รับค่า id จาก URL (Next.js 15 ต้อง await params เสมอ)
  const { id } = await params;

  // 2. ตรวจสอบการล็อกอิน
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  // 3. ตรวจสอบสิทธิ์ (ต้องเป็นผู้สร้างงานนี้ หรือเป็น Admin ระบบ ถึงจะเข้าจัดการได้)
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  const userRole = (dbUser?.role || "").toLowerCase();

  // ดึงข้อมูล Event พร้อมรูปภาพทั้งหมด และนับจำนวนสมาชิกที่ถูก Import แล้ว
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
    redirect("/dashboard"); // ถ้าไม่ใช่เจ้าของงาน ให้เตะกลับหน้า Dashboard
  }

  // 4. คำนวณสถิติรูปภาพตามโครงสร้าง Photo Stack ปัจจุบัน
  const totalPhotos = event.photos.length;
  // รูปที่อยู่ใน Stack รอ Admin Publish
  const stackedPhotosCount = event.photos.filter((p) => !p.isPublished).length;
  // รูปที่ Publish และ AI ประมวลผลเสร็จแล้ว
  const publishedPhotosCount = event.photos.filter(
    (p) => p.isPublished && p.status === "COMPLETED",
  ).length;
  // รูปที่ตรวจพบว่าเป็นรูปซ้ำ
  const duplicatePhotosCount = event.photos.filter((p) => p.isDuplicate).length;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen text-black font-sans space-y-8">
      {/* ส่วนหัว: ปุ่มกลับ และ ชื่ออีเวนต์ */}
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

          {/* ปุ่มลัดจัดการระบบ Admin พิเศษประจำกิจกรรม */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/admin/events/${event.id}/upload`}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
            >
              <Layers className="w-4 h-4" />
              <span>จัดการ Stack & ตรวจสอบรูปซ้ำ ({stackedPhotosCount})</span>
            </Link>

            {/* ปุ่มเปิด Modal Import สมาชิกด้วยตาราง Excel */}
            <ExcelMemberImportModal eventId={event.id} />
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
            รูปใน Stack (รอ Publish)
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

      {/* แจ้งเตือนหากมีรูปซ้ำค้างในระบบ */}
      {duplicatePhotosCount > 0 && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-red-800 text-sm font-medium">
            <span className="text-xl">⚠️</span>
            <span>
              ตรวจพบรูปภาพที่มีความซ้ำกันในระบบจำนวน {duplicatePhotosCount} รูป
              กรุณาไปที่หน้าจัดการ Stack เพื่อตรวจสอบและลบออกก่อนกด Publish
            </span>
          </div>
          <Link
            href={`/dashboard/admin/events/${event.id}/upload`}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition shrink-0"
          >
            จัดการรูปซ้ำทันที
          </Link>
        </div>
      )}

      {/* พื้นที่จัดการรูปภาพ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* คอลัมน์ซ้าย: โซนอัปโหลด */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm sticky top-24 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              อัปโหลดรูปภาพเข้า Stack
            </h2>

            <ImageUploadDropzone eventId={event.id} />

            <p className="text-xs text-gray-500 leading-relaxed">
              รูปภาพที่อัปโหลดจะถูกส่งไปประมวลผลผ่าน AI, คำนวณค่า Hash
              เพื่อเช็ครูปซ้ำ และพักไว้ใน Stack ของ Admin ก่อนที่จะกดปุ่ม
              Publish เพื่อให้สมาชิกมองเห็น
            </p>
          </div>
        </div>

        {/* คอลัมน์ขวา: โซนแสดงรูปภาพที่มีอยู่ */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm min-h-[500px]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                คลังรูปภาพทั้งหมดในกิจกรรมนี้ (มุมมอง Admin)
              </h2>
              <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full font-medium">
                เห็นทุกสถานะ (รวม Stacked & Published)
              </span>
            </div>

            {event.photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <span className="text-5xl mb-4 grayscale opacity-50">🖼️</span>
                <h3 className="text-lg font-medium text-gray-900">
                  ยังไม่มีรูปภาพ
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  เริ่มอัปโหลดรูปภาพแรกของคุณที่เมนูด้านซ้าย
                </p>
              </div>
            ) : (
              <div className="pt-4">
                {/* เรียกใช้ PhotoGallery โดยส่ง eventId และ currentUserId เพื่อให้ Admin จัดการปลด/ล็อกเบลอได้เต็มรูปแบบ */}
                <PhotoGallery
                  eventId={event.id}
                  currentUserId={session.user.id}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}