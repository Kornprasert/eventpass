"use client";

import React, { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

// นิยามมุมทั้ง 5 มิติตามโจทย์
const ANGLES = [
  { key: "straight", label: "มองหน้าตรง", desc: "จัดใบหน้าให้อยู่ในกรอบ และมองตรงมาที่กล้อง" },
  { key: "up", label: "เงยหน้าขึ้น", desc: "เงยหน้าขึ้นช้าๆ เล็กน้อย (ประมาณ 15 องศา)" },
  { key: "down", label: "ก้มหน้าลง", desc: "ก้มหน้าลงช้าๆ เล็กน้อย (ประมาณ 15 องศา)" },
  { key: "left", label: "หันซ้าย", desc: "หันหน้าไปทางซ้ายช้าๆ จนเห็นแก้มอีกฝั่ง" },
  { key: "right", label: "หันขวา", desc: "หันหน้าไปทางขวาช้าๆ จนเห็นแก้มอีกฝั่ง" }
];

export default function FaceScanPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [currentStep, setCurrentStep] = useState(0); 
  const [capturedImages, setCapturedImages] = useState<{ [key: string]: string }>({}); 
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function startCamera() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { width: 480, height: 640, facingMode: "user" },
          audio: false
        });
        setStream(mediaStream);
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("กล้องไม่พร้อมใช้งาน:", err);
        alert("กรุณาอนุญาตให้ระบบเข้าถึงกล้องถ่ายรูป");
      }
    }
    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Data = canvas.toDataURL("image/jpeg", 0.8);

      const currentAngle = ANGLES[currentStep].key;
      const updatedImages = { ...capturedImages, [currentAngle]: base64Data };
      setCapturedImages(updatedImages);

      if (currentStep < 4) {
        setCurrentStep(prev => prev + 1);
      } else {
        submitData(updatedImages);
      }
    }
  };

const submitData = async (imagesToSend: { [key: string]: string }) => {
  setIsLoading(true);
  try {
    const res = await fetch("/api/submit-registration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images: imagesToSend }),
    });

    if (res.ok) {
      alert("ส่งข้อมูลใบหน้าสำเร็จ กรุณารอแอดมินตรวจสอบ");
      router.push("/dashboard/profile");
    } else {
      // แก้ไขตรงนี้: ให้ดึงข้อความ Error จริงๆ มาโชว์
      const data = await res.json();
      alert("เซิร์ฟเวอร์แจ้งว่า: " + (data.error || "ไม่ทราบสาเหตุ"));

      setCapturedImages({});
      setCurrentStep(0);
    }
  } catch (err) {
    console.error(err);
    alert("ไม่สามารถติดต่อระบบเซิร์ฟเวอร์ได้");
  } finally {
    setIsLoading(false);
  }
};
  const currentAngle = ANGLES[currentStep];

  // ฟังก์ชันวาดลูกศรนำทางตามมุมที่กำหนด
  const renderDirectionGuide = () => {
    switch (currentAngle.key) {
      case "straight":
        return (
          <div className="absolute inset-0 flex items-center justify-center animate-pulse">
             <div className="w-16 h-16 border-2 border-green-400 rounded-full flex items-center justify-center bg-green-400/20">
               <div className="w-2 h-2 bg-green-400 rounded-full"></div>
             </div>
          </div>
        );
      case "up":
        return (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 animate-bounce">
            <svg className="w-12 h-12 text-blue-400 drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7"></path></svg>
          </div>
        );
      case "down":
        return (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
            <svg className="w-12 h-12 text-blue-400 drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        );
      case "left":
        return (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 animate-pulse">
            <svg className="w-12 h-12 text-blue-400 drop-shadow-md transform -translate-x-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7"></path></svg>
          </div>
        );
      case "right":
        return (
          <div className="absolute right-4 top-1/2 -translate-y-1/2 animate-pulse">
            <svg className="w-12 h-12 text-blue-400 drop-shadow-md transform translate-x-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 5l7 7-7 7"></path></svg>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center p-4 font-sans">
      
      <div className="w-full max-w-sm flex flex-col items-center">
        {/* หัวข้อและคำแนะนำ */}
        <div className="text-center mb-6">
          <div className="inline-block bg-slate-800 px-3 py-1 rounded-full text-xs text-blue-400 font-semibold mb-3 tracking-widest border border-slate-700">
            STEP {currentStep + 1} OF 5
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            {currentAngle.label}
          </h1>
          <p className="text-sm text-slate-400 px-4">
            {currentAngle.desc}
          </p>
        </div>

        {/* โซนกล้องถ่ายภาพ */}
        <div className="relative w-full aspect-[3/4] max-h-[480px] bg-black rounded-3xl overflow-hidden border border-slate-800 shadow-2xl mb-8">
          
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            suppressHydrationWarning
            className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
          />
          <canvas ref={canvasRef} className="hidden" />
          
          {/* Layer ตัดขอบ (Cut-out) วงรีสำหรับเน้นใบหน้า และทำให้พื้นหลังส่วนอื่นมืดลง */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
             <div className={`relative w-56 h-80 rounded-[120px] transition-all duration-500 shadow-[0_0_0_999px_rgba(15,23,42,0.85)] ${
                currentAngle.key === 'straight' ? 'border-2 border-green-500/80' : 'border-2 border-blue-500/50'
             }`}>
                {/* ลูกศรและไกด์นำทางจะแสดงอยู่ในกรอบนี้ */}
                {renderDirectionGuide()}
             </div>
          </div>
        </div>

        {/* แถบ Progress */}
        <div className="flex gap-3 mb-8">
          {ANGLES.map((angle, index) => (
            <div
              key={angle.key}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentStep 
                  ? "w-8 bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" 
                  : index < currentStep 
                    ? "w-4 bg-blue-900" 
                    : "w-4 bg-slate-800"
              }`}
            />
          ))}
        </div>

        {/* ปุ่มถ่ายรูป */}
        <button
          onClick={capturePhoto}
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-2xl font-bold text-lg transition-all shadow-[0_4px_14px_0_rgba(37,99,235,0.39)] hover:shadow-[0_6px_20px_rgba(37,99,235,0.23)] active:scale-95 disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none disabled:transform-none flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              กำลังประมวลผล AI...
            </>
          ) : (
            "ถ่ายภาพมุมนี้"
          )}
        </button>

      </div>
    </div>
  );
}