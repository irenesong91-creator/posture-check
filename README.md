# 자세 정렬 측정

휴대폰 카메라로 정면 자세를 찍어 어깨·골반·머리 기울기와 몸통 중심선을 각도로 재는 웹앱입니다.
사진과 영상은 기기 밖으로 전송되지 않고, 측정 수치만 브라우저에 저장됩니다.

자세 인식에는 MediaPipe Pose(Apache-2.0)를 사용합니다. `mp/` 폴더가 그 파일입니다.

참고용 수치이며 의료 진단이 아닙니다.

## 3D 인체 모델

`models/body.glb`는 Z-Anatomy 해부학 모델에서 근육과 뼈를 골라 8개 그룹으로 합치고 웹용으로 단순화한 2차 저작물입니다.
변환에 쓴 스크립트는 `tools/build_body_model.py`입니다.

- Z-Anatomy - The libre 3D atlas of anatomy - CC-BY-SA 4.0
- BodyParts3D - The Database Center for Life Science - CC-BY-SA 2.1 Japan

`models/body.glb`는 CC BY-SA 4.0으로 배포합니다. 자세한 내용은 `models/LICENSE.txt`를 보세요.
