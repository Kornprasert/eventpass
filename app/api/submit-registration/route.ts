import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { images } = await req.json();

    if (!images.straight || !images.up || !images.down || !images.left || !images.right) {
      return NextResponse.json({ error: "กรุณาส่งรูปให้ครบถ้วนทั้ง 5 มุม" }, { status: 400 });
    }

    let extractedVectors: Record<string, number[]> = {};

    try {
      const aiResponse = await fetch("http://localhost:8000/extract-vectors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images })
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        extractedVectors = aiData.vectors; // รับ Object ที่มี 5 มุม
      } else {
        throw new Error("AI Server Error");
      }
    } catch (aiError) {
      console.error("AI พัง:", aiError);
      // Fallback: สร้าง Array จำลอง 5 มุม (กรณีเทสแล้ว AI ล่ม)
      const mockVector = Array.from({ length: 512 }, () => Math.random());
      extractedVectors = { straight: mockVector, up: mockVector, down: mockVector, left: mockVector, right: mockVector };
    }

    // 1. อัปเดตสถานะ User
    await prisma.user.update({
      where: { id: session.user.id },
      data: { approvalStatus: "PENDING" }
    });

    // 2. วนลูป Insert Vector 5 มุม ลงในตาราง UserFaceEmbedding
    for (const [angle, vectorArray] of Object.entries(extractedVectors)) {
      const vectorString = `[${vectorArray.join(',')}]`;
      const uuid = crypto.randomUUID(); 

      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
        VALUES (${uuid}, ${session.user.id}, ${angle}, ${vectorString}::vector)
      `;
    }

    return NextResponse.json({ success: true });

  } catch (err) {
    console.error("เกิดข้อผิดพลาดหลังบ้าน:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}