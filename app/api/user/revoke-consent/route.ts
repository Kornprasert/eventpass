import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth"; 
import { headers } from "next/headers";

const prisma = new PrismaClient();

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers()
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "กรุณาล็อกอินก่อนทำรายการ" }, { status: 401 });
    }

    const userId = session.user.id;

    // 1. ลบ Vector ใบหน้าทั้ง 5 มุมออกจากระบบอย่างถาวร
    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId }
    });

    // 2. ปลดแท็กชื่อผู้ใช้ออกจากรูปภาพทั้งหมดที่เคยถูกระบุตัวตนไว้ (รูปจะกลับไปเบลอ)
    await prisma.detectedFace.updateMany({
      where: { matchedUserId: userId },
      data: {
        matchedUserId: null,
        matchStatus: "UNMATCHED"
      }
    });

    // 3. ปรับสถานะ User กลับไปเป็น PENDING (เผื่อในอนาคตเปลี่ยนใจอยากสแกนหน้าใหม่)
    // หมายเหตุ: ตรวจสอบฟิลด์ approvalStatus ให้ตรงกับ schema.prisma ของคุณ
    await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: "PENDING" } 
    });

    return NextResponse.json({ 
      success: true, 
      message: "ลบข้อมูลใบหน้าและเพิกถอนความยินยอมสำเร็จ รูปภาพของคุณทั้งหมดถูกเปลี่ยนกลับเป็นสถานะส่วนตัวแล้ว" 
    });

  } catch (error) {
    console.error("Revoke Consent Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์เกิดข้อผิดพลาดในการลบข้อมูล" }, { status: 500 });
  }
}