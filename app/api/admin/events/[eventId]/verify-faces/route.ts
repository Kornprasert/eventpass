import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// [GET] ดึงรายการใบหน้าที่ AI จับคู่ได้และรอแอดมินตรวจ
export async function GET(request: Request, { params }: { params: { eventId: string } }) {
  try {
    const pendingFaces = await prisma.detectedFace.findMany({
      where: {
        photo: { eventId: params.eventId },
        matchStatus: "PENDING_ADMIN"
      },
      include: {
        photo: true,
        matchedUser: {
          select: { id: true, name: true, studentId: true }
        }
      }
    });
    return NextResponse.json(pendingFaces);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch faces" }, { status: 500 });
  }
}

// [PATCH] อัปเดตสถานะเมื่อแอดมินกด "ถูกต้อง" หรือ "ปฏิเสธ"
export async function PATCH(request: Request) {
  try {
    const { faceId, action } = await request.json(); 

    // ถ้ากด APPROVE ส่งไม้ต่อให้ User ยืนยัน / ถ้า REJECT คือ AI แท็กผิดคน
    const newStatus = action === "APPROVE" ? "PENDING_USER" : "REJECTED";

    const updatedFace = await prisma.detectedFace.update({
      where: { id: faceId },
      data: { matchStatus: newStatus }
    });

    return NextResponse.json({ success: true, newStatus: updatedFace.matchStatus });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }
}