from fastapi import FastAPI,UploadFile,File
import numpy as np
import cv2

from insightface.app import FaceAnalysis

app = FastAPI()

face_app = FaceAnalysis(name="buffalo_l",)
face_app.prepare(ctx_id=0, det_size=(640, 640))


@app.post("/detect_faces/")
async def detect_faces(file: UploadFile = File(...)):
    content = await file.read()
    nparr = np.frombuffer(content, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    faces = face_app.get(img)
    
    if len(faces) == 0:
        return {"message": "ไม่เจอใบหน้าในภาพ"}
    bbox = faces[0].bbox.tolist()
    
    return {"message": "เจอใบหน้าในภาพ", "bbox": bbox}
