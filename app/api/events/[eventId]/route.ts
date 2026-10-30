import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: Request, { params }: { params: { eventId: string } }) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: params.eventId },
      include: {
        photos: {
          where: { isPublished: true }, // ดึงเฉพาะรูปที่ Admin อนุมัติให้แสดงแล้ว
          select: { id: true, url: true, thumbnailUrl: true }
        }
      }
    });

    if (!event) return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });

    return NextResponse.json(event);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}