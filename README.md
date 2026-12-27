# AURELLE — The Art of Private Flight

전용기 객실을 선택하고 3D 공간 구성을 바꿔 볼 수 있는 정적 웹 애플리케이션입니다.

## 페이지
- \`index.html\`: 브랜드 도입 페이지
- \`configurator.html\`: 항공기 기종 및 객실 구성 선택 도구
- \`experience.html\`: 기존 주소 호환용 configurator 리다이렉트

## 구성 파일
- \`styles.css\`, \`script.js\`: 브랜드 랜딩 페이지
- \`configurator.css\`, \`configurator.js\`: 3D 구성 도구 UI 및 Three.js 렌더링
- \`aircraft-data.js\`: 첨부된 비교표에서 추출한 기종별 제원 데이터
- \`.github/workflows/pages.yml\`: GitHub Pages 자동 배포
- \`assets/README.md\`: 향후 별도 3D 자산 추가 안내

## 기종 카탈로그 (총 25종)
- 광동체 7종: Airbus A330-200/-300, A350-900, Boeing 787-8/-9/-10, 777-300ER
- 비즈니스젯 11종: Gulfstream G650/G650ER, Bombardier Global 5500/6500/7500/8000, Embraer Phenom 100EX/300E, Praetor 500/600, Lineage 1000E
- 리저널 7종: Embraer E170/E175/E190/E195/E175-E2/E190-E2/E195-E2

## 3D 구성 기능
- 기종 분류 및 상세 모델 선택
- 여객형 / 하이브리드 / 라운지 / 프라이빗 레지던스 구성
- 좌석 배열 및 열 수 조정
- 좌석 제품과 인테리어 소재 팔레트 변경
- 실시간 3D 회전·확대, 상부 시점 전환, 자동 회전
- 브라우저 로컬 저장 및 불러오기
- 구성 JSON 및 3D 화면 PNG 내보내기

3D 렌더링은 Three.js로 객실 내부 형상을 절차적으로 생성합니다. 외부에서 가져온 항공기 CAD 또는 제조사 인증 모델은 아닙니다.

## GitHub Pages
1. 저장소 Settings → Pages에서 Source를 GitHub Actions로 설정합니다.
2. \`main\` 브랜치에 push하면 \`.github/workflows/pages.yml\`이 자동 배포합니다.
3. 사이트: https://2ellkin.github.io/your-private-jet-/

## 데이터 및 정확성 안내
기종과 제원은 사용자가 제공한 \`Star Alliance 주력 쌍발 광동체 제원 비교.xlsx\`의 값으로 입력했습니다. 원본 파일의 주의사항에 따르면 운용사 목록과 제원은 지식 기반 수치로, 항공사별 기단·제조사 자료와 개별 대조되지 않았습니다. 실제 설계나 운항 판단에 사용하기 전에 공식 자료를 별도로 확인해야 합니다.

원본 비교표에는 객실 길이, 객실 높이, 좌석 간격, 실제 좌석 배치 도면이 포함되어 있지 않습니다. 따라서 3D 내부 공간의 길이와 높이, 창문 및 가구 위치는 화면 시각화를 위한 단순화된 비례 값이며 실제 기내 구조나 개조 가능성을 보증하지 않습니다.
