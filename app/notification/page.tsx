// ไฟล์: app/notification/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, ArrowLeft, CheckCheck, Sparkles } from "lucide-react";

type NotificationItem = {
  id: string;
  eventId: string;
  photoId: string | null;
  type: string;
  title?: string;
  message: string;
  linkUrl: string | null;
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

    // สร้างลิงก์ไปยังรูปภาพในแกลเลอรีโดยตรง แม้ใน DB จะไม่ได้บันทึก linkUrl ไว้
    const targetUrl =
      item.linkUrl ||
      (item.photoId
        ? `/events/${item.eventId}?photoId=${item.photoId}`
        : `/events/${item.eventId}`);

    router.push(targetUrl);
  };;

  if (loading) {
    return (
      <div className="p-10 text-center text-gray-500 font-sans">
        กำลังโหลดการแจ้งเตือน...
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 font-sans text-gray-900">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> กลับหน้า Dashboard
      </Link>

      <div className="flex items-center gap-2.5 mb-6">
        <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
          <Bell className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold">การแจ้งเตือนของคุณ</h1>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500">
          ยังไม่มีการแจ้งเตือนในขณะนี้
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => handleClickNotification(item)}
              className={`p-4 rounded-2xl border cursor-pointer transition hover:shadow-md ${
                item.isRead
                  ? "bg-white border-gray-200"
                  : "bg-blue-50/70 border-blue-300"
              }`}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex items-center gap-1.5 font-bold text-gray-900 text-sm">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    {item.title || "ตรวจพบใบหน้าของคุณในรูปภาพกิจกรรม"}
                  </span>
                </div>
                {!item.isRead ? (
                  <span className="bg-blue-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                    ใหม่
                  </span>
                ) : (
                  <CheckCheck className="w-4 h-4 text-gray-400 shrink-0" />
                )}
              </div>
              <p className="text-sm text-gray-600 mt-1.5">{item.message}</p>
              <span className="text-xs text-gray-400 mt-2 block">
                {new Date(item.createdAt).toLocaleString("th-TH", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
