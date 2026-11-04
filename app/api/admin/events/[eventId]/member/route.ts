import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "เฉพาะ Admin เท่านั้น" }, { status: 403 });
    }

    const { eventId } = await params;
    const { emails } = await request.json(); // รับ Array ของอีเมล เช่น ["a@ku.th", "b@ku.th"]

    if (!Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json({ error: "กรุณาระบุรายชื่ออีเมลสมาชิก" }, { status: 400 });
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