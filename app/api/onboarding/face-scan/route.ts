import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    const userId = session.user.id;
    const { images } = await request.json();

    if (
      !images ||
      !images.straight ||
      !images.left ||
      !images.right ||
      !images.up ||
      !images.down
    ) {
      return NextResponse.json(
        { error: "ข้อมูลรูปภาพไม่ครบ 5 มุม" },
        { status: 400 },
      );
    }

    // ลบ Vector เก่าทิ้งทั้งหมด
    await prisma.$executeRaw`DELETE FROM "UserFaceEmbedding" WHERE "userId" = ${userId}`;

    // อัปเดตข้อมูลผู้ใช้
  await prisma.user.update({
    where: { id: userId },
    data: {
      temporaryFaceImage: images.straight,
      pdpaConsent: true,
      onboardingComplete: true, // ยืนยันว่าทำครบทุกขั้นตอนในรวดเดียวแล้ว
      approvalStatus: "PENDING",
    },
  });

    // ยิง API ไปที่ FastAPI
    const aiResponse = await fetch("http://127.0.0.1:8000/extract-vectors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images: images }),
    });

    if (!aiResponse.ok) {
      return NextResponse.json(
        { error: "การประมวลผล AI หลังบ้านขัดข้อง" },
        { status: 500 },
      );
    }

    const aiData = await aiResponse.json();

    if (!aiData.vectors) {
      console.error("FastAPI Error:", aiData.error);
      return NextResponse.json(
        { error: aiData.error || "ไม่พบใบหน้าหรือสกัดข้อมูลไม่ได้" },
        { status: 400 },
      );
    }

    // วนลูปบันทึก Vector แต่ละมุมลง Database
    for (const [angle, vectorData] of Object.entries(aiData.vectors)) {
      const vectorArray = vectorData as number[];
      const embeddingString = `[${vectorArray.join(",")}]`;
      const newId = randomUUID();

      // ใช้ CAST(... AS vector) เพื่อให้รองรับ PostgreSQL หลายเวอร์ชันอย่างปลอดภัย
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" (id, "userId", angle, vector) 
        VALUES (${newId}, ${userId}, ${angle}, CAST(${embeddingString} AS vector))
      `;
    }

    // คืนค่า success: true เฉพาะเมื่อทุกอย่างข้างบนทำงานสำเร็จ 100% เท่านั้น
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Submit Face Error:", error);
    return NextResponse.json(
      { error: "เซิร์ฟเวอร์ขัดข้องขณะบันทึกข้อมูล" },
      { status: 500 },
    );
  }
}