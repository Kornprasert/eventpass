// ไฟล์: app/api/admin/users/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dbAdmin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if ((dbAdmin?.role || "").toLowerCase() !== "admin") {
      return NextResponse.json(
        { error: "เฉพาะผู้ดูแลระบบเท่านั้นที่มีสิทธิ์ลบบัญชีผู้ใช้" },
        { status: 403 }
      );
    }

    // รองรับการส่ง userId ทั้งจาก JSON Body และจาก Query String (?userId=...)
    const url = new URL(request.url);
    let targetUserId = url.searchParams.get("userId");

    if (!targetUserId) {
      const body = await request.json().catch(() => ({}));
      targetUserId = body.userId || body.id;
    }

    if (!targetUserId) {
      return NextResponse.json(
        { error: "ไม่พบรหัสผู้ใช้งานที่ต้องการลบ" },
        { status: 400 }
      );
    }

    if (targetUserId === session.user.id) {
      return NextResponse.json(
        { error: "ไม่สามารถลบบัญชีของตนเองได้" },
        { status: 400 }
      );
    }

    // 1. รีเซ็ตใบหน้าในรูปกิจกรรมที่เคยผูกกับผู้ใช้คนนี้ ให้กลับไปเบลอและเป็น UNMATCHED
    await prisma.detectedFace.updateMany({
      where: { matchedUserId: targetUserId },
      data: {
        matchedUserId: null,
        isUnlocked: false,
        matchStatus: "UNMATCHED",
      },
    });

    // 2. ลบข้อมูลที่ผูกกับผู้ใช้นี้ทั้งหมดก่อนลบตัว User เพื่อป้องกัน Foreign Key Error
    await prisma.$executeRaw`DELETE FROM "UserFaceEmbedding" WHERE "userId" = ${targetUserId}`;
    await prisma.unlockedPhoto.deleteMany({ where: { userId: targetUserId } });
    await prisma.notification.deleteMany({ where: { userId: targetUserId } });
    await prisma.eventMember.deleteMany({ where: { userId: targetUserId } });
    await prisma.consent.deleteMany({ where: { userId: targetUserId } });
    await prisma.session.deleteMany({ where: { userId: targetUserId } });
    await prisma.account.deleteMany({ where: { userId: targetUserId } });

    // 3. ลบบัญชีผู้ใช้ออกจากตาราง User
    await prisma.user.delete({
      where: { id: targetUserId },
    });

    return NextResponse.json({
      success: true,
      message: "ลบบัญชีผู้ใช้งานและข้อมูลที่เกี่ยวข้องทั้งหมดเรียบร้อยแล้ว",
    });
  } catch (error) {
    console.error("Delete User Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการลบบัญชีผู้ใช้งาน" },
      { status: 500 }
    );
  }
}