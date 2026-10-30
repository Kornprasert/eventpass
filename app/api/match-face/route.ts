import { NextResponse } from "next/server";
// อย่าลืม import prisma จากไฟล์ที่คุณตั้งค่าไว้ เช่น "@/lib/prisma"
import { prisma } from "@/lib/prisma"; 

export async function POST(req: Request) {
  try {
    // 1. รับค่าเวกเตอร์ 512 มิติ ที่ส่งเข้ามา
    const body = await req.json();
    const { vectorData, userId } = body; 

    const threshold = 0.4;
    // แปลง Array ให้เป็นรูปแบบ String ที่ pgvector อ่านเข้าใจ
    const vectorString = `[${vectorData.join(",")}]`; 

    // 2. ค้นหาด้วย Cosine Similarity (<=>) ผ่าน Raw SQL
    const matchedFaces = await prisma.$queryRaw`
      SELECT "id", "photoId"
      FROM "DetectedFace"
      WHERE "embedding" <=> ${vectorString}::vector < ${threshold}
    `;

    // 3. (นำโค้ด Loop สร้าง Notification มาใส่ตรงนี้) ...

    return NextResponse.json({ success: true, matches: matchedFaces });

  } catch (error) {
    return NextResponse.json({ error: "Failed to match faces" }, { status: 500 });
  }
}