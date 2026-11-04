import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    const { detectedFaceId } = await request.json();

    // ตรวจสอบว่าเป็นใบหน้าของ User คนนี้จริงๆ
    const face = await prisma.detectedFace.findUnique({
      where: { id: detectedFaceId },
    });

    if (!face || face.userId !== session.user.id) {
      return NextResponse.json(
        { error: "คุณมีสิทธิ์ปลดเบลอเฉพาะใบหน้าของตนเองเท่านั้น" },
        { status: 403 },
      );
    }

    await prisma.detectedFace.update({
      where: { id: detectedFaceId },
      data: { isUnlocked: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Confirm Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}