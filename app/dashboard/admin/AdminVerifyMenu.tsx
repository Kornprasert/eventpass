"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminVerifyMenu() {
  const [pendingCount, setPendingCount] = useState(0);
  const pathname = usePathname();
  const isActive = pathname === "/dashboard/admin/verify";

  useEffect(() => {
    const fetchPendingCount = async () => {
      try {
        const res = await fetch("/api/admin/pending-count");
        if (res.ok) {
          const data = await res.json();
          setPendingCount(data.count);
        }
      } catch (error) {
        console.error("Failed to fetch pending count");
      }
    };

    fetchPendingCount();
    const intervalId = setInterval(fetchPendingCount, 30000); // ดึงข้อมูลทุก 30 วินาที

    return () => clearInterval(intervalId);
  }, []);

  return (
    <Link
      href="/dashboard/admin/verify"
      className={`flex items-center justify-between px-4 py-2 rounded-md transition font-medium ${
        isActive 
          ? "bg-blue-50 text-blue-600" 
          : "text-gray-700 hover:bg-blue-50 hover:text-blue-600"
      }`}
    >
      <div className="flex items-center gap-2">
        <span>🔍</span>
        <span>ตรวจสอบด้วย Excel</span>
      </div>
      
      {/* ป้ายแจ้งเตือนตัวเลขสีแดง */}
      {pendingCount > 0 && (
        <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full ">
          {pendingCount}
        </span>
      )}
    </Link>
  );
}