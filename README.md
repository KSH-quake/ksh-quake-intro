# KSH QUAKE 소개 페이지

[KSH QUAKE](https://github.com/KSH-quake/KSH-quake) 대시보드를 소개하는 정적 페이지입니다. 빌드 없이 `index.html`, `style.css`, `story.js`, `favicon.svg`, `data/noto-areas.json`을 그대로 올리면 됩니다.

- 2024-01-01 노토반도 지진을 실제 지도(Esri 타일, Leaflet)와 공개 자료로 단계별 재현합니다. 실시간 정보가 아닙니다.
- 진도: 국토교통성 「令和6年能登半島地震における被害と対応について」의 각지 진도(5강 이상)를 세분구역별 최댓값으로 정리. 5강 미만 지역은 자료가 없어 칠하지 않았습니다.
- 지진 요소·쓰나미 경보·관측값: 일본 기상청 「地震・火山月報」, 「令和6年能登半島地震等の関連情報」.
- 세분구역 경계: 기상청 GIS 자료를 Ichihai1415/JMA-GIS-GeoJSON(CC BY 4.0)에서 단순화(`data/noto-areas.json`).
- 대시보드 링크는 `data-app-link` 속성이 붙은 `<a>` 세 곳입니다. 주소가 다르면 세 곳의 `href`를 바꾸세요.
