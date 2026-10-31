import Link from "next/link";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-50 text-black">
      {/* Sidebar เมนูด้านข้าง */}
      <aside className="w-64 bg-white border-r border-gray-200 p-6 hidden md:block">
        <h2 className="text-xl font-bold mb-6 text-gray-800">Admin Panel</h2>
        <nav className="space-y-2">
          <Link
            href="/dashboard"
            className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md transition"
          >
            ← กลับหน้าหลัก
          </Link>
          <hr className="my-4 border-gray-200" />
          <Link
            href="/dashboard/admin/users"
            className="block px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-md transition font-medium"
          >
            👥 จัดการผู้ใช้งาน
          </Link>
          <Link
            href="/dashboard/admin/approve"
            className="block px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-md transition font-medium"
          >
            ✅ อนุมัติรูปภาพ
          </Link>
          <Link
            href="/dashboard/admin/logs"
            className="block px-4 py-2 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-md transition font-medium"
          >
            📋 System Logs
          </Link>
          <Link
            href="/dashboard/admin/verify"
            className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-100 transition text-gray-700"
          >
            🔍 ตรวจสอบด้วย Excel
          </Link>
        </nav>
      </aside>

      {/* พื้นที่แสดงเนื้อหา (Content) */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}