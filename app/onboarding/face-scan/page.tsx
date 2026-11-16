"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { authClient } from "@/lib/authClient";

type ScanStatus =
  | "INITIALIZING"
  | "SCANNING"
  | "COUNTDOWN"
  | "NEXT_ANGLE"
  | "PROCESSING"
  | "SUCCESS";

const ANGLE_STEPS = [
  { id: "straight", label: "มองหน้าตรง", instruction: "กรุณามองตรงมาที่กล้อง" },
  { id: "left", label: "หันซ้าย", instruction: "กรุณาหันหน้าไปทางซ้ายเล็กน้อย" },
  { id: "right", label: "หันขวา", instruction: "กรุณาหันหน้าไปทางขวาเล็กน้อย" },
  { id: "up", label: "เงยหน้า", instruction: "กรุณาเงยหน้าขึ้นเล็กน้อย" },
  { id: "down", label: "ก้มหน้า", instruction: "กรุณาก้มหน้าลงเล็กน้อย" },
];

export default function FaceScanPage() {
  const router = useRouter();

  // 1. Refs สำหรับอ้างอิง DOM และตัวควบคุมระบบหลังบ้าน (ไม่ทำให้เกิด Re-render)
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const requestRef = useRef<number>(0);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 2. Refs สำหรับใช้ใน Loop 60 FPS เพื่อป้องกันปัญหา Race Condition
  const statusRef = useRef<ScanStatus>("INITIALIZING");
  const stepIndexRef = useRef<number>(0);
  const capturedImagesRef = useRef<Record<string, string>>({});
  const lastNosePosRef = useRef<{ x: number; y: number } | null>(null);

  // 3. States สำหรับอัปเดตหน้าจอ UI ให้ผู้ใช้เห็นเท่านั้น
  const [status, setStatus] = useState<ScanStatus>("INITIALIZING");
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [instruction, setInstruction] = useState<string>(
    "กำลังเตรียมระบบ AI และกล้อง...",
  );
  const [countdown, setCountdown] = useState<number>(3);
  const [brightnessValue, setBrightnessValue] = useState<number>(0);

  // [อัปเดตจุดที่ 1: รองรับทั้งผู้สมัครใหม่ (pendingRegistration) และสมาชิกเดิมที่เพิกถอนใบหน้าแล้วมาสแกนใหม่]
  useEffect(() => {
    async function checkAccess() {
      const raw = sessionStorage.getItem("pendingRegistration");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed.otpVerified && parsed.pdpaAccepted) {
            return; // ผู้สมัครใหม่ผ่านเงื่อนไขครบ
          }
        } catch {
          // เช็ก Session ต่อด้านล่าง
        }
      }

      const { data: sessionData } = await authClient.getSession();
      if (sessionData?.session && sessionData?.user) {
        const rescanPdpa = sessionStorage.getItem("rescanPdpaAccepted");
        if (rescanPdpa === "true") {
          return; // สมาชิกเดิมกดยอมรับ PDPA แล้ว
        }
        router.replace("/onboarding/pdpa");
        return;
      }

      router.replace("/register");
    }

    checkAccess();
  }, [router]);

  // ฟังก์ชันซิงค์สถานะระหว่าง Ref (ใช้ในลูป) และ State (ใช้แสดงผล UI)
  const updateStatus = useCallback((newStatus: ScanStatus) => {
    statusRef.current = newStatus;
    setStatus(newStatus);
  }, []);

  // ฟังก์ชันหยุดการทำงานของกล้องและตัวนับเวลา
  const stopCameraAndTimers = useCallback(() => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = 0;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  // ฟังก์ชันคำนวณความสว่างของภาพด้วยสูตร Relative Luminance
  const calculateBrightness = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
  ): number => {
    const imageData = ctx.getImageData(0, 0, width, height).data;
    let luminanceSum = 0;
    let sampleCount = 0;

    // กระโดดอ่านทีละ 4 พิกเซล (i += 16) เพื่อลดภาระ CPU
    for (let i = 0; i < imageData.length; i += 16) {
      const r = imageData[i];
      const g = imageData[i + 1];
      const b = imageData[i + 2];
      // สูตรความสว่างมาตรฐาน ITU-R BT.601
      luminanceSum += 0.299 * r + 0.587 * g + 0.114 * b;
      sampleCount++;
    }

    return sampleCount > 0 ? Math.round(luminanceSum / sampleCount) : 0;
  };

  // [อัปเดตจุดที่ 2: รองรับการส่งข้อมูลทั้งกรณีผู้สมัครใหม่ และกรณีสมาชิกเดิมสแกนใหม่]
  const submitImagesForVectorExtraction = useCallback(
    async (allImages: Record<string, string>) => {
      updateStatus("PROCESSING");
      setInstruction("กำลังสกัด Vector ใบหน้าทั้ง 5 มุม...");
      stopCameraAndTimers();

      try {
        const raw = sessionStorage.getItem("pendingRegistration");
        const registrationData = raw ? JSON.parse(raw) : null;

        const res = await fetch("/api/submit-registration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            registrationData,
            images: allImages,
          }),
        });

        if (res.ok) {
          updateStatus("SUCCESS");
          setInstruction("สแกนและสกัด Vector ครบ 5 มุมสำเร็จ!");

          // ถ้าเป็นการสมัครใหม่ ให้สั่ง Login อัตโนมัติด้วย
          if (registrationData?.email && registrationData?.password) {
            await authClient.signIn.email({
              email: registrationData.email,
              password: registrationData.password,
            });
          }

          sessionStorage.removeItem("pendingRegistration");
          sessionStorage.removeItem("rescanPdpaAccepted");
          setTimeout(() => router.replace("/dashboard"), 1500);
        } else {
          const errData = await res.json().catch(() => ({}));
          alert(errData.error || "สกัดใบหน้าไม่สำเร็จ กรุณาสแกนใหม่อีกครั้ง");
          window.location.reload();
        }
      } catch (error) {
        console.error("Submit Error:", error);
        alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
        window.location.reload();
      }
    },
    [router, stopCameraAndTimers, updateStatus],
  );

  // ฟังก์ชันบันทึกภาพเมื่อนับถอยหลังครบ 3 วินาที
  const handleCaptureAngle = useCallback(() => {
    if (statusRef.current !== "COUNTDOWN" || !canvasRef.current) return;

    // ล็อกสถานะเป็น NEXT_ANGLE ทันทีเพื่อป้องกันการถ่ายซ้ำ
    updateStatus("NEXT_ANGLE");

    const stepIdx = stepIndexRef.current;
    const currentAngleId = ANGLE_STEPS[stepIdx].id;

    // แปลงภาพจาก Canvas เป็น Base64 (คุณภาพ 0.8 เพื่อความคมชัดและขนาดไฟล์ไม่ใหญ่เกินไป)
    const imageBase64 = canvasRef.current.toDataURL("image/jpeg", 0.8);
    capturedImagesRef.current[currentAngleId] = imageBase64;

    // ตรวจสอบว่ายังเหลือมุมถัดไปหรือไม่
    if (stepIdx < ANGLE_STEPS.length - 1) {
      const nextIdx = stepIdx + 1;
      setInstruction(
        `บันทึกมุม "${ANGLE_STEPS[stepIdx].label}" สำเร็จ! เตรียมทำท่าต่อไป...`,
      );

      setTimeout(() => {
        stepIndexRef.current = nextIdx;
        setCurrentStepIndex(nextIdx);
        lastNosePosRef.current = null; // รีเซ็ตตำแหน่งจมูกสำหรับมุมใหม่
        updateStatus("SCANNING");
        setInstruction(ANGLE_STEPS[nextIdx].instruction);
      }, 1500);
    } else {
      // เมื่อครบทั้ง 5 มุมแล้ว ส่งไปสกัด Vector
      submitImagesForVectorExtraction(capturedImagesRef.current);
    }
  }, [submitImagesForVectorExtraction, updateStatus]);

  // UseEffect หลัก: โหลด AI, เปิดกล้อง และรัน Loop ตรวจจับใบหน้า (รันครั้งเดียวตอน Mount)
  useEffect(() => {
    let isMounted = true;
    let lastVideoTime = -1;
    let lastTimestampMs = 0;

    // ป้องกัน Next.js Dev Overlay ดักจับข้อความ INFO ของ TensorFlow Lite XNNPACK แล้วตีความเป็น Error
    const originalConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      if (
        typeof args[0] === "string" &&
        (args[0].includes("Created TensorFlow Lite XNNPACK delegate") ||
          args[0].includes("INFO:"))
      ) {
        return;
      }
      originalConsoleError.apply(console, args);
    };

    // ฟังก์ชันวนลูปตรวจสอบทุกเฟรม (60 FPS)
    const processVideoFrame = () => {
      if (!isMounted) return;

      const currentStatus = statusRef.current;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = faceLandmarkerRef.current;

      // ประมวลผลเฉพาะตอนอยู่ในสถานะ SCANNING หรือ COUNTDOWN และวิดีโอพร้อมใช้งานจริง
      if (
        (currentStatus === "SCANNING" || currentStatus === "COUNTDOWN") &&
        video &&
        canvas &&
        landmarker &&
        !video.paused &&
        !video.ended &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0
      ) {
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        if (ctx && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;

          // วาดภาพปัจจุบันจากกล้องลงใน Canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          let isPassAllGates = true;
          let failMessage = "";

          // --- ด่านที่ 1: ตรวจสอบค่าแสง (Brightness Check) ---
          const brightness = calculateBrightness(
            ctx,
            canvas.width,
            canvas.height,
          );
          setBrightnessValue(brightness);

          if (brightness < 60) {
            isPassAllGates = false;
            failMessage = "แสงสว่างน้อยเกินไป กรุณาเพิ่มแสง";
          } else if (brightness > 220) {
            isPassAllGates = false;
            failMessage = "แสงจ้าเกินไป กรุณาหลีกเลี่ยงแสงย้อน";
          }

          // --- ด่านที่ 2 ถึง 5: ตรวจจับใบหน้า การเคลื่อนไหว และองศา ---
          if (isPassAllGates) {
            try {
              // บังคับให้ Timestamp มีค่าเพิ่มขึ้นเสมอ (Monotonically Increasing) ป้องกัน WASM แครช
              let nowMs = Math.round(performance.now());
              if (nowMs <= lastTimestampMs) {
                nowMs = lastTimestampMs + 1;
              }
              lastTimestampMs = nowMs;

              const result = landmarker.detectForVideo(video, nowMs);

              // ด่านที่ 2: จำนวนใบหน้าต้องเท่ากับ 1
              if (!result.faceLandmarks || result.faceLandmarks.length === 0) {
                isPassAllGates = false;
                failMessage = "ไม่พบใบหน้าในกล้อง";
                lastNosePosRef.current = null;
              } else if (result.faceLandmarks.length > 1) {
                isPassAllGates = false;
                failMessage = "พบมากกว่า 1 ใบหน้า กรุณาอยู่ในเฟรมคนเดียว";
              } else {
                const landmarks = result.faceLandmarks[0];
                const nose = landmarks[1];
                const rightEyeOuter = landmarks[33]; // ตาขวาจริง (ซ้ายของภาพดิบ)
                const leftEyeOuter = landmarks[263]; // ตาซ้ายจริง (ขวาของภาพดิบ)
                const forehead = landmarks[10];
                const chin = landmarks[152];

                const faceHeight = Math.abs(chin.y - forehead.y);

                // ด่านที่ 3: ตรวจสอบขนาดและการหลุดกรอบตรงกลาง
                const isCentered =
                  nose.x > 0.25 &&
                  nose.x < 0.75 &&
                  nose.y > 0.2 &&
                  nose.y < 0.8;

                if (!isCentered) {
                  isPassAllGates = false;
                  failMessage = "ใบหน้าหลุดกรอบ กรุณาขยับให้อยู่กลางวงรี";
                } else if (faceHeight < 0.3) {
                  isPassAllGates = false;
                  failMessage = "ใบหน้าอยู่ไกลเกินไป กรุณาขยับเข้ามาใกล้กล้อง";
                } else {
                  // ด่านที่ 4: ตรวจจับการเคลื่อนไหว (Motion Detection)
                  let moveDistance = 0;
                  if (lastNosePosRef.current) {
                    moveDistance = Math.hypot(
                      nose.x - lastNosePosRef.current.x,
                      nose.y - lastNosePosRef.current.y,
                    );
                  }
                  lastNosePosRef.current = { x: nose.x, y: nose.y };

                  if (moveDistance > 0.025) {
                    isPassAllGates = false;
                    failMessage = "กรุณาอยู่นิ่งๆ อย่าขยับศีรษะเร็วเกินไป";
                  } else {
                    // ด่านที่ 5: ตรวจสอบมุมใบหน้า (Angle Check)
                    const eyeDist = Math.abs(leftEyeOuter.x - rightEyeOuter.x);
                    const yawRatio =
                      (nose.x - rightEyeOuter.x) / (eyeDist || 1);
                    const pitchRatio =
                      (nose.y - forehead.y) / (faceHeight || 1);

                    const targetAngle = ANGLE_STEPS[stepIndexRef.current].id;

                    const isStraight =
                      yawRatio >= 0.35 &&
                      yawRatio <= 0.65 &&
                      pitchRatio >= 0.38 &&
                      pitchRatio <= 0.62;
                    // ภาพบนจอถูกกลับด้านด้วย -scale-x-100 จึงเช็คทิศทางตามที่ผู้ใช้เห็นบนหน้าจอ
                    const isLeft = yawRatio > 0.65;
                    const isRight = yawRatio < 0.35;
                    const isUp = pitchRatio < 0.42;
                    const isDown = pitchRatio > 0.58;

                    if (targetAngle === "straight" && !isStraight) {
                      isPassAllGates = false;
                      failMessage = "กรุณามองตรงมาที่กล้อง";
                    } else if (targetAngle === "left" && !isLeft) {
                      isPassAllGates = false;
                      failMessage = "กรุณาหันหน้าไปทางซ้ายอีกนิด";
                    } else if (targetAngle === "right" && !isRight) {
                      isPassAllGates = false;
                      failMessage = "กรุณาหันหน้าไปทางขวาอีกนิด";
                    } else if (targetAngle === "up" && !isUp) {
                      isPassAllGates = false;
                      failMessage = "กรุณาเงยหน้าขึ้นอีกนิด";
                    } else if (targetAngle === "down" && !isDown) {
                      isPassAllGates = false;
                      failMessage = "กรุณาก้มหน้าลงอีกนิด";
                    }
                  }
                }
              }
            } catch {
              isPassAllGates = false;
            }
          }

          // --- การควบคุมการนับถอยหลัง 3 วินาที ---
          if (isPassAllGates) {
            // ถ้าผ่านทุกด่านและยังไม่ได้เริ่มนับถอยหลัง ให้เริ่มนับ 3 วินาที
            if (statusRef.current === "SCANNING") {
              updateStatus("COUNTDOWN");
              setInstruction("มุมและแสงถูกต้อง กรุณาค้างไว้ 3 วินาที...");
              setCountdown(3);

              if (countdownTimerRef.current)
                clearInterval(countdownTimerRef.current);

              let currentCount = 3;
              countdownTimerRef.current = setInterval(() => {
                currentCount -= 1;
                if (currentCount <= 0) {
                  if (countdownTimerRef.current) {
                    clearInterval(countdownTimerRef.current);
                    countdownTimerRef.current = null;
                  }
                  setCountdown(0);
                  handleCaptureAngle();
                } else {
                  setCountdown(currentCount);
                }
              }, 1000);
            }
          } else {
            // หากหลุดกรอบ มืดไป หรือขยับผิดมุมขณะกำลังนับถอยหลัง ให้หยุดนับทันที!
            if (statusRef.current === "COUNTDOWN") {
              if (countdownTimerRef.current) {
                clearInterval(countdownTimerRef.current);
                countdownTimerRef.current = null;
              }
              updateStatus("SCANNING");
              setCountdown(3);
            }
            if (failMessage && statusRef.current === "SCANNING") {
              setInstruction(failMessage);
            }
          }
        }
      }

      // วนลูปตรวจสอบเฟรมถัดไปตราบใดที่ยังไม่เสร็จสิ้น
      if (
        isMounted &&
        statusRef.current !== "PROCESSING" &&
        statusRef.current !== "SUCCESS"
      ) {
        requestRef.current = requestAnimationFrame(processVideoFrame);
      }
    };

    // ฟังก์ชันเริ่มต้นโหลด MediaPipe และเปิดกล้อง
    const setupSystem = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm",
        );

        if (!isMounted) return;

        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU",
          },
          outputFaceBlendshapes: false,
          runningMode: "VIDEO",
          numFaces: 2, // ตั้งไว้ 2 เพื่อให้ตรวจจับและแจ้งเตือนได้เมื่อมีคนอื่นโผล่เข้ามาในเฟรม
        });

        if (!isMounted) {
          try {
            landmarker.close();
          } catch {}
          return;
        }

        faceLandmarkerRef.current = landmarker;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
        });

        if (!isMounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // รอให้วิดีโอโหลด Metadata และเริ่มเล่นจริงก่อนเริ่มรัน Loop ตรวจจับใบหน้า
          await videoRef.current.play().catch(() => {});
        }

        updateStatus("SCANNING");
        setInstruction(ANGLE_STEPS[0].instruction);

        // เริ่มต้นวงลูปตรวจสอบภาพ
        requestRef.current = requestAnimationFrame(processVideoFrame);
      } catch (err) {
        originalConsoleError("Setup Error:", err);
        if (isMounted) {
          setInstruction(
            "ไม่สามารถเปิดกล้องหรือโหลด AI ได้ กรุณาอนุญาตการใช้กล้อง",
          );
        }
      }
    };

    setupSystem();

    // Cleanup เมื่อผู้ใช้ปิดหน้าเว็บ
    return () => {
      isMounted = false;
      console.error = originalConsoleError; // คืนค่า console.error เดิม
      stopCameraAndTimers();
      if (faceLandmarkerRef.current) {
        try {
          faceLandmarkerRef.current.close();
        } catch {
          // ป้องกัน Error กรณี WASM กำลังปิดตัว
        }
        faceLandmarkerRef.current = null;
      }
    };
  }, [handleCaptureAngle, stopCameraAndTimers, updateStatus]);

  const getBorderColor = () => {
    if (status === "COUNTDOWN") return "border-green-500";
    if (status === "NEXT_ANGLE") return "border-blue-500";
    if (status === "SCANNING") return "border-red-500";
    return "border-gray-300";
  };

  // แอนิเมชันลูกศรชี้นำทิศทาง ซ้าย/ขวา/เงย/ก้ม
  const renderDirectionAnimation = () => {
    if (status !== "SCANNING") return null;
    const currentAngle = ANGLE_STEPS[currentStepIndex]?.id;

    return (
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
        <style>{`
          @keyframes nudgeLeft {
            0%, 100% { transform: translateX(0); opacity: 0.4; }
            50% { transform: translateX(-18px); opacity: 1; }
          }
          @keyframes nudgeRight {
            0%, 100% { transform: translateX(0); opacity: 0.4; }
            50% { transform: translateX(18px); opacity: 1; }
          }
          @keyframes nudgeUp {
            0%, 100% { transform: translateY(0); opacity: 0.4; }
            50% { transform: translateY(-18px); opacity: 1; }
          }
          @keyframes nudgeDown {
            0%, 100% { transform: translateY(0); opacity: 0.4; }
            50% { transform: translateY(18px); opacity: 1; }
          }
        `}</style>

        {currentAngle === "straight" && (
          <div className="flex flex-col items-center animate-pulse">
            <div className="w-12 h-12 rounded-full border-2 border-dashed border-white/80 flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-white rounded-full shadow-[0_0_8px_#fff]" />
            </div>
            <span className="mt-2 text-xs font-bold text-white bg-black/50 px-2.5 py-1 rounded-full">
              มองตรงที่จุดกึ่งกลาง
            </span>
          </div>
        )}

        {currentAngle === "left" && (
          <div className="absolute left-6 flex items-center gap-1">
            <div
              style={{ animation: "nudgeLeft 1.2s infinite ease-in-out" }}
              className="flex items-center bg-black/50 p-2 rounded-full text-yellow-400 shadow-lg"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                />
              </svg>
            </div>
          </div>
        )}

        {currentAngle === "right" && (
          <div className="absolute right-6 flex items-center gap-1">
            <div
              style={{ animation: "nudgeRight 1.2s infinite ease-in-out" }}
              className="flex items-center bg-black/50 p-2 rounded-full text-yellow-400 shadow-lg"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 5l7 7-7 7M5 5l7 7-7 7"
                />
              </svg>
            </div>
          </div>
        )}

        {currentAngle === "up" && (
          <div className="absolute top-6 flex flex-col items-center">
            <div
              style={{ animation: "nudgeUp 1.2s infinite ease-in-out" }}
              className="flex flex-col items-center bg-black/50 p-2 rounded-full text-yellow-400 shadow-lg"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 11l7-7 7 7M5 19l7-7 7 7"
                />
              </svg>
            </div>
          </div>
        )}

        {currentAngle === "down" && (
          <div className="absolute bottom-6 flex flex-col items-center">
            <div
              style={{ animation: "nudgeDown 1.2s infinite ease-in-out" }}
              className="flex flex-col items-center bg-black/50 p-2 rounded-full text-yellow-400 shadow-lg"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 13l-7 7-7-7m14-8l-7 7-7-7"
                />
              </svg>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-xl w-full max-w-md text-center">
        <h2 className="text-2xl font-bold mb-1">
          สแกนใบหน้า ({Math.min(currentStepIndex + 1, 5)}/5)
        </h2>

        <p className="text-sm text-gray-500 mb-2">
          ท่าปัจจุบัน:{" "}
          <span className="font-semibold text-gray-800">
            {ANGLE_STEPS[currentStepIndex]?.label}
          </span>{" "}
          | ค่าแสง: {brightnessValue}/255
        </p>

        <p
          className={`mb-4 font-medium min-h-[24px] ${
            status === "COUNTDOWN" || status === "NEXT_ANGLE"
              ? "text-green-600"
              : "text-red-500"
          }`}
        >
          {instruction}
        </p>

        <div className="relative w-full aspect-square bg-gray-900 rounded-xl overflow-hidden mb-6 flex justify-center items-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            suppressHydrationWarning
            className="absolute min-w-full min-h-full object-cover -scale-x-100"
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* กรอบวงรีนำสายตา */}
          <div className="absolute inset-0 pointer-events-none flex justify-center items-center">
            <div
              className={`w-3/4 h-3/4 rounded-full border-4 transition-colors duration-300 ${getBorderColor()} bg-transparent shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]`}
            />
          </div>

          {/* แอนิเมชันลูกศรนำสายตา */}
          {renderDirectionAnimation()}

          {/* ตัวเลขนับถอยหลัง 3 วินาที */}
          {status === "COUNTDOWN" && (
            <div className="absolute inset-0 flex justify-center items-center z-10 text-white text-8xl font-bold bg-black/25 backdrop-blur-[2px]">
              {countdown}
            </div>
          )}

          {/* หน้าจอโหลดขณะสกัด Vector */}
          {status === "PROCESSING" && (
            <div className="absolute inset-0 flex justify-center items-center z-10 bg-black/80 flex-col gap-4">
              <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500" />
              <span className="text-white">
                กำลังสกัด Vector 512 มิติทีละภาพ...
              </span>
            </div>
          )}
        </div>

        {/* แถบแสดงความคืบหน้า 5 มุม */}
        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-4">
          <div
            className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
            style={{
              width: `${
                ((Math.min(currentStepIndex, 4) +
                  (status === "PROCESSING" || status === "SUCCESS" ? 1 : 0)) /
                  5) *
                100
              }%`,
            }}
          />
        </div>

        {status === "SUCCESS" && (
          <div className="text-green-600 font-bold text-lg">
            ลงทะเบียนใบหน้าครบ 5 มุมสำเร็จ
          </div>
        )}
      </div>
    </div>
  );
}