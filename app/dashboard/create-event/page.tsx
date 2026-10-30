"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateEventPage() {
  const router = useRouter();
  
  // ปรับ State ให้ตรงกับ Prisma Schema
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, date }),
    });

    setIsLoading(false);

    if (res.ok) {
      const data = await res.json();
      // สร้างสำเร็จ โยนไปหน้าจัดการรูปรอเลย
      router.push(`/dashboard/edit-event/${data.data.id}`);
    } else {
      const data = await res.json();
      alert("Cannot create: " + data.error);
    }
  };
  
  useEffect(() => {
    const checkAdmin = async () => {
      // ดึง session จากฝั่ง client เพื่อเช็ก role
      const res = await fetch("/api/auth/get-session"); // หรือใช้ authClient.useSession()
      const session = await res.json();
      console.log("Session Data:", session);
      // ถ้าไม่มี role หรือไม่ใช่ admin ให้เตะกลับไปหน้า dashboard
      if (session?.user?.role !== "admin") {
        router.replace("/dashboard");
      }
    };
    checkAdmin();
  }, [router]);

  
  return (
    <div className="p-8 max-w-md mx-auto font-sans text-black">
      <h1 className="text-2xl font-bold mb-6 text-gray-900">สร้างกิจกรรมใหม่ (Create Event)</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block mb-1 font-semibold text-gray-700">ชื่อกิจกรรม</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-300 p-2 rounded-lg text-black focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="เช่น งานรับปริญญา"
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold text-gray-700">รายละเอียดกิจกรรม</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-gray-300 p-2 rounded-lg text-black h-24 focus:ring-2 focus:ring-blue-500 outline-none"
            placeholder="คำอธิบายงาน..."
          />
        </div>

        <div>
          <label className="block mb-1 font-semibold text-gray-700">วันที่จัดกิจกรรม</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-300 p-2 rounded-lg text-black focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="bg-blue-600 text-white px-4 py-3 rounded-lg mt-4 hover:bg-blue-700 transition disabled:bg-blue-300 font-medium"
        >
          {isLoading ? "กำลังบันทึก..." : "บันทึกและสร้างกิจกรรม"}
        </button>
      </form>
    </div>
  );
}