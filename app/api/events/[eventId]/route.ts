import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const dynamic = "force-dynamic"; 

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const { eventId } = await params;
    const isAdmin = session.user.role === "ADMIN"; // ตรวจสอบว่าเป็น Admin หรือไม่

    // ถ้าไม่ใช่ Admin ต้องตรวจสอบว่าถูก Import เข้ามาใน EventMember หรือไม่
    // แต่ถ้าเป็น Admin จะข้ามเงื่อนไขนี้ไปเลย (ทำให้ Admin ดูได้ทุก Gallery)
    if (!isAdmin) {
      const membership = await prisma.eventMember.findUnique({
        where: {
          eventId_userId: {
            eventId,
            userId: session.user.id,
          },
        },
      });

      if (!membership) {
        return NextResponse.json(
          { error: "บัญชีของคุณยังไม่ได้ถูก Import เข้าสู่แกลเลอรีนี้" },
          { status: 403 },
        );
      }
    }

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          where: { status: "PUBLISHED" },
          orderBy: { createdAt: "desc" },
          include: {
            faces: true,
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });
    }

    return NextResponse.json(event);
  } catch (error) {
    console.error("Get Event Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}