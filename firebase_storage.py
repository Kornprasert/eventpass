import cv2
import firebase_admin
from firebase_admin import credentials, storage
import uuid

# ==========================================
# 1. เชื่อมต่อ Firebase (รันครั้งเดียวตอนเปิดเซิร์ฟเวอร์)
# ==========================================
# เปลี่ยน path เป็นไฟล์ JSON ที่คุณโหลดมาจาก Firebase
cred = credentials.Certificate("serviceAccountKey.json")

# เปลี่ยน URL เป็นชื่อ Bucket ของโปรเจกต์คุณ (ดูได้ที่หน้า Storage ใน Firebase)
firebase_admin.initialize_app(cred, {
    'storageBucket': 'your-project-id.appspot.com' 
})

# ==========================================
# 2. ฟังก์ชันอัปโหลดรูป
# ==========================================
def upload_cv2_image_to_firebase(img, folder_name="event_photos"):
    """
    รับรูปภาพจาก OpenCV (img) แล้วอัปโหลดขึ้น Firebase
    คืนค่า (True/False, URL ของรูปภาพ หรือข้อความ Error)
    """
    try:
        # 1. แปลงรูป OpenCV ให้เป็นข้อมูลไบต์ (Bytes) ใน RAM
        success, encoded_image = cv2.imencode('.jpg', img)
        if not success:
            return False, "เข้ารหัสรูปภาพไม่สำเร็จ"
        
        image_bytes = encoded_image.tobytes()

        # 2. สร้างชื่อไฟล์แบบสุ่ม เพื่อไม่ให้ชื่อซ้ำกัน
        file_name = f"{folder_name}/{uuid.uuid4().hex}.jpg"

        # 3. เตรียมการอัปโหลดไปที่ Bucket
        bucket = storage.bucket()
        blob = bucket.blob(file_name)

        # 4. อัปโหลดข้อมูลไบต์ขึ้น Firebase
        blob.upload_from_string(image_bytes, content_type='image/jpeg')

        # 5. เปิดสิทธิ์ให้คนทั่วไปดูรูปนี้ผ่าน URL ได้ (ถ้ารูปนี้จะโชว์บนแอป)
        blob.make_public()

        # ส่ง URL สาธารณะกลับไปให้ฐานข้อมูลหรือแอปพลิเคชัน
        return True, blob.public_url

    except Exception as e:
        return False, f"เกิดข้อผิดพลาดในการอัปโหลด: {e}"