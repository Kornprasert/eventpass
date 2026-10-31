import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth"; 
import { headers } from "next/headers";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    // 1. ยืนยันตัวตนผู้ใช้
    const session = await auth.api.getSession({
      headers: await headers()
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    // 2. รับข้อมูล Base64 ทั้ง 5 มุมจากหน้าเว็บ
    const { images } = await request.json();

    if (Object.keys(images).length < 5) {
      return NextResponse.json({ error: "กรุณาอัปโหลดรูปภาพให้ครบทั้ง 5 มุม" }, { status: 400 });
    }

    // 3. ส่งรูปไปให้ FastAPI สกัด Vector
    const fastApiResponse = await fetch("http://127.0.0.1:8000/extract-vectors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images })
    });

    const aiData = await fastApiResponse.json();

    if (!fastApiResponse.ok || aiData.error) {
      return NextResponse.json({ error: aiData.error || "AI ไม่สามารถสกัดใบหน้าได้ กรุณาถ่ายใหม่ให้ชัดเจน" }, { status: 400 });
    }

    const vectors = aiData.vectors; // จะได้ข้อมูลหน้าตา { straight: [...], left: [...], ... }

    // 4. ลบข้อมูลใบหน้าเดิมออก (กรณีที่ผู้ใช้เคยกดลงทะเบียนมาแล้วและต้องการอัปเดตหน้าใหม่)
    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId }
    });

    // 5. บันทึก Vector ทั้ง 5 มุมลง Database ด้วย Raw SQL (รองรับ pgvector)
    for (const [angle, embedding] of Object.entries(vectors)) {
      const vectorString = `[${(embedding as number[]).join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector", "createdAt")
        VALUES (gen_random_uuid()::text, ${userId}, ${angle}, ${vectorString}::vector, NOW())
      `;
    }

    // 6. อัปเดตสถานะผู้ใช้ว่าพร้อมใช้งานระบบค้นหาแล้ว (สมมติให้เปลี่ยนจาก PENDING เป็น APPROVED)
    await prisma.user.update({
      where: { id: userId },
      data: { approvalStatus: "APPROVED" }
    });

    return NextResponse.json({ success: true, message: "ลงทะเบียนใบหน้าสำเร็จ!" });

  } catch (error) {
    console.error("Face Onboarding Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}