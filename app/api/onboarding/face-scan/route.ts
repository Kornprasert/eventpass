import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function POST(request: Request) {
  try {
    // 1. ตรวจสอบว่าล็อกอินอยู่หรือไม่
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) {
      return NextResponse.json({ error: "ไม่ได้เข้าสู่ระบบ" }, { status: 401 });
    }

    // 2. รับข้อมูลรูปภาพ (Base64) ที่ส่งมาจากหน้าเว็บ
    const { faceImage } = await request.json();

    if (!faceImage) {
      return NextResponse.json({ error: "ไม่พบข้อมูลรูปภาพ" }, { status: 400 });
    }

    // 3. อัปเดตข้อมูลผู้ใช้ลง Database
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        // บันทึกรูปภาพชั่วคราว (เช็คว่าใน schema.prisma คุณใช้ชื่อฟิลด์ว่า image หรือ temporaryFaceImage)
        image: faceImage,

        // **หัวใจสำคัญ:** เปลี่ยนสถานะเป็น PENDING เพื่อให้เด้งไปหา Admin
        approvalStatus: "PENDING",
      },
    });

    // หมายเหตุ: ในขั้นตอนนี้ คุณสามารถเลือกยิง fetch() เอา faceImage ส่งไปหา FastAPI
    // เพื่อประมวลผล Face Vector เตรียมไว้เลยก็ได้ หรือจะรอให้ Admin กด Approve ก่อนค่อยส่งไปก็ได้ครับ

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Submit Face Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}