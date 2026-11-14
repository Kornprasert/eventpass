// ไฟล์: app/api/admin/events/[eventId]/attendance/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  try {
    const { eventId } = await params;
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. ดึงรายชื่อผู้มีสิทธิ์เข้าร่วมทั้งหมดในงานนี้ (EventMember)
    const eventMembers = await prisma.eventMember.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            studentId: true,
            _count: { select: { faceEmbeddings: true } },
          },
        },
      },
    });

    // 2. ดึงใบหน้าที่ตรวจพบทั้งหมดในรูปภาพของงานนี้ (DetectedFace)
    const detectedFaces = await prisma.detectedFace.findMany({
      where: {
        photo: {
          eventId,
          status: "COMPLETED",
        },
      },
      include: {
        matchedUser: {
          select: { id: true, name: true, email: true, studentId: true },
        },
        photo: {
          select: { id: true, url: true, blurredUrl: true },
        },
      },
    });

    // จัดกลุ่ม Location (พิกัดใบหน้า) ตาม Label (userId)
    // โครงสร้าง: Map<userId, Array<Location>>
    const locationsByUserId = new Map<
      string,
      Array<{
        faceId: string;
        photoId: string;
        photoUrl: string;
        bboxX: number;
        bboxY: number;
        bboxWidth: number;
        bboxHeight: number;
      }>
    >();

    // เก็บใบหน้าที่ไม่ตรงกับใครในระบบเลย (Unknown Walk-ins)
    const unknownLocations: Array<{
      faceId: string;
      photoId: string;
      photoUrl: string;
      bboxX: number;
      bboxY: number;
      bboxWidth: number;
      bboxHeight: number;
    }> = [];

    for (const face of detectedFaces) {
      const locData = {
        faceId: face.id,
        photoId: face.photoId,
        photoUrl: face.photo.blurredUrl || face.photo.url,
        bboxX: face.bboxX,
        bboxY: face.bboxY,
        bboxWidth: face.bboxWidth,
        bboxHeight: face.bboxHeight,
      };

      if (face.matchedUserId) {
        const list = locationsByUserId.get(face.matchedUserId) || [];
        list.push(locData);
        locationsByUserId.set(face.matchedUserId, list);
      } else {
        unknownLocations.push(locData);
      }
    }

    const memberUserIds = new Set<string>();

    // กลุ่มที่ 1: มีรายชื่อ และ มาเข้าร่วม
    const group1_RegisteredAttended: any[] = [];
    // กลุ่มที่ 2: มีรายชื่อ แต่ ไม่มาเข้าร่วม
    const group2_RegisteredAbsent: any[] = [];

    for (const member of eventMembers) {
      if (member.userId && member.user) {
        memberUserIds.add(member.userId);
        const userLocations = locationsByUserId.get(member.userId) || [];

        if (userLocations.length > 0) {
          // พบใบหน้าในงาน -> อยู่กลุ่มที่ 1
          group1_RegisteredAttended.push({
            labelId: member.user.id,
            name: member.user.name,
            studentId: member.user.studentId || member.studentId,
            email: member.user.email,
            locationCount: userLocations.length, // 1 Label มีกี่ Location
            locations: userLocations,
          });
        } else {
          // ไม่พบใบหน้าในงานเลย -> อยู่กลุ่มที่ 2
          group2_RegisteredAbsent.push({
            labelId: member.user.id,
            name: member.user.name,
            studentId: member.user.studentId || member.studentId,
            email: member.user.email,
            hasScannedFace: member.user._count.faceEmbeddings > 0,
            locationCount: 0,
          });
        }
      } else {
        // กรณี Import รายชื่อจาก Excel มาแล้ว แต่เจ้าตัวยังไม่เคยสมัครสมาชิกเว็บเลย
        group2_RegisteredAbsent.push({
          labelId: `unregistered-${member.id}`,
          name: "ยังไม่สมัครสมาชิกในระบบ",
          studentId: member.studentId || "-",
          email: member.email || "-",
          hasScannedFace: false,
          locationCount: 0,
        });
      }
    }

    // กลุ่มที่ 3: ไม่มีรายชื่อในงานนี้ แต่มาปรากฏใบหน้าในงาน (Walk-in / Unregistered)
    const group3_UnregisteredAttended: any[] = [];

    // 3.1 คนที่มีบัญชีในเว็บ (AI รู้ชื่อ) แต่ไม่ได้มีชื่ออยู่ใน EventMember ของงานนี้
    for (const [matchedUserId, locs] of locationsByUserId.entries()) {
      if (!memberUserIds.has(matchedUserId)) {
        const sampleFace = detectedFaces.find(
          (f) => f.matchedUserId === matchedUserId
        );
        group3_UnregisteredAttended.push({
          labelId: matchedUserId,
          type: "KNOWN_USER_NOT_IN_EVENT",
          name: sampleFace?.matchedUser?.name || "ผู้ใช้ในระบบ (นอกรายชื่อ)",
          studentId: sampleFace?.matchedUser?.studentId || "-",
          email: sampleFace?.matchedUser?.email || "-",
          locationCount: locs.length,
          locations: locs,
        });
      }
    }

    return NextResponse.json({
      summary: {
        registeredAttendedCount: group1_RegisteredAttended.length,
        registeredAbsentCount: group2_RegisteredAbsent.length,
        unregisteredKnownUserCount: group3_UnregisteredAttended.length,
        unknownFaceLocationsCount: unknownLocations.length,
      },
      group1_RegisteredAttended,
      group2_RegisteredAbsent,
      group3_UnregisteredAttended,
      unknownLocations,
    });
  } catch (error) {
    console.error("Attendance Check Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถดึงข้อมูลผู้เข้าร่วมได้" },
      { status: 500 }
    );
  }
}