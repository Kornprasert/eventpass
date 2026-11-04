"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";

export default function NotificationBadge() {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const unread = (data.notifications || []).filter(
            (n: any) => !n.isRead,
          ).length;
          setUnreadCount(unread);
        }
      } catch (err) {
        console.error("Notification count error:", err);
      }
    };
    fetchCount();
  }, []);

  return (
    <button
      onClick={() => router.push("/notifications")}
      className="relative p-2 rounded-full hover:bg-gray-100 transition"
      aria-label="การแจ้งเตือน"
    >
      <Bell className="w-6 h-6 text-gray-700" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}