import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProfileForm from "./ProfileForm"; // โค้ดฟอร์มที่คุณแก้ไปในข้อความที่แล้ว

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  // ดึงข้อมูลผู้ใช้จากฐานข้อมูล
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      role: true,
      approvalStatus: true,
      studentId: true,
    },
  });

  if (!dbUser) redirect("/login");

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 font-sans">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">จัดการโปรไฟล์</h1>
        <p className="text-gray-500 mt-1">
          แก้ไขข้อมูลส่วนตัวและจัดการใบหน้าสำหรับระบบเบลอหน้า AI
        </p>
      </div>

      <ProfileForm
        user={{
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role,
          approvalStatus: dbUser.approvalStatus, // ส่งเข้าไปให้ฟอร์มทำงาน
        }}
      />
    </div>
  );
}