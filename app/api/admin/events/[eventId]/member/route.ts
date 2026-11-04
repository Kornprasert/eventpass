import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

// =======================================================
// GET: สำหรับดึงรายชื่อสมาชิกที่ถูก Import แล้วไปแสดงฝั่งขวา
// =======================================================
export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    // อนุญาตให้คนล็อกอินเข้าถึงได้ (อาจจะเช็คสิทธิ์เพิ่มเติมได้ถ้าต้องการ)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;

    // ดึงข้อมูลสมาชิกจาก EventMember พร้อม Join เอาชื่อและอีเมลจาก User
    const members = await prisma.eventMember.findMany({
      where: { eventId },
      include: {
        user: {
          select: { id: true, name: true, email: true, studentId: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ members });
  } catch (error) {
    console.error("Fetch Members Error:", error);
    return NextResponse.json({ error: "ดึงข้อมูลสมาชิกไม่สำเร็จ" }, { status: 500 });
  }
}

// =======================================================
// POST: สำหรับนำเข้าสมาชิกใหม่ผ่านการส่ง Array ของอีเมล
// =======================================================
export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    // หมายเหตุ: เช็คให้ชัวร์ว่า role ใน DB ของคุณเป็นตัวใหญ่ "ADMIN" หรือตัวเล็ก "admin"
    // ถ้าเป็นตัวเล็กต้องเปลี่ยนเป็น session.user.role !== "admin"
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "เฉพาะ Admin เท่านั้น" },
        { status: 403 },
      );
    }

    const { eventId } = await params;
    const { emails } = await request.json(); // รับ Array ของอีเมล เช่น ["a@ku.th", "b@ku.th"]

    if (!Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json(
        { error: "กรุณาระบุรายชื่ออีเมลสมาชิก" },
        { status: 400 },
      );
    }

    // ค้นหา User ในระบบจากอีเมลที่ระบุ
    const users = await prisma.user.findMany({
      where: { email: { in: emails } },
      select: { id: true, email: true },
    });

    // นำเข้าตาราง EventMember (ข้ามคนที่เคยถูก Import ไปแล้วด้วย skipDuplicates)
    await prisma.eventMember.createMany({
      data: users.map((u) => ({
        eventId,
        userId: u.id,
      })),
      skipDuplicates: true,
    });

    return NextResponse.json({
      success: true,
      importedCount: users.length,
    });
  } catch (error) {
    console.error("Import Members Error:", error);
    return NextResponse.json({ error: "นำเข้าสมาชิกไม่สำเร็จ" }, { status: 500 });
  }
}