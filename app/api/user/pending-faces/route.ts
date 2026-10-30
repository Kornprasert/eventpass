import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// [GET] ดึงรูปภาพทั้งหมดที่รอผู้ใช้คนนี้กดยืนยัน
export async function GET(request: Request) {
  try {
    // สมมติว่าดึง userId จาก Session ล็อกอิน (ในระบบจริงใช้ await getSession() จาก Better Auth)
    const userId = "cuid-user-1234"; 

    const pendingFaces = await prisma.detectedFace.findMany({
      where: {
        matchedUserId: userId,
        matchStatus: "PENDING_USER"
      },
      include: {
        photo: {
          include: { event: { select: { name: true } } }
        }
      }
    });

    return NextResponse.json(pendingFaces);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch pending faces" }, { status: 500 });
  }
}

// [PATCH] อัปเดตสถานะเมื่อผู้ใช้กด "ใช่ฉันเอง" (CONFIRMED) หรือ "ไม่ใช่ฉัน" (REJECTED)
export async function PATCH(request: Request) {
  try {
    const { faceId, action } = await request.json();
    
    // ถ้ากดยืนยัน สถานะจะกลายเป็น CONFIRMED (พร้อมปลดเบลอ)
    const newStatus = action === "CONFIRM" ? "CONFIRMED" : "REJECTED";

    const updatedFace = await prisma.detectedFace.update({
      where: { id: faceId },
      data: { matchStatus: newStatus }
    });

    return NextResponse.json({ success: true, newStatus: updatedFace.matchStatus });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update status" }, { status: 500 });
  }
}