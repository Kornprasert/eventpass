// ไฟล์: app/api/auth/verify-invite/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// POST: ตรวจสอบความถูกต้องของรหัสเชิญก่อนอนุญาตให้สมัคร
export async function POST(request: Request) {
  try {
    const { code, email, studentId } = await request.json();

    if (!code || !email || !studentId) {
      return NextResponse.json(
        { error: "กรุณากรอกรหัสเชิญ อีเมล และรหัสประจำตัวให้ครบถ้วน" },
        { status: 400 }
      );
    }

    // 1. ค้นหารหัสเชิญในฐานข้อมูล
    const invite = await prisma.inviteCode.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!invite) {
      return NextResponse.json(
        { error: "ไม่พบรหัสเชิญนี้ในระบบ กรุณาตรวจสอบอีกครั้ง" },
        { status: 400 }
      );
    }

    // 2. ตรวจสอบว่ารหัสถูกใช้งานไปหรือยัง
    if (invite.isUsed) {
      return NextResponse.json(
        { error: "รหัสเชิญนี้ถูกใช้งานไปแล้ว" },
        { status: 400 }
      );
    }

    // 3. ตรวจสอบวันหมดอายุ
    if (new Date() > invite.expiresAt) {
      return NextResponse.json(
        { error: "รหัสเชิญนี้หมดอายุแล้ว กรุณาติดต่อผู้ดูแลระบบเพื่อขอรหัสใหม่" },
        { status: 400 }
      );
    }

    // 4. ตรวจสอบว่าอีเมลที่กรอก ตรงกับอีเมลที่ Admin ออกรหัสให้หรือไม่
    if (invite.email.toLowerCase() !== email.trim().toLowerCase()) {
      return NextResponse.json(
        { error: "อีเมลที่กรอกไม่ตรงกับอีเมลที่ผูกไว้กับรหัสเชิญนี้" },
        { status: 400 }
      );
    }

    // 5. ตรวจสอบว่ารหัสประจำตัวนิสิตซ้ำกับคนอื่นในระบบหรือไม่
    const existingStudent = await prisma.user.findUnique({
      where: { studentId: studentId.trim() },
    });

    if (existingStudent) {
      return NextResponse.json(
        { error: "รหัสประจำตัวนิสิตนี้ถูกลงทะเบียนในระบบแล้ว" },
        { status: 400 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error) {
    console.error("Verify Invite Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการตรวจสอบรหัสเชิญ" },
      { status: 500 }
    );
  }
}

// PUT: มาร์กสถานะว่ารหัสเชิญถูกใช้แล้ว (เรียกหลัง signUp สำเร็จ)
export async function PUT(request: Request) {
  try {
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json({ error: "ไม่ระบุรหัสเชิญ" }, { status: 400 });
    }

    await prisma.inviteCode.update({
      where: { code: code.trim().toUpperCase() },
      data: { isUsed: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Mark Invite Used Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตสถานะรหัสเชิญได้" },
      { status: 500 }
    );
  }
}