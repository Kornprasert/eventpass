// ไฟล์: app/api/submit-registration/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบการล็อกอิน และดึง ID ผู้ใช้จริง
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "กรุณาล็อกอินก่อนทำรายการ" },
        { status: 401 },
      );
    }
    const userId = session.user.id;

    // 2. รับ Base64 ทั้ง 5 รูปจากหน้า Face Scan
    const { images } = await request.json();

    if (!images || Object.keys(images).length < 5) {
      return NextResponse.json(
        { error: "กรุณาถ่ายภาพใบหน้าให้ครบทั้ง 5 มุม" },
        { status: 400 },
      );
    }

    // 3. ส่งไปให้ FastAPI สกัดค่า Vector 512 มิติ
    const fastApiResponse = await fetch(
      "http://127.0.0.1:8000/extract-vectors",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      },
    );

    const aiData = await fastApiResponse.json();

    if (!fastApiResponse.ok || aiData.error) {
      return NextResponse.json(
        {
          error:
            aiData.error || "AI ไม่สามารถสกัดใบหน้าได้ กรุณาถ่ายใหม่ให้ชัดเจน",
        },
        { status: 400 },
      );
    }

    const vectors = aiData.vectors;

    // 4. ลบข้อมูล Face Vector เดิมออก (กรณีผู้ใช้เคยถ่ายค้างไว้)
    await prisma.userFaceEmbedding.deleteMany({
      where: { userId: userId },
    });

    // 5. บันทึก Vector ทั้ง 5 มุมลงตาราง UserFaceEmbedding (pgvector)
    for (const [angle, embedding] of Object.entries(vectors)) {
      const vectorString = `[${(embedding as number[]).join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
        VALUES (gen_random_uuid()::text, ${userId}, ${angle}, ${vectorString}::vector)
      `;
    }

    // 6. อัปเดตสถานะผู้ใช้เป็น PENDING (รอ Admin อนุมัติ) และเก็บภาพอ้างอิง
    await prisma.user.update({
      where: { id: userId },
      data: {
        approvalStatus: "PENDING",
        onboardingComplete: true,
        // เก็บ JSON ของทั้ง 5 มุมลงในฟิลด์ temporaryFaceImage เพื่อให้หน้า Admin ดึงไปโชว์ได้ครบ 5 รูป
        temporaryFaceImage: JSON.stringify(images),
      },
    });

    return NextResponse.json({
      success: true,
      message: "บันทึกข้อมูลใบหน้าสำเร็จ รอผู้ดูแลระบบตรวจสอบและอนุมัติบัญชี",
    });
  } catch (error) {
    console.error("Submit Registration Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" },
      { status: 500 },
    );
  }
}
