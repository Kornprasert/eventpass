import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> | { userId: string } }
) {
  try {
    const resolvedParams = await params;
    const userId = resolvedParams.userId;
    const { status } = await request.json();

    await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: status }
    });

    return NextResponse.json({ success: true, message: "อัปเดตสถานะสำเร็จ" });
  } catch (error) {
    console.error("Update Status Error:", error);
    return NextResponse.json({ error: "ไม่สามารถอัปเดตสถานะได้" }, { status: 500 });
  }
}