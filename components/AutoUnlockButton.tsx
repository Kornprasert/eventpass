"use client";

import { useState } from "react";
import { Unlock, Loader2, CheckCircle, AlertCircle } from "lucide-react";

export default function AutoUnlockButton({ eventId }: { eventId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error" | "empty";
    message: string;
  } | null>(null);

  const handleAutoUnlock = async () => {
    setIsLoading(true);
    setResult(null);
    try {
      const res = await fetch(`/api/events/${eventId}/auto-unlock`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        setResult({ type: "error", message: data.error });
        return;
      }

      if (data.unlockedCount === 0 && data.matchedInEvent === 0) {
        setResult({ type: "empty", message: "ไม่พบรูปภาพที่ตรงกับใบหน้าของคุณในกิจกรรมนี้" });
      } else if (data.unlockedCount === 0 && data.alreadyUnlocked > 0) {
        setResult({ type: "success", message: `รูปทั้งหมด ${data.alreadyUnlocked} รูปถูกปลดล็อกไว้แล้ว` });
      } else {
        setResult({
          type: "success",
          message: `ปลดล็อกสำเร็จ ${data.unlockedCount} รูป${data.alreadyUnlocked > 0 ? ` (ปลดล็อกก่อนหน้าแล้ว ${data.alreadyUnlocked} รูป)` : ""}`,
        });
        // Reload page to show unblurred photos
        setTimeout(() => window.location.reload(), 1500);
      }
    } catch {
      setResult({ type: "error", message: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <button
        onClick={handleAutoUnlock}
        disabled={isLoading}
        className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-70 text-sm flex items-center gap-2 transition"
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={16} />
            กำลังค้นหาและปลดล็อก...
          </>
        ) : (
          <>
            <Unlock size={16} />
            ปลดล็อคใบหน้าของฉัน
          </>
        )}
      </button>

      {result && (
        <div
          className={`mt-2 px-3 py-2 rounded text-sm flex items-center gap-2 ${
            result.type === "success"
              ? "bg-green-50 text-green-700 border border-green-200"
              : result.type === "empty"
              ? "bg-yellow-50 text-yellow-700 border border-yellow-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {result.type === "success" ? (
            <CheckCircle size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          {result.message}
        </div>
      )}
    </div>
  );
}
