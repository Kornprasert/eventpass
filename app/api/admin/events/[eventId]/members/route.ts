// ไฟล์: app/api/admin/events/[eventId]/members/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

// GET: ดึงรายชื่อผู้ใช้ทั้งหมดในระบบ และรายชื่อที่ถูกเลือกไว้ในกิจกรรมนี้
export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. ดึงผู้ใช้ทั้งหมดในระบบ (ยกเว้น admin) เพื่อนำมาแสดงในรายการให้ติ๊กเลือก
    const allUsers = await prisma.user.findMany({
      where: {
        role: { not: "admin" },
      },
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        _count: {
          select: { faceEmbeddings: true },
        },
      },
      orderBy: { name: "asc" },
    });

    // 2. ดึงรายชื่อสมาชิกที่ถูกติ๊กเลือกไว้ในกิจกรรมนี้แล้วจากตาราง EventMember
    const existingMembers = await prisma.eventMember.findMany({
      where: { eventId, userId: { not: null } },
      select: { userId: true },
    });

    const selectedUserIds = existingMembers
      .map((m) => m.userId)
      .filter((id): id is string => Boolean(id));

    return NextResponse.json({
      users: allUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        studentId: u.studentId,
        hasScannedFace: u._count.faceEmbeddings > 0,
      })),
      selectedUserIds,
    });
  } catch (error) {
    console.error("GET Event Members Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงรายชื่อสมาชิกได้" },
      { status: 500 }
    );
  }
}

// POST: บันทึกรายชื่อสมาชิกที่แอดมินติ๊กเลือกลงในตาราง EventMember
export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userIds } = await request.json();
    if (!Array.isArray(userIds)) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    // ดึงข้อมูลของ User ที่ถูกเลือก เพื่อบันทึก email และ studentId ลงใน EventMember ด้วย
    const selectedUsers = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, email: true, studentId: true },
    });

    // ใช้ Transaction ลบรายการเดิมของงานนี้แล้วบันทึกชุดที่ติ๊กใหม่เข้าไปแทน
    await prisma.$transaction([
      prisma.eventMember.deleteMany({
        where: { eventId },
      }),
      ...(selectedUsers.length > 0
        ? [
            prisma.eventMember.createMany({
              data: selectedUsers.map((u) => ({
                eventId,
                userId: u.id,
                email: u.email,
                studentId: u.studentId,
              })),
            }),
          ]
        : []),
    ]);

    return NextResponse.json({
      success: true,
      count: selectedUsers.length,
    });
  } catch (error) {
    console.error("POST Event Members Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกรายชื่อผู้เข้าร่วมได้" },
      { status: 500 }
    );
  }
}