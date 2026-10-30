import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// [GET] ดึงรายชื่อคนที่รออนุมัติ
export async function GET() {
  try {
    const pendingUsers = await prisma.user.findMany({
      where: { approvalStatus: "PENDING" },
      select: { id: true, name: true, studentId: true, temporaryFaceImage: true },
    });
    return NextResponse.json(pendingUsers);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 });
  }
}

// [PATCH] อัปเดตสถานะ อนุมัติ (APPROVED) หรือ ปฏิเสธ (REJECTED)
export async function PATCH(request: Request) {
  try {
    const { userId, status } = await request.json();
    
    // อัปเดตสถานะ และลบรูปหน้าตรงชั่วคราวทิ้งทันทีตามหลัก PDPA
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { 
        approvalStatus: status,
        temporaryFaceImage: null 
      },
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }
}