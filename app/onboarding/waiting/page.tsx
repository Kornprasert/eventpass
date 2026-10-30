import Link from "next/link";

export default function WaitingPage() {
  return (
    <div className="max-w-md mx-auto mt-20 p-6 text-center">
      <h1 className="text-2xl font-bold text-blue-600 mb-2">ส่งข้อมูลสำเร็จ!</h1>
      <p className="text-gray-600 mb-6">กรุณารอผู้ดูแลระบบตรวจสอบและอนุมัติบัญชีของคุณ</p>
      
      {/* ปกติหน้านี้อาจจะมีปุ่มให้ Log out หรือกลับไปหน้าแรก */}
      <Link href="/login" className="bg-gray-100 px-6 py-2 rounded font-medium hover:bg-gray-200">
        กลับหน้าเข้าสู่ระบบ
      </Link>
    </div>
  );
}