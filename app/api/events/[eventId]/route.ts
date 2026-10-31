import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> | { eventId: string } },
) {
  try {
    const resolvedParams = await params;
    const eventId = resolvedParams.eventId;

    // รับ userId จาก Query Parameter ที่หน้าเว็บแนบมา
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          where: { isPublished: true },
          select: {
            id: true,
            url: true,
            thumbnailUrl: true,
            // ค้นหาว่ารูปนี้มีใบหน้าของ User คนนี้ที่ "ยืนยันแล้ว" หรือไม่
            detectedFaces: userId
              ? {
                  where: {
                    matchedUserId: userId,
                    matchStatus: "CONFIRMED",
                  },
                  select: { id: true },
                }
              : undefined,
          },
        },
      },
    });

    if (!event)
      return NextResponse.json(
        { error: "ไม่พบข้อมูลกิจกรรมนี้" },
        { status: 404 },
      );

    // แปลงผลลัพธ์เพื่อส่งให้หน้าเว็บ (ถ้ามีข้อมูลใน detectedFaces แปลว่าผ่านเงื่อนไข ให้ isUnlocked = true)
    const formattedPhotos = event.photos.map((photo) => ({
      id: photo.id,
      url: photo.url,
      thumbnailUrl: photo.thumbnailUrl,
      isUnlocked: photo.detectedFaces && photo.detectedFaces.length > 0,
    }));

    return NextResponse.json({
      name: event.name,
      date: event.date,
      photos: formattedPhotos,
    });
  } catch (error) {
    console.error("Gallery API Error:", error);
    return NextResponse.json(
      { error: "เซิร์ฟเวอร์มีปัญหาในการดึงรูปภาพ" },
      { status: 500 },
    );
  }
}