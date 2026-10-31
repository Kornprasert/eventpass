import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { auth } from "@/lib/auth"; // นำเข้า auth จาก Better Auth
import { headers } from "next/headers";

const prisma = new PrismaClient();
const MATCH_THRESHOLD = 0.55; 

export async function POST(request: Request, { params }: { params: { eventId: string } }) {
  try {
    // 1. ดึง Session จาก Headers ของ Request
    const session = await auth.api.getSession({
      headers: await headers(), // ต้องใช้ await headers() ใน Next.js 15
    });

    // 2. ถ้าไม่ได้ล็อกอิน ให้เตะออกทันที
    if (!session || !session.user) {
      return NextResponse.json(
        { error: "กรุณาล็อกอินก่อนทำรายการ" },
        { status: 401 },
      );
    }

    const userId = session.user.id; // ดึง ID จริงจากระบบ Better Auth

    // 3. เริ่มค้นหา Face Vectors ด้วย userId จริง
    const userEmbeddings = await prisma.userFaceEmbedding.findMany({
      where: { userId: userId },
    });

    // ... (โค้ดลูปค้นหา pgvector และอัปเดตสถานะ PENDING_ADMIN เหมือนเดิม) ...
  } catch (error) {
    console.error("Search Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}