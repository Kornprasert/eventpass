// ไฟล์: app/dashboard/admin/layout.tsx
import Link from "next/link";
import AdminVerifyMenu from "./AdminVerifyMenu";
import {
  ArrowLeft,
  Users,
  FileText,
  MailPlus,
  ShieldAlert,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-50/50 text-gray-900 font-sans">
      {/* Sidebar เมนูด้านข้าง */}
      <aside className="w-64 bg-white border-r border-gray-200 p-6 hidden md:flex flex-col justify-between sticky top-0 h-screen">
        <div>
          {/* หัวข้อ Admin Panel */}
          <div className="flex items-center gap-2.5 px-2 mb-6">
            <div className="p-2 bg-blue-600 text-white rounded-xl shadow-sm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 leading-none">
                Admin Panel
              </h2>
              <span className="text-[11px] text-gray-500 font-medium">
                ระบบจัดการ EventPass
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 rounded-xl transition font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              กลับหน้าหลัก
            </Link>

            <hr className="my-3 border-gray-100" />

            <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">
              เมนูผู้ดูแลระบบ
            </div>

            {/* เมนูใหม่: ส่งรหัสเชิญ (Invite Code) */}
            <Link
              href="/dashboard/admin/invite"
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition font-medium"
            >
              <MailPlus className="w-4 h-4 text-blue-600" />
              ส่งรหัสเชิญ (Invite)
            </Link>

            {/* Component แจ้งเตือนและอนุมัติบัญชีผู้ใช้งาน */}
            <AdminVerifyMenu />

            <Link
              href="/dashboard/admin/users"
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition font-medium"
            >
              <Users className="w-4 h-4 text-gray-500" />
              จัดการผู้ใช้งาน
            </Link>

            <Link
              href="/dashboard/admin/logs"
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition font-medium"
            >
              <FileText className="w-4 h-4 text-gray-500" />
              System Logs
            </Link>
          </nav>
        </div>

        {/* ส่วนท้ายของ Sidebar */}
        <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 text-xs text-gray-500 text-center">
          สถานะ: <span className="font-bold text-blue-600">Administrator</span>
        </div>
      </aside>

      {/* พื้นที่แสดงเนื้อหา (Content) */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
}
