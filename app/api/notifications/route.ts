// ไฟล์: app/api/notifications/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. ดึงรายการแจ้งเตือน พร้อมชื่อกิจกรรม (event.name)
    const rawNotifications = await prisma.notification.findMany({
      where: { userId: session.user.id },
      include: {
        event: {
          select: { name: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50, // จำกัด 50 รายการล่าสุดเพื่อความรวดเร็ว
    });

    // 2. จัดรูปแบบข้อมูล เพิ่มฟิลด์ title และ linkUrl อัตโนมัติให้ตรงกับที่หน้า UI เรียกใช้
    const notifications = rawNotifications.map((item) => ({
      ...item,
      title: item.event?.name
        ? `กิจกรรม: ${item.event.name}`
        : "ตรวจพบใบหน้าของคุณในรูปภาพใหม่",
      linkUrl:
        item.linkUrl ||
        (item.photoId
          ? `/events/${item.eventId}?photoId=${item.photoId}`
          : `/events/${item.eventId}`),
    }));

    // 3. นับจำนวนแจ้งเตือนที่ยังไม่ได้อ่าน (เผื่อใช้กับ NotificationBadge)
    const unreadCount = rawNotifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("GET Notifications Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลการแจ้งเตือนได้" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { notificationId, markAllAsRead } = body;

    // กรณีต้องการกด "อ่านทั้งหมดแล้ว"
    if (markAllAsRead) {
      await prisma.notification.updateMany({
        where: { userId: session.user.id, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true });
    }

    // กรณีคลิกอ่านแจ้งเตือนทีละรายการ
    if (notificationId) {
      await prisma.notification.updateMany({
        where: { id: notificationId, userId: session.user.id },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH Notification Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตสถานะการแจ้งเตือนได้" },
      { status: 500 },
    );
  }
}
