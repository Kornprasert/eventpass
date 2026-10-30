import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ProfileForm from "./ProfileForm";
import { div } from "framer-motion/m";

export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="p-8 max-w-3xl mx-auto min-h-screen text-black font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">จัดการโปรไฟล์</h1>
        <p className="text-gray-500 mt-2">แก้ไขข้อมูลส่วนตัวและจัดการใบหน้าสำหรับระบบเบลอหน้า AI</p>
      </div>

      <ProfileForm
        user={{   
          name: session.user.name,
          email:session.user.email,}}
      />
    </div>
  );
}