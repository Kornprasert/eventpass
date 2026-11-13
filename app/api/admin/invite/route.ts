// ไฟล์: app/api/admin/invite/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { Resend } from "resend";
import crypto from "crypto";

const resend = new Resend(process.env.RESEND_API_KEY);

// [เพิ่มใหม่] GET: ดึงรายการรหัสเชิญทั้งหมดมาแสดงในหน้า Admin
export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const invites = await prisma.inviteCode.findMany({
      orderBy: { createdAt: "desc" },
      take: 50, // ดึง 50 รายการล่าสุด
    });

    return NextResponse.json({ invites });
  } catch (error) {
    console.error("Fetch Invites Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลรหัสเชิญได้" },
      { status: 500 }
    );
  }
}

// POST: สร้างรหัสเชิญใหม่และส่งทางอีเมล
export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || session.user.role !== "admin") {
      return NextResponse.json(
        { error: "เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่สร้างรหัสเชิญได้" },
        { status: 403 }
      );
    }

    const { email } = await request.json();
    if (!email) {
      return NextResponse.json(
        { error: "กรุณาระบุอีเมลผู้รับ" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // ตรวจสอบว่าอีเมลนี้สมัครสมาชิกไปเรียบร้อยแล้วหรือยัง
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "อีเมลนี้มีบัญชีผู้ใช้งานในระบบอยู่แล้ว" },
        { status: 400 }
      );
    }

    // สุ่มรหัสเชิญรูปแบบ EVT-XXXXXX
    const randomHex = crypto.randomBytes(3).toString("hex").toUpperCase();
    const code = `EVT-${randomHex}`;

    // กำหนดวันหมดอายุ 48 ชั่วโมง
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const invite = await prisma.inviteCode.create({
      data: {
        code,
        email: normalizedEmail,
        adminId: session.user.id,
        expiresAt,
      },
    });

    console.log(
      `[INVITE SYSTEM] ส่งรหัสเชิญไปที่: ${normalizedEmail} | รหัสคือ: ${code} 🟢`
    );

    try {
      await resend.emails.send({
        from: "onboarding@resend.dev",
        to: normalizedEmail,
        subject: "รหัสเชิญสำหรับลงทะเบียนเข้าใช้งานระบบ EventPass",
        html: `
          <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 12px;">
            <h2 style="color: #1e40af;">ยินดีต้อนรับสู่ระบบ EventPass</h2>
            <p>ผู้ดูแลระบบได้ส่งรหัสเชิญสำหรับการสมัครสมาชิกให้กับอีเมล <strong>${normalizedEmail}</strong></p>
            <p>รหัสเชิญ (Invite Code) ของคุณคือ:</p>
            <div style="font-size: 24px; font-weight: bold; letter-spacing: 3px; padding: 12px 20px; background: #eff6ff; color: #1d4ed8; display: inline-block; border-radius: 8px; margin: 10px 0;">
              ${code}
            </div>
            <p style="color: #6b7280; font-size: 13px;">*รหัสนี้ใช้ได้เฉพาะกับอีเมลนี้เท่านั้น และมีอายุการใช้งาน 48 ชั่วโมง</p>
          </div>
        `,
      });
    } catch (emailErr) {
      console.error("[Invite Email Error]:", emailErr);
    }

    return NextResponse.json({
      success: true,
      invite,
    });
  } catch (error) {
    console.error("Create Invite Error:", error);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการสร้างรหัสเชิญ" },
      { status: 500 }
    );
  }
}