import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> | { eventId: string } },
) {
  try {
    // 1. รอรับค่า params (จำเป็นสำหรับ Next.js เวอร์ชันล่าสุด)
    const resolvedParams = await params;
    const eventId = resolvedParams.eventId;

    // 2. ดึง userId จาก Query String (?userId=...)
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    // 3. ดึงข้อมูลกิจกรรมและรูปภาพที่ Publish แล้ว
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          where: { isPublished: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลกิจกรรมนี้" },
        { status: 404 },
      );
    }

    // 4. ตรวจสอบสิทธิ์การปลดล็อกรูปภาพของ User
    const unlockedPhotoIds = new Set<string>();

    if (userId) {
      // ดึงประวัติว่า User คนนี้เคยปลดล็อกรูปไหนใน Event นี้ไปแล้วบ้าง
      const unlocked = await prisma.unlockedPhoto.findMany({
        where: {
          userId: userId,
          photo: { eventId: eventId },
        },
        select: { photoId: true },
      });

      // เอา ID รูปที่ปลดล็อกแล้วมาเก็บไว้ใน Set เพื่อเอาไปเช็คตอนส่งกลับ
      unlocked.forEach((u) => unlockedPhotoIds.add(u.photoId));
    }

    // 5. จัดรูปแบบข้อมูลให้ตรงกับ Interface EventData ใน Frontend
    const formattedEvent = {
      name: event.name,
      date: event.date,
      photos: event.photos.map((photo) => ({
        id: photo.id,
        url: photo.url,
        // thumbnailUrl: photo.thumbnailUrl || null, // เปิดคอมเมนต์ถ้า Schema มี
        isUnlocked: unlockedPhotoIds.has(photo.id),
      })),
    };

    return NextResponse.json(formattedEvent);
  } catch (error) {
    console.error("Fetch Event API Error:", error);
    return NextResponse.json(
      { error: "เซิร์ฟเวอร์เกิดข้อผิดพลาดในการดึงข้อมูล" },
      { status: 500 },
    );
  }
}