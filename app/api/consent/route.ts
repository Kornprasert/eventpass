import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    // 1. ตรวจสอบการเข้าสู่ระบบ
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized", message: "กรุณาเข้าสู่ระบบก่อนทำรายการ" },
        { status: 401 }
      );
    }

    // 2. รับค่าที่ส่งมาจากหน้าเว็บ
    const body = await req.json();
    const { eventId, status } = body;

    // ตรวจสอบข้อมูลว่าส่งมาครบถ้วนหรือไม่
    if (!eventId || !status) {
      return NextResponse.json(
        { error: "Bad Request", message: "ข้อมูลไม่ครบถ้วน (ต้องการ eventId และ status)" },
        { status: 400 }
      );
    }

    // ตรวจสอบว่า Status ตรงกับ Enum ใน Database หรือไม่
    const validStatuses = ["PENDING", "GRANTED", "WITHDRAWN"];
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Invalid Status", message: "สถานะ Consent ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    // 3. บันทึกหรืออัปเดตข้อมูลลง Database ด้วยวิธี Upsert
    const consent = await prisma.consent.upsert({
      where: {
        // อ้างอิงจาก @@unique([userId, eventId]) ใน schema
        userId_eventId: {
          userId: session.user.id,
          eventId: eventId,
        },
      },
      update: {
        status: status, // ถ้ามีข้อมูลอยู่แล้ว ให้อัปเดตสถานะ
      },
      create: {
        userId: session.user.id,
        eventId: eventId,
        status: status, // ถ้ายังไม่เคยมี ให้สร้างใหม่
      },
    });

    return NextResponse.json(
      { 
        success: true, 
        message: "บันทึกการจัดการสิทธิ์ PDPA สำเร็จ",
        data: consent 
      },
      { status: 200 }
    );

  } catch (error: any) {
    console.error("Consent API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", message: "เกิดข้อผิดพลาดที่เซิร์ฟเวอร์" },
      { status: 500 }
    );
  }
}