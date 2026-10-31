import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = new PrismaClient();

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers()
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { photoId, action } = await request.json(); 
    // action: 'CONFIRM' (ใช่ฉันเอง) หรือ 'REJECT' (ไม่ใช่ฉัน)

    const newStatus = action === "CONFIRM" ? "CONFIRMED" : "REJECTED";

    // อัปเดตสถานะใบหน้าที่รอการยืนยันของผู้ใช้นี้
    await prisma.detectedFace.updateMany({
      where: { 
        photoId: photoId, 
        matchedUserId: session.user.id,
        matchStatus: "PENDING_USER" 
      },
      data: { matchStatus: newStatus }
    });

    return NextResponse.json({ 
      success: true, 
      message: action === "CONFIRM" ? "ยืนยันรูปภาพสำเร็จ รูปนี้จะแสดงผลแบบชัดเจนแล้ว" : "ปฏิเสธรูปภาพสำเร็จ" 
    });

  } catch (error) {
    console.error("Confirm Face Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}