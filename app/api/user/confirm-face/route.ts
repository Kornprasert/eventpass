import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userId = session.user.id;
    const { photoId, action } = await request.json(); // action: "CONFIRM" หรือ "REVOKE"

    // 1. หาข้อมูลใบหน้าของ User ในรูปนี้ (เอาออกเงื่อนไข PENDING_USER เพื่อให้หาเจอตอนจะกดยกเลิกด้วย)
    const detectedFace = await prisma.detectedFace.findFirst({
      where: {
        photoId: photoId,
        matchedUserId: userId,
      },
    });

    if (!detectedFace) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลใบหน้าของคุณในรูปนี้" },
        { status: 404 },
      );
    }

    // 2. กรณีผู้ใช้กด "ใช่ฉัน" (ยืนยันเพื่อปลดล็อครูป)
    if (action === "CONFIRM") {
      await prisma.detectedFace.update({
        where: { id: detectedFace.id },
        data: { matchStatus: "CONFIRMED" },
      });

      await prisma.unlockedPhoto.upsert({
        where: { userId_photoId: { userId: userId, photoId: photoId } },
        update: {},
        create: { userId: userId, photoId: photoId },
      });

      return NextResponse.json({ success: true, message: "ปลดล็อคสำเร็จ" });
    }

    // 3. กรณีผู้ใช้กด "ถอนความยินยอม" (ล็อครูปกลับไปเบลอเหมือนเดิม)
    if (action === "REVOKE") {
      await prisma.detectedFace.update({
        where: { id: detectedFace.id },
        data: { matchStatus: "REJECTED" }, // เปลี่ยนเป็น REJECTED เพื่อไม่ให้แจ้งเตือนซ้ำ
      });

      await prisma.unlockedPhoto.deleteMany({
        where: { userId: userId, photoId: photoId },
      });

      return NextResponse.json({
        success: true,
        message: "เบลอรูปภาพกลับคืนสำเร็จ",
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Confirm Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}