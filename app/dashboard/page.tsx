import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import NotificationBadge from "@/components/NotificationBadge";

export default async function DashboardPage() {
  // 1. ดึง Session 
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const user = session.user;

  // 2. ดึง Role ของ User จากฐานข้อมูลเพื่อความชัวร์ (เหมือนที่ดักไว้ในหน้า edit-event)
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true },
  });
  
  const isAdmin = dbUser?.role === "admin" || dbUser?.role === "co-admin";

  // 3. ดึง Event ทั้งหมด พร้อมนับจำนวนรูปภาพ
  const events = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { photos: true },
      },
    },
  });

  return (
    <div className="min-h-screen bg-white text-black p-8 font-sans">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="flex items-center gap-3">
          <NotificationBadge />
          <Link
            href="/dashboard/profile"
            className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700 transition text-sm font-medium"
          >
            แก้ไขโปรไฟล์
          </Link>
          <LogoutButton />
        </div>
      </div>

      {/* Welcome Box */}
      <div className="bg-gray-50 p-6 rounded-md mb-10 w-full flex flex-col md:flex-row md:justify-between md:items-center">
        <div>
          <p className="mb-2 text-gray-800">
            ยินดีต้อนรับคุณ <span className="font-semibold">{user.name}</span>
          </p>
          <p className="flex items-center gap-2 text-gray-800 text-sm">
            สิทธิ์การใช้งาน: <span className="font-bold text-blue-600 uppercase">{dbUser?.role || "guest"}</span>
          </p>
        </div>
        
        {/* แสดงปุ่มสร้างกิจกรรมเฉพาะ Admin */}
        {isAdmin && (
          <Link
            href="/dashboard/create-event"
            className="mt-4 md:mt-0 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition text-sm font-medium"
          >
            + สร้างกิจกรรมใหม่
          </Link>
        )}
      </div>

      {/* รายการกิจกรรม */}
      {events.length === 0 ? (
        <p className="text-gray-500">ยังไม่มีกิจกรรมที่สร้างไว้</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {events.map((event) => {
            const targetUrl = isAdmin 
              ? `/dashboard/edit-event/${event.id}` 
              : `/event/${event.id}`;

            return (
              <div
                key={event.id}
                className="border border-gray-200 rounded-md p-5 bg-white flex flex-col shadow-sm hover:shadow-md transition"
              >
                <h3 className="text-lg font-bold mb-2">{event.name}</h3>
                <div className="text-xs text-gray-500 mb-4 space-y-1">
                  <p>วันที่จัดงาน: {new Date(event.date).toLocaleDateString("th-TH")}</p>
                  <p>รูปภาพทั้งหมด: {event._count.photos} รูป</p>
                </div>
                
                <p className="text-sm text-gray-600 mb-6 line-clamp-2 flex-grow">
                  {event.description || "ไม่มีรายละเอียด"}
                </p>

                <div className="mt-auto">
                  {/* เปลี่ยนสีปุ่มและข้อความตาม Role ให้ชัดเจน */}
                  <Link
                    href={targetUrl}
                    className={`block w-full text-center px-4 py-2 rounded-md text-sm transition font-medium ${
                      isAdmin 
                        ? "bg-purple-600 text-white hover:bg-purple-700" 
                        : "bg-blue-500 text-white hover:bg-blue-600"
                    }`}
                  >
                    {isAdmin ? "จัดการกิจกรรม " : "ดูรูปภาพ / อัปโหลด "}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}