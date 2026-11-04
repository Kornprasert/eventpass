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

    // 1. ดึงข้อมูลพื้นฐานของ Event เพื่อเช็กเจ้าของงานก่อน
    const eventMeta = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, adminId: true },
    });

    if (!eventMeta) {
      return NextResponse.json({ error: "ไม่พบกิจกรรม" }, { status: 404 });
    }

    // 2. เช็กสิทธิ์ Admin (เป็น role admin หรือเป็นผู้สร้าง Event นี้)
    const userRole = (session.user.role || "").toLowerCase();
    const isAdmin =
      userRole === "admin" || eventMeta.adminId === session.user.id;

    // 3. ถ้าเป็น User ทั่วไป ต้องเช็กว่าถูก Import ใน EventMember หรือไม่ (ส่วน Admin ข้ามขั้นตอนนี้ทั้งหมด)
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

    // 4. ดึงข้อมูลรูปภาพ:
    // - ถ้าเป็น Admin: ดึงทุกรูปในงานโดยไม่สนว่า Publish หรือยัง (where: {})
    // - ถ้าเป็น User: ดึงเฉพาะรูปที่ Publish แล้ว และ AI ประมวลผลเสร็จแล้วเท่านั้น
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          where: isAdmin
            ? {}
            : {
                isPublished: true,
                status: "COMPLETED",
              },
          orderBy: { createdAt: "desc" },
          include: {
            faces: {
              include: {
                matchedUser: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    studentId: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      ...event,
      isAdmin,
    });
  } catch (error) {
    console.error("Get Event Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}