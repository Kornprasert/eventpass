import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized", message: "กรุณาเข้าสู่ระบบก่อนทำรายการ" },
        { status: 401 },
      );
    }

    const body = await req.json();
    const { consent } = body;

    if (consent !== true) {
      return NextResponse.json(
        { error: "Bad Request", message: "ข้อมูลไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    // บันทึกสถานะ PDPA ส่วนกลางลงในตาราง User
    await prisma.user.update({
      where: { id: session.user.id },
      data: { pdpaConsent: true },
    });

    return NextResponse.json(
      { success: true, message: "บันทึกการยอมรับ PDPA สำเร็จ" },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Consent API Error:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        message: "เกิดข้อผิดพลาดที่เซิร์ฟเวอร์",
      },
      { status: 500 },
    );
  }
}