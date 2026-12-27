# AURELLE — The Art of Private Flight

전용기 인테리어 3D 체험 웹사이트의 브랜드 도입 페이지 프로토타입입니다. HTML/CSS/JavaScript로 구성되어 별도 빌드 도구 없이 GitHub Pages에 배포할 수 있습니다.

## 파일 구성
- \`index.html\`: 브랜드 인트로, 히어로, 브랜드 철학, 객실 소개, 소재 선택, 3D 체험 진입
- \`styles.css\`: 반응형 디자인과 모션
- \`script.js\`: 모바일 메뉴, 스크롤 리빌, 히어로 패럴랙스, 소재 선택
- \`experience.html\`: \`<model-viewer>\` 기반 객실 3D 뷰어
- \`assets/private-cabin.glb\`: 실제 3D 모델을 넣을 위치

## GitHub Pages
저장소에는 \`.github/workflows/pages.yml\`이 포함되어 있습니다. 기본 브랜치 \`main\`에 push하면 GitHub Actions가 사이트를 배포합니다.

1. 저장소 Settings → Pages에서 Build and deployment의 Source를 **GitHub Actions**로 선택합니다.
2. Actions 탭에서 배포 워크플로의 완료 여부를 확인합니다.
3. 공개 주소는 \`https://2ellkin.github.io/your-private-jet-/\` 입니다.

## 실제 3D 모델 연결
1. 전용기 내부를 모델링한 GLB 파일을 준비합니다.
2. 파일명을 \`private-cabin.glb\`로 지정합니다.
3. 저장소의 \`assets/private-cabin.glb\` 경로에 업로드합니다.
4. 모델 크기와 중심축에 따라 \`experience.html\`의 \`camera-orbit\`, \`camera-target\`, \`field-of-view\`를 조정합니다.

현재 실제 3D 모델은 포함되어 있지 않아 모델 추가 전까지 프리뷰 이미지와 안내 문구가 표시됩니다.

## 이미지 및 브랜드 안내
- AURELLE은 현재 콘셉트용 가상 브랜드명입니다.
- 객실 공간은 디자인 예시이며 특정 기종의 실제 배치나 사양을 의미하지 않습니다.
- 예시 이미지는 Pexels에서 원격으로 불러옵니다. 운영 또는 상업적 배포 전 이미지별 라이선스와 최신 이용 조건을 확인하고, 직접 제작한 렌더링 이미지로 교체하는 것을 권장합니다.
- 사용 폰트는 Google Fonts의 Cormorant Garamond, Manrope, Noto Sans KR입니다.
