"use client";

import React, { useState, useEffect } from 'react';
import { Bell, Check, X } from 'lucide-react';

interface PhotoItem {
  id: string;        
  photoId: string;     
  event_name: string;
  blurred_img_url: string;
  time: string;
}

export default function NotificationBadge() {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingPhotos, setPendingPhotos] = useState<PhotoItem[]>([]);

  // โหลดข้อมูลจริงจาก Backend เมื่อ Component โหลดเสร็จ
  useEffect(() => {
    async function fetchNotifications() {
      try {
        const response = await fetch('/api/notifications');
        if (!response.ok) throw new Error('Network response was not ok');
        
        const data = await response.json();
        
        // แปลงรูปแบบข้อมูลที่ได้จาก Prisma ให้เข้ากับ Interface PhotoItem
        const formattedData = data.map((notification: any) => ({
          id: notification.id,
          photoId: notification.photo.id,
          event_name: notification.event.name,
          blurred_img_url: notification.photo.blurredUrl,
          time: new Date(notification.createdAt).toLocaleDateString('th-TH'),
        }));

        setPendingPhotos(formattedData);
      } catch (error) {
        console.error("Failed to fetch notifications", error);
      }
    }
    fetchNotifications();
  }, []);

  const handleConfirm = async (notificationId: string, photoId: string) => {
    try {
      // 1. ส่งคำสั่ง POST ไปให้ API หลังบ้านอัปเดตข้อมูล
      await fetch('/api/notifications/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId, photoId })
      });

      // 2. ลบรูปนั้นออกจาก State เพื่อให้หายไปจากหน้าต่างแจ้งเตือน
      setPendingPhotos((prev) => prev.filter((item) => item.id !== notificationId));
    } catch (error) {
      console.error("Confirm failed", error);
    }
  };

  const handleReject = async (notificationId: string, photoId: string) => {
    try {
      // 1. ส่งคำสั่ง POST ไปให้ API หลังบ้านจัดการกรณีปฏิเสธ
      await fetch('/api/notifications/reject', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId, photoId })
      });

      // 2. ลบรูปนั้นออกจาก State
      setPendingPhotos((prev) => prev.filter((item) => item.id !== notificationId));
    } catch (error) {
      console.error("Reject failed", error);
    }
  };

  return (
    <div className="relative inline-block">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors focus:outline-none"
      >
        <Bell size={24} />
        {pendingPhotos.length > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full border-2 border-white">
            {pendingPhotos.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-100 z-50 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800">การแจ้งเตือน</h3>
            <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
              รอการยืนยัน {pendingPhotos.length} รายการ
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {pendingPhotos.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-sm">
                ไม่มีการแจ้งเตือนใหม่
              </div>
            ) : (
              pendingPhotos.map((item) => (
                <div key={item.id} className="p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <div className="flex gap-3">
                    {/* รูปที่เบลอแล้ว */}
                    <div className="flex-shrink-0">
                      <img 
                        src={item.blurred_img_url} 
                        alt="Blurred Face" 
                        className="w-16 h-16 rounded-md object-cover border border-gray-200"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-800">
                        พบภาพที่อาจเป็นคุณในงาน <span className="font-semibold">{item.event_name}</span>
                      </p>
                      <p className="text-xs text-gray-400 mt-1">{item.time}</p>
                      
                      {/* ปุ่มตัวเลือก */}
                      <div className="mt-3 flex gap-2">
                        <button 
                          onClick={() => handleConfirm(item.id, item.photoId)}
                          className="flex-1 flex items-center justify-center gap-1 bg-green-500 hover:bg-green-600 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors"
                        >
                          <Check size={14} /> ใช่ฉัน
                        </button>
                        <button 
                          onClick={() => handleReject(item.id, item.photoId)}
                          className="flex-1 flex items-center justify-center gap-1 bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1.5 rounded text-xs font-medium transition-colors"
                        >
                          <X size={14} /> ไม่ใช่ฉัน
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}