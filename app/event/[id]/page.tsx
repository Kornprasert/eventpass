import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import PhotoGallery from "@/components/PhotoGallery";
// import ImageUploadDropzone from "@/components/ImageUploadDropzone";

interface PublicEventPageProps {
  params: Promise<{ id: string }>;
}

export default async function PublicEventPage({ params }: PublicEventPageProps) {
  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
  });

  if (!event) {
    notFound();
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen text-black font-sans">
      <div className="mb-10 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">{event.name}</h1>
        <p className="text-gray-600 text-lg">
          วันที่จัดงาน: {new Date(event.date).toLocaleDateString("th-TH")}
        </p>
        {event.description && (
          <p className="text-gray-500 mt-2">{event.description}</p>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-8 mb-12 text-center">
        <h2 className="text-xl font-bold text-blue-900 mb-2">ร่วมแชร์รูปภาพในงานนี้</h2>
        <p className="text-sm text-blue-700 mb-6">
          อัปโหลดรูปภาพของคุณ รูปทั้งหมดจะถูกส่งให้แอดมินตรวจสอบ และเบลอใบหน้าอัตโนมัติตามหลัก PDPA
        </p>
        <div className="bg-white border-2 border-dashed border-blue-300 rounded-lg p-10 flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50 transition">
          <p className="text-sm font-medium text-gray-700">คลิก หรือ ลากไฟล์รูปภาพมาวางที่นี่</p>
          {/* <ImageUploadDropzone eventId={event.id} /> */}
        </div>
      </div>

      <div className="bg-white rounded-xl">
        <PhotoGallery eventId={event.id} userRole="guest" />
      </div>
    </div>
  );
}