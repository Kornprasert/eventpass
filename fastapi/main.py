# ไฟล์: fastapi/main.py
import os
import cv2
import numpy as np
import time # [เพิ่มใหม่] สำหรับจับเวลาประมวลผล
from fastapi import FastAPI, Response, HTTPException, BackgroundTasks
from pydantic import BaseModel
import base64
import urllib.request
import requests
from insightface.app import FaceAnalysis

# ตั้งค่า Firebase Admin SDK
import firebase_admin
from firebase_admin import credentials, storage

cred = credentials.Certificate("serviceAccountKey.json")
if not firebase_admin._apps:
    firebase_admin.initialize_app(cred, {
        'storageBucket': 'eventpass-storage-c8e6d.firebasestorage.app'
    })

app = FastAPI()

# โหลดโมเดล InsightFace (buffalo_l)
face_app = FaceAnalysis(name="buffalo_l")
face_app.prepare(ctx_id=-1, det_size=(640, 640))

class ImagesPayload(BaseModel):
    images: dict

class CropRequest(BaseModel):
    image_url: str
    bboxX: float
    bboxY: float
    bboxWidth: float
    bboxHeight: float

class ProcessPayload(BaseModel):
    photo_id: str
    image_url: str
    webhook_url: str


@app.post("/extract-vectors")
async def extract_vector(payload: ImagesPayload):
    vectors_dict = {}
    for angle, base64_img in payload.images.items():
        encoded_data = base64_img.split(",")[1] if "," in base64_img else base64_img
        nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        faces = face_app.get(img)
        if len(faces) > 0:
            vectors_dict[angle] = faces[0].embedding.tolist()
            
    if not vectors_dict:
         return {"error": "ไม่พบใบหน้าในรูปภาพ"}
    return {"vectors": vectors_dict}


@app.post("/api/crop-face")
async def crop_face(request: CropRequest):
    try:
        req = urllib.request.urlopen(request.image_url)
        arr = np.asarray(bytearray(req.read()), dtype=np.uint8)
        img = cv2.imdecode(arr, -1)

        if img is None:
            raise HTTPException(status_code=400, detail="ไม่สามารถอ่านรูปภาพได้")

        start_x = int(request.bboxX)
        start_y = int(request.bboxY)
        end_x = int(request.bboxX + request.bboxWidth)
        end_y = int(request.bboxY + request.bboxHeight)

        cropped_face = img[start_y:end_y, start_x:end_x]
        _, encoded_img = cv2.imencode('.jpg', cropped_face)
        return Response(content=encoded_img.tobytes(), media_type="image/jpeg")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def extract_and_notify(photo_id: str, image_url: str, webhook_url: str):
    print(f"เริ่มงานพื้นหลังสำหรับรูป: {photo_id}")
    
    # [PERFORMANCE TEST] เริ่มจับเวลาตั้งแต่โหลดภาพไปจนถึงทำเบลอภาพเสร็จ
    process_start_time = time.time()
    
    try:
        req = urllib.request.urlopen(image_url)
        arr = np.asarray(bytearray(req.read()), dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        h_img, w_img = img.shape[:2]
        
        faces = face_app.get(img)
        faces_data = []
        blurred_img = cv2.GaussianBlur(img, (0, 0), 80)
        mask = np.zeros((h_img, w_img), dtype=np.uint8)
        
        for face in faces:
            box = face.bbox.astype(int)
            x1, y1 = max(0, box[0]), max(0, box[1])
            x2, y2 = min(w_img, box[2]), min(h_img, box[3])
            w_box = max(0, x2 - x1)
            h_box = max(0, y2 - y1)

            faces_data.append({
                "bboxX": round((x1 / w_img) * 100, 4),
                "bboxY": round((y1 / h_img) * 100, 4),
                "bboxWidth": round((w_box / w_img) * 100, 4),
                "bboxHeight": round((h_box / h_img) * 100, 4),
                "embedding": face.embedding.tolist() 
            })
            
            center_x = (x1 + x2) // 2
            center_y = (y1 + y2) // 2
            axis_x = (x2 - x1) // 2
            axis_y = (y2 - y1) // 2
            cv2.ellipse(mask, (center_x, center_y), (axis_x, axis_y), 0, 0, 360, 255, -1)
            
        blurred_url = image_url
        if len(faces) > 0:
            mask = cv2.GaussianBlur(mask, (15, 15), 0)
            mask_normalized = mask.astype(float) / 255.0
            mask_normalized = np.dstack([mask_normalized] * 3) 

            img_float = img.astype(float)
            blurred_float = blurred_img.astype(float)
            result_float = (blurred_float * mask_normalized) + (img_float * (1.0 - mask_normalized))
            result_img = result_float.astype(np.uint8)
            
            # [PERFORMANCE TEST] สิ้นสุดการจับเวลาการทำงานของ AI (ไม่รวมเวลาอัปโหลดภาพขึ้น Cloud เพื่อความแฟร์)
            process_end_time = time.time()
            print(f"[Testing] Auto-Blur AI Processing Time (Faces: {len(faces)}): {process_end_time - process_start_time:.3f} seconds")

            _, encoded_blurred = cv2.imencode('.jpg', result_img)
            blurred_bytes = encoded_blurred.tobytes()
            
            bucket = storage.bucket()
            blob_path = f"blurred_events/photo_{photo_id}.jpg"
            blob = bucket.blob(blob_path)
            blob.upload_from_string(blurred_bytes, content_type='image/jpeg')
            blob.make_public()
            blurred_url = blob.public_url
        else:
            # กรณีตรวจไม่พบใบหน้า ก็ยังปรินต์เวลาโชว์ด้วย
            process_end_time = time.time()
            print(f"[Testing] Auto-Blur AI Processing Time (No Faces): {process_end_time - process_start_time:.3f} seconds")

        payload = {
            "photo_id": photo_id,
            "status": "COMPLETED",
            "blurred_url": blurred_url,
            "faces": faces_data
        }
        requests.post(webhook_url, json=payload)
        print(f"ประมวลผลรูป {photo_id} เสร็จสมบูรณ์")
        
    except Exception as e:
        print(f"Error in Background Task for {photo_id}: {e}")


@app.post("/process-image")
async def process_image(payload: ProcessPayload, bg_tasks: BackgroundTasks):
    bg_tasks.add_task(
        extract_and_notify, 
        payload.photo_id, 
        payload.image_url, 
        payload.webhook_url
    )
    return {"message": "Job accepted, processing in background", "photo_id": payload.photo_id}