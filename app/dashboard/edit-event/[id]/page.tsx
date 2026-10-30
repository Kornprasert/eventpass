import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
// หมายเหตุ: คอมโพเนนต์ 2 ตัวนี้เราจะสร้างในขั้นตอนถัดไป ตอนนี้คอมเมนต์ไว้ก่อนเพื่อดูโครงสร้างหน้าเว็บ
// import ImageUploadDropzone from "@/components/ImageUploadDropzone";
// import PhotoGallery from "@/components/PhotoGallery";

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

  // 3. ดึงข้อมูล Event พร้อมรูปภาพทั้งหมดที่เชื่อมโยงอยู่
  const event = await prisma.event.findUnique({
    where: { id: id },
    include: {
      photos: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  // ถ้าไม่เจองานนี้ในระบบ ให้โยนไปหน้า 404
  if (!event) {
    notFound();
  }

  // 4. ตรวจสอบสิทธิ์ (ต้องเป็นผู้สร้างงานนี้ หรือเป็น Admin ระบบ ถึงจะเข้าจัดการได้)
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (event.adminId !== session.user.id && dbUser?.role !== "admin") {
    redirect("/dashboard"); // ถ้าไม่ใช่เจ้าของงาน ให้เตะกลับหน้า Dashboard
  }

  // 5. คำนวณสถิติรูปภาพเบื้องต้น
  const totalPhotos = event.photos.length;
  const completedPhotos = event.photos.filter((p) => p.status === "COMPLETED").length;
  const processingPhotos = event.photos.filter((p) => p.status === "PROCESSING").length;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen text-black font-sans">
      {/* ส่วนหัว: ปุ่มกลับ และ ชื่ออีเวนต์ */}
      <div className="mb-8">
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
              {event.description || "ไม่มีคำอธิบายกิจกรรม"} • จัดขึ้นเมื่อ:{" "}
              {new Date(event.date).toLocaleDateString("th-TH")}
            </p>
          </div>
          
          {/* ปุ่มไปหน้า Public Gallery */}
          <Link
            href={`/event/${event.id}`}
            target="_blank"
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-200 transition border border-gray-300 text-center"
          >
            ดูหน้าแกลเลอรี่ผู้เข้าร่วม ↗
          </Link>
        </div>
      </div>

      {/* ส่วนสถิติ (Stats) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">รูปภาพทั้งหมด</h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">{totalPhotos}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">กำลังประมวลผล AI (เบลอหน้า)</h3>
          <p className="text-3xl font-bold text-yellow-600 mt-2">{processingPhotos}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-gray-500">พร้อมแสดงผล</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">{completedPhotos}</p>
        </div>
      </div>

      {/* พื้นที่จัดการรูปภาพ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* คอลัมน์ซ้าย: โซนอัปโหลด */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm sticky top-24">
            <h2 className="text-lg font-bold text-gray-900 mb-4">อัปโหลดรูปภาพใหม่</h2>
            
            {/* พื้นที่สำหรับใส่ ImageUploadDropzone */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-10 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100 transition cursor-pointer">
              <span className="text-4xl mb-3">📁</span>
              <p className="text-sm font-medium text-gray-700">ลากไฟล์รูปภาพมาวางที่นี่</p>
              <p className="text-xs text-gray-500 mt-1">รองรับ JPG, PNG (ไม่เกิน 10MB)</p>
              
              {/* <ImageUploadDropzone eventId={event.id} /> */}
            </div>
            
            <p className="text-xs text-gray-500 mt-4 leading-relaxed">
              เมื่ออัปโหลดสำเร็จ รูปภาพจะถูกส่งไปยังระบบ AI อัตโนมัติเพื่อตรวจสอบและทำการเบลอใบหน้าตามพ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)
            </p>
          </div>
        </div>

        {/* คอลัมน์ขวา: โซนแสดงรูปภาพที่มีอยู่ */}
        <div className="lg:col-span-2">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm min-h-[500px]">
            <h2 className="text-lg font-bold text-gray-900 mb-4">คลังรูปภาพในกิจกรรมนี้</h2>
            
            {event.photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <span className="text-5xl mb-4 grayscale opacity-50">🖼️</span>
                <h3 className="text-lg font-medium text-gray-900">ยังไม่มีรูปภาพ</h3>
                <p className="text-sm text-gray-500 mt-1">เริ่มอัปโหลดรูปภาพแรกของคุณที่เมนูด้านซ้าย</p>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-500">
                {/* <PhotoGallery photos={event.photos} isAdminView={true} /> */}
                [ พื้นที่แสดง PhotoGallery Component ] <br/>
                มีรูปภาพรอแสดงผลจำนวน {event.photos.length} รูป
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}