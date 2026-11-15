// ไฟล์: app/api/submit-registration/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { registrationData, images } = body;

    if (!images || Object.keys(images).length < 5) {
      return NextResponse.json(
        { error: "กรุณาถ่ายภาพใบหน้าให้ครบทั้ง 5 มุม" },
        { status: 400 },
      );
    }

    // 1. ส่งรูปทั้ง 5 มุมไปให้ FastAPI สกัดเวกเตอร์ 512 มิติก่อนเสมอ
    const fastApiResponse = await fetch(
      "http://127.0.0.1:8000/extract-vectors",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      },
    );

    const aiData = await fastApiResponse.json();

    if (
      !fastApiResponse.ok ||
      aiData.error ||
      !aiData.vectors ||
      Object.keys(aiData.vectors).length < 5
    ) {
      return NextResponse.json(
        {
          error:
            aiData.error ||
            "AI ตรวจพบใบหน้าไม่ครบทั้ง 5 มุม กรุณาถ่ายใหม่ในที่ที่มีแสงสว่างเพียงพอ",
        },
        { status: 400 },
      );
    }

    const vectors = aiData.vectors;

    // 2. ตรวจสอบว่าเป็นการสแกนหน้าใหม่ของ "สมาชิกเดิมที่ล็อกอินอยู่แล้ว" หรือไม่
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (session?.user && !registrationData) {
      const existingUserId = session.user.id;

      await prisma.userFaceEmbedding.deleteMany({
        where: { userId: existingUserId },
      });

      for (const [angle, embedding] of Object.entries(vectors)) {
        const vectorString = `[${(embedding as number[]).join(",")}]`;
        await prisma.$executeRaw`
          INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
          VALUES (gen_random_uuid()::text, ${existingUserId}, ${angle}, ${vectorString}::vector)
        `;
      }

      await prisma.user.update({
        where: { id: existingUserId },
        data: {
          pdpaConsent: true,
          onboardingComplete: true,
          approvalStatus: "APPROVED",
          temporaryFaceImage: JSON.stringify(images),
        },
      });

      return NextResponse.json({
        success: true,
        message: "อัปเดตข้อมูลใบหน้า 5 มุมสำเร็จ",
      });
    }

    // 3. กรณี "ผู้สมัครใหม่แบบ All-or-Nothing" (ยังไม่ได้สร้าง User จนกว่าจะสแกนหน้าผ่าน)
    if (!registrationData) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลการลงทะเบียน กรุณาเริ่มสมัครใหม่" },
        { status: 400 },
      );
    }

    const { inviteCode, name, studentId, email, password, pdpaAccepted } =
      registrationData;

    if (!pdpaAccepted) {
      return NextResponse.json(
        { error: "กรุณายอมรับเงื่อนไข PDPA ก่อนทำรายการ" },
        { status: 400 },
      );
    }

    const cleanCode = (inviteCode || "").trim().toUpperCase();
    const cleanEmail = (email || "").trim().toLowerCase();

    const invite = await prisma.inviteCode.findUnique({
      where: { code: cleanCode },
    });

    if (!invite || invite.isUsed || new Date() > invite.expiresAt) {
      return NextResponse.json(
        { error: "รหัสเชิญไม่ถูกต้อง ถูกใช้ไปแล้ว หรือหมดอายุ" },
        { status: 400 },
      );
    }

    const signUpResult = await auth.api.signUpEmail({
      body: {
        email: cleanEmail,
        password,
        name: name.trim(),
        studentId: studentId.trim(),
      },
    });

    if (!signUpResult || !signUpResult.user) {
      return NextResponse.json(
        { error: "ไม่สามารถสร้างบัญชีผู้ใช้งานได้" },
        { status: 500 },
      );
    }

    const newUserId = signUpResult.user.id;

    for (const [angle, embedding] of Object.entries(vectors)) {
      const vectorString = `[${(embedding as number[]).join(",")}]`;
      await prisma.$executeRaw`
        INSERT INTO "UserFaceEmbedding" ("id", "userId", "angle", "vector")
        VALUES (gen_random_uuid()::text, ${newUserId}, ${angle}, ${vectorString}::vector)
      `;
    }

    await prisma.user.update({
      where: { id: newUserId },
      data: {
        emailVerified: true,
        pdpaConsent: true,
        onboardingComplete: true,
        approvalStatus: "APPROVED",
        role: "member",
        temporaryFaceImage: JSON.stringify(images),
      },
    });

    await prisma.inviteCode.delete({
      where: { id: invite.id },
    });

    return NextResponse.json({
      success: true,
      message: "สมัครสมาชิกและบันทึกข้อมูลใบหน้าสำเร็จครบทุกขั้นตอน",
    });
  } catch (error) {
    console.error("Submit Registration Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ในการบันทึกข้อมูล" },
      { status: 500 },
    );
  }
}
