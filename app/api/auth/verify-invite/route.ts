// ไฟล์: app/api/auth/verify-invite/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// POST: ตรวจสอบรหัสเชิญ + เช็กอีเมล/รหัสนิสิตซ้ำ + สร้างและส่ง OTP 6 หลัก (ยังไม่สร้าง User!)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, code, email, studentId, otp } = body;

    const cleanCode = (code || "").trim().toUpperCase();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanStudentId = (studentId || "").trim();

    // กรณีที่ 2: ยืนยันรหัส OTP 6 หลัก (Step 2)
    if (action === "VERIFY_OTP") {
      if (!cleanEmail || !otp) {
        return NextResponse.json(
          { error: "ข้อมูลไม่ครบถ้วน" },
          { status: 400 },
        );
      }

      const tokenRecord = await prisma.verificationToken.findUnique({
        where: {
          email_otp: {
            email: cleanEmail,
            otp: otp.trim(),
          },
        },
      });

      if (!tokenRecord) {
        return NextResponse.json(
          { error: "รหัส OTP ไม่ถูกต้อง" },
          { status: 400 },
        );
      }

      if (new Date() > tokenRecord.expiresAt) {
        await prisma.verificationToken.delete({
          where: { id: tokenRecord.id },
        });
        return NextResponse.json(
          { error: "รหัส OTP หมดอายุแล้ว กรุณากดขอรหัสใหม่" },
          { status: 400 },
        );
      }

      // ลบ OTP ที่ใช้แล้วทิ้ง
      await prisma.verificationToken.delete({
        where: { id: tokenRecord.id },
      });

      return NextResponse.json({
        success: true,
        message: "ยืนยันรหัส OTP สำเร็จ",
      });
    }

    // กรณีที่ 1: ตรวจสอบรหัสเชิญและส่ง OTP (Step 1)
    if (!cleanCode || !cleanEmail || !cleanStudentId) {
      return NextResponse.json(
        { error: "กรุณากรอกรหัสเชิญ อีเมล และรหัสนิสิตให้ครบถ้วน" },
        { status: 400 },
      );
    }

    // 1. เช็กว่ารหัสเชิญมีอยู่จริง ยังไม่ถูกใช้ และยังไม่หมดอายุ
    const invite = await prisma.inviteCode.findUnique({
      where: { code: cleanCode },
    });

    if (!invite) {
      return NextResponse.json(
        { error: "ไม่พบรหัสเชิญนี้ในระบบ" },
        { status: 404 },
      );
    }

    if (invite.isUsed) {
      return NextResponse.json(
        { error: "รหัสเชิญนี้ถูกใช้งานไปแล้ว" },
        { status: 400 }
      );
    }

    if (new Date() > invite.expiresAt) {
      return NextResponse.json(
        { error: "รหัสเชิญนี้หมดอายุแล้ว กรุณาติดต่อผู้ดูแลระบบ" },
        { status: 400 },
      );
    }

    if (invite.email.toLowerCase() !== cleanEmail) {
      return NextResponse.json(
        { error: "อีเมลไม่ตรงกับที่ลงทะเบียนไว้กับรหัสเชิญนี้" },
        { status: 400 },
      );
    }

    // 2. เช็กว่ามีอีเมลหรือรหัสนิสิตนี้ในตาราง User แล้วหรือยัง
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, { studentId: cleanStudentId }],
      },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "อีเมลหรือรหัสประจำตัวนิสิตนี้ถูกใช้งานในระบบแล้ว" },
        { status: 400 },
      );
    }

    // 3. สร้างรหัส OTP 6 หลัก เก็บลงตาราง VerificationToken (อายุ 10 นาที)
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.verificationToken.deleteMany({
      where: { email: cleanEmail },
    });

    await prisma.verificationToken.create({
      data: {
        email: cleanEmail,
        otp: generatedOtp,
        expiresAt,
      },
    });

    // แสดง OTP ใน Terminal เสมอเผื่อทดสอบบนเครื่องตัวเอง
    console.log("==========================================");
    console.log(`📧 [REGISTER OTP] สำหรับ ${cleanEmail}: ${generatedOtp}`);
    console.log("==========================================");

    // ส่งอีเมลจริงผ่าน Resend (ถ้าตั้งค่า RESEND_API_KEY ไว้ใน .env)
    if (resend) {
      try {
        await resend.emails.send({
          from: process.env.EMAIL_FROM || "onboarding@resend.dev",
          to: cleanEmail,
          subject: "รหัสยืนยันตัวตน (OTP) สำหรับสมัครสมาชิก EventPass",
          html: `
            <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px;">
              <h2 style="color: #1d4ed8; margin-top: 0;">ยืนยันการสมัครสมาชิก EventPass</h2>
              <p>รหัส OTP 6 หลักของคุณคือ:</p>
              <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #111827; background: #f3f4f6; padding: 16px; text-align: center; border-radius: 8px; margin: 16px 0;">
                ${generatedOtp}
              </div>
              <p style="color: #6b7280; font-size: 13px;">รหัสนี้มีอายุการใช้งาน 10 นาที</p>
            </div>
          `,
        });
      } catch (emailErr) {
        console.warn(
          "Resend email warning (ดูรหัส OTP ได้ใน Terminal):",
          emailErr,
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "ตรวจสอบรหัสเชิญสำเร็จ และส่งรหัส OTP แล้ว",
    });
  } catch (error) {
    console.error("Verify Invite Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการตรวจสอบข้อมูล" },
      { status: 500 },
    );
  }
}