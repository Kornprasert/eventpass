import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    const userId = session?.user?.id;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        photos: {
          orderBy: { createdAt: "desc" },
          include: { faces: true },
        },
        members: true, // [เพิ่ม] ดึงรายชื่อสมาชิกของกิจกรรมนี้มาตรวจสอบ
      },
    });

    if (!event)
      return NextResponse.json(
        { error: "ไม่พบข้อมูลกิจกรรม" },
        { status: 404 },
      );

    // --- [เพิ่ม] ระบบล็อคการเข้าถึงสำหรับกิจกรรมปิด (Private Event) ---
    if (!event.isPublic) {
      if (!userId) {
        return NextResponse.json(
          { error: "กรุณาเข้าสู่ระบบเพื่อดูกิจกรรมนี้" },
          { status: 401 },
        );
      }

      const isOwner = event.adminId === userId;
      const isMember = event.members.some((member) => member.userId === userId);

      if (!isOwner && !isMember) {
        return NextResponse.json(
          {
            error:
              "คุณไม่มีสิทธิ์เข้าถึงแกลเลอรีกิจกรรมนี้ (เฉพาะสมาชิกที่ได้รับอนุญาตเท่านั้น)",
          },
          { status: 403 },
        );
      }
    }
    // -----------------------------------------------------------

    const formattedPhotos = event.photos.map((photo) => {
      const myDetectedFaces = userId
        ? photo.faces.filter((f) => f.matchedUserId === userId)
        : [];
      const isPendingMyConfirmation = myDetectedFaces.some(
        (f) => f.matchStatus === "PENDING_USER" || f.matchStatus === "REJECTED",
      );
      const isUnlockedByMe = myDetectedFaces.some(
        (f) => f.matchStatus === "CONFIRMED",
      );

      return {
        id: photo.id,
        url: photo.url,
        blurredUrl: photo.blurredUrl,
        thumbnailUrl: photo.thumbnailUrl,
        isUnlocked: isUnlockedByMe,
        isPendingMyConfirmation: isPendingMyConfirmation,
        myFaces: myDetectedFaces.map((f) => ({
          id: f.id,
          x: f.bboxX,
          y: f.bboxY,
          w: f.bboxWidth,
          h: f.bboxHeight,
        })),
      };
    });

    const { members, ...eventDataToSend } = event;

    return NextResponse.json({ ...eventDataToSend, photos: formattedPhotos });
  } catch (error) {
    console.error("Fetch Event Error:", error);
    return NextResponse.json({ error: "เซิร์ฟเวอร์ขัดข้อง" }, { status: 500 });
  }
}