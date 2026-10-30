import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function AdminApprovePage() {
  // 1. ตรวจสอบ Session
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  // 2. ตรวจสอบสิทธิ์ว่าต้องเป็น Admin เท่านั้น
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (dbUser?.role !== "admin") {
    redirect("/dashboard");
  }

  // 3. ดึงข้อมูลรูปภาพทั้งหมดจากทุกอีเวนต์ (เรียงจากใหม่ไปเก่า)
  const photos = await prisma.photo.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      event: {
        select: { name: true }, // ดึงชื่ออีเวนต์มาแสดงด้วย
      },
    },
  });

  // ฟังก์ชันช่วยเลือกสีของสถานะ (Status Badge)
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold border border-green-200">เสร็จสิ้น</span>;
      case "PROCESSING":
        return <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold border border-blue-200">กำลังเบลอ AI</span>;
      case "PENDING":
      default:
        return <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs font-bold border border-yellow-200">รอดำเนินการ</span>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto font-sans text-black">
      {/* ส่วนหัวหน้าจอ */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">ตรวจสอบและอนุมัติรูปภาพ</h1>
          <p className="text-gray-500 mt-1">
            ดูสถานะรูปภาพทั้งหมดในระบบจากทุกกิจกรรม และตรวจสอบความเรียบร้อย
          </p>
        </div>
      </div>

      {/* พื้นที่แสดงรูปภาพทั้งหมด (Grid) */}
      {photos.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center shadow-sm">
          <span className="text-4xl grayscale opacity-50 mb-3 block">📸</span>
          <h3 className="text-lg font-medium text-gray-900">ยังไม่มีรูปภาพในระบบ</h3>
          <p className="text-gray-500 text-sm mt-1">เมื่อมีการอัปโหลดรูปในอีเวนต์ต่างๆ รูปจะมาแสดงที่นี่</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {photos.map((photo) => (
            <div key={photo.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition group flex flex-col">
              
              {/* รูปภาพ */}
              <div className="aspect-[4/3] bg-gray-100 relative overflow-hidden">
                {/* ถ้ามีรูปรอเบลอ หรือรูปจริง ให้แสดง (ตรงนี้ใช้ img ธรรมดาไปก่อนเพื่อรองรับ URL จาก Firebase) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={photo.blurredUrl || photo.url} 
                  alt="Event Photo" 
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                
                {/* ป้ายสถานะ มุมขวาบนของรูป */}
                <div className="absolute top-2 right-2 shadow-sm">
                  {getStatusBadge(photo.status)}
                </div>
              </div>

              {/* รายละเอียดด้านล่างรูป */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium mb-1">
                    ชื่องาน: <Link href={`/dashboard/edit-event/${photo.eventId}`} className="text-blue-600 hover:underline">{photo.event.name}</Link>
                  </p>
                  <p className="text-xs text-gray-400">
                    อัปโหลดเมื่อ: {new Date(photo.createdAt).toLocaleString("th-TH")}
                  </p>
                </div>
                
                {/* ปุ่มจัดการ (ทำ UI เผื่อไว้ผูก API ลบรูปในอนาคต) */}
                <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center">
                  <button className="text-xs font-semibold text-gray-600 hover:text-gray-900 transition">
                    🔍 ดูภาพขนาดเต็ม
                  </button>
                  <button className="text-xs font-semibold text-red-500 hover:text-red-700 transition">
                    ลบรูปภาพ
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}