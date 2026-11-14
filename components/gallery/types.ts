// ไฟล์: components/gallery/types.ts

export type DetectedFace = {
  id: string;
  matchedUserId: string | null;
  userId?: string | null;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
  boxX?: number;
  boxY?: number;
  boxWidth?: number;
  boxHeight?: number;
  isUnlocked: boolean;
  matchStatus?: string;
  matchedUser?: {
    id: string;
    name: string;
    email: string;
    studentId: string | null;
  } | null;
};

export type EventPhoto = {
  id: string;
  url: string;
  originalUrl?: string;
  blurredUrl: string | null;
  isPublished: boolean;
  isDuplicate?: boolean;
  approvalStatus?: string;
  status: string;
  uploadedBy?: {
    id: string;
    name: string;
    email?: string;
    studentId?: string | null;
  } | null;
  faces: DetectedFace[];
};

export type LayerState = {
  greenRegistered: boolean;
  orangeWalkIn: boolean;
  redUnknown: boolean;
};

// ฟังก์ชันคำนวณพิกัดกรอบใบหน้าเป็น % (0-100) รองรับทั้งพิกัดแบบพิกเซลและเปอร์เซ็นต์
export function getFaceBoxPercent(
  dim: { w: number; h: number } | undefined,
  face: DetectedFace
) {
  let x = Number(face.bboxX ?? face.boxX ?? 0);
  let y = Number(face.bboxY ?? face.boxY ?? 0);
  let w = Number(face.bboxWidth ?? face.boxWidth ?? 0);
  let h = Number(face.bboxHeight ?? face.boxHeight ?? 0);

  if (x > 100 || y > 100 || w > 100 || h > 100) {
    if (dim && dim.w > 0 && dim.h > 0) {
      x = (x / dim.w) * 100;
      y = (y / dim.h) * 100;
      w = (w / dim.w) * 100;
      h = (h / dim.h) * 100;
    }
  } else if (x <= 1 && y <= 1 && w <= 1 && h <= 1 && (w > 0 || h > 0)) {
    x *= 100;
    y *= 100;
    w *= 100;
    h *= 100;
  }

  return {
    left: Math.max(0, Math.min(100, x)),
    top: Math.max(0, Math.min(100, y)),
    width: Math.max(0, Math.min(100 - x, w)),
    height: Math.max(0, Math.min(100 - y, h)),
  };
}

// ฟังก์ชันจำแนกสีกรอบใบหน้าตามสถานะการมีรายชื่อในกิจกรรม (เขียว / ส้ม / แดง)
export function getFaceLayerCategory(
  face: DetectedFace,
  memberUserIds: Set<string>
): "GREEN" | "ORANGE" | "RED" {
  const ownerId = face.matchedUserId ?? face.userId;
  if (!ownerId) {
    return "RED"; // คนนอกที่ไม่มีข้อมูลในระบบ (Unknown)
  }
  if (memberUserIds.has(ownerId)) {
    return "GREEN"; // มีรายชื่อในกิจกรรมนี้และมาร่วมงาน
  }
  return "ORANGE"; // มีบัญชีในระบบ แต่ไม่ได้อยู่ในรายชื่อกิจกรรมนี้ (Walk-in)
}