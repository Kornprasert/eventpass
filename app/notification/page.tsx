"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  linkUrl: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const res = await fetch("/api/notifications", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setItems(data.notifications || []);
        }
      } finally {
        setLoading(false);
      }
    };
    loadNotifications();
  }, []);

  const handleClickNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: item.id }),
      });
    }
    // พาไปยังหน้านั้นทันที (เช่น /events/[eventId]?photoId=[photoId])
    router.push(item.linkUrl);
  };

  if (loading) return <div className="p-6 text-center">กำลังโหลดการแจ้งเตือน...</div>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">การแจ้งเตือนของคุณ</h1>
      {items.length === 0 ? (
        <p className="text-gray-500 text-center py-8">ยังไม่มีการแจ้งเตือน</p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => handleClickNotification(item)}
              className={`p-4 rounded-xl border cursor-pointer transition hover:shadow-md ${
                item.isRead ? "bg-white border-gray-200" : "bg-blue-50 border-blue-300"
              }`}
            >
              <div className="flex justify-between items-start">
                <h3 className="font-semibold text-gray-900">{item.title}</h3>
                {!item.isRead && (
                  <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">
                    ใหม่
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 mt-1">{item.message}</p>
              <span className="text-xs text-gray-400 mt-2 block">
                {new Date(item.createdAt).toLocaleString("th-TH")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}