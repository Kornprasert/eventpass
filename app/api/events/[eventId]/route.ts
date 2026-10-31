import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: Request, { params }: { params: { eventId: string } }) {
  try {
    // รับ userId จาก Query String (เช่น ?userId=cuid-user-1234)
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    const event = await prisma.event.findUnique({
      where: { id: params.eventId },
      include: {
        photos: {
          where: { isPublished: true },
          select: {
            id: true,
            url: true,
            thumbnailUrl: true,
            // ถ้ามี userId ส่งมา ให้ไปเช็คว่ารูปนี้มีใบหน้าของ User ที่ CONFIRMED แล้วหรือไม่
            detectedFaces: userId
              ? {
                  where: { matchedUserId: userId, matchStatus: "CONFIRMED" },
                  select: { id: true },
                }
              : undefined,
          },
        },
      },
    });

    if (!event)
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });

    // แนบฟิลด์ isUnlocked กลับไปให้ Frontend ประมวลผล CSS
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
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}