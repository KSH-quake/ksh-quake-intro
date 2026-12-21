// 2024-01-01 노토반도 지진을 실제 지도 위에서 시연한다. 각 장면의 지도는 화면에 보일 때 만든다.
(() => {
    'use strict';

    const TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';
    const EPI = [37.495, 137.27];
    const BASES = ['https://cdn.jsdelivr.net/gh/Ichihai1415/JMA-GIS-GeoJSON@release/', 'https://raw.githubusercontent.com/Ichihai1415/JMA-GIS-GeoJSON/release/'];
    const INT = { '7': '#7b2cbf', '6-': '#d81b60', '5+': '#f0344f', '5-': '#ff7a45', '4': '#ffb347', '3': '#d9dc45' };
    const LG = { 2: '#ffd23f', 3: '#ff8a3d', 4: '#e5383b' };
    const GRADE = { major: '#c01bd6', warn: '#ff4422', watch: '#fadc00' };
    const esc = value => String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = id => document.getElementById(id);

    function makeMap(id, center, zoom) {
        const map = L.map(id, { center, zoom, zoomControl: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, preferCanvas: true, attributionControl: true });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        L.tileLayer(TILE, { maxZoom: 16, attribution: 'Tiles &copy; Esri' }).addTo(map);
        map.createPane('fills').style.zIndex = 350;
        map.createPane('lines').style.zIndex = 380;
        return map;
    }
    const epicenterMarker = map => L.marker(EPI, {
        icon: L.divIcon({ className: 'epi', html: '<svg viewBox="0 0 32 32" width="30" height="30"><path d="M5 5l22 22m0-22L5 27" stroke="#0a0f13" stroke-width="7" stroke-linecap="round"/><path d="M5 5l22 22m0-22L5 27" stroke="#f4f7f9" stroke-width="3.4" stroke-linecap="round"/></svg>', iconSize: [30, 30], iconAnchor: [15, 15] }),
        interactive: false, keyboard: false
    }).addTo(map);

    // 장면이 화면에 들어오면 한 번만 만든다.
    function lazy(sectionId, build) {
        const section = $(sectionId);
        let done = false;
        const run = () => { if (!done) { done = true; build(); } };
        if (!('IntersectionObserver' in window)) { run(); return; }
        new IntersectionObserver((entries, observer) => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); run(); } }, { rootMargin: '300px 0px' }).observe(section);
    }

    const areasPromise = fetch('data/noto-areas.json').then(r => r.json());

    // ------------------------------------------------------------ 1. 지역별 진도
    function buildIntensity() {
        const map = makeMap('map-intensity', [36.6, 137.6], 6);
        epicenterMarker(map);
        let layers = [];
        areasPromise.then(data => {
            const style = feature => {
                const p = feature.properties;
                const strong = p.src === 'area';
                return { fillColor: INT[p.i], fillOpacity: strong ? 0.74 : 0.36, color: '#0a0f13', weight: 0.8, opacity: 0.8 };
            };
            const make = src => L.geoJSON({ type: 'FeatureCollection', features: data.features.filter(f => f.properties.i && f.properties.src === src) }, { pane: 'fills', interactive: false, style });
            const area = make('area').addTo(map);
            const pref = make('pref').addTo(map);
            layers = [pref];
            $('toggle-pref').addEventListener('change', event => { event.target.checked ? pref.addTo(map) : map.removeLayer(pref); });
        }).catch(() => {});
    }

    // ------------------------------------------------------------ 2. 쓰나미 해안선
    const TSUNAMI = {
        '1612': {
            tag: '일본 쓰나미 예보 · 16:12 발표', cls: 'warn',
            groups: [
                ['warn', '쓰나미 경보', ['新潟県上中下越', '佐渡', '富山県', '石川県能登', '石川県加賀']],
                ['watch', '쓰나미 주의보', ['北海道日本海沿岸南部', '青森県日本海沿岸', '秋田県', '山形県', '福井県', '京都府', '兵庫県北部', '鳥取県', '島根県出雲・石見', '隠岐', '山口県日本海沿岸']]
            ]
        },
        '1622': {
            tag: '일본 쓰나미 예보 · 16:22 발표', cls: 'major',
            groups: [
                ['major', '대쓰나미경보', ['石川県能登']],
                ['warn', '쓰나미 경보', ['新潟県上中下越', '佐渡', '富山県', '石川県加賀', '山形県', '福井県', '兵庫県北部']],
                ['watch', '쓰나미 주의보', ['北海道日本海沿岸南部', '青森県日本海沿岸', '秋田県', '京都府', '鳥取県', '島根県出雲・石見', '隠岐', '山口県日本海沿岸']]
            ]
        }
    };
    const KO = {
        '新潟県上中下越': '니가타현 가미에쓰·주에쓰·가에쓰', '佐渡': '사도', '富山県': '도야마현', '石川県能登': '이시카와현 노토', '石川県加賀': '이시카와현 가가',
        '北海道日本海沿岸南部': '홋카이도 동해 연안 남부', '青森県日本海沿岸': '아오모리현 동해 연안', '秋田県': '아키타현', '山形県': '야마가타현', '福井県': '후쿠이현',
        '京都府': '교토부', '兵庫県北部': '효고현 북부', '鳥取県': '돗토리현', '島根県出雲・石見': '시마네현 이즈모·이와미', '隠岐': '오키', '山口県日本海沿岸': '야마구치현 동해 연안'
    };
    const HEIGHT = { '石川県能登': '5m', '新潟県上中下越': '3m' };
    const OBSERVED = [
        { name: '가나자와', cm: 80, at: [36.6, 136.6] }, { name: '사카타', cm: 80, at: [38.92, 139.83] },
        { name: '나나오항', cm: 54, at: [37.05, 136.97] }, { name: '니가타', cm: 31, at: [37.92, 139.06] }
    ];
    const norm = name => String(name).replace(/[・\s]/g, '');

    function buildTsunami() {
        const map = makeMap('map-tsunami', [38.4, 137.2], 6);
        epicenterMarker(map);
        const status = $('tsunami-status');
        const panel = $('tsunami-panel');
        let coastLayer = null;
        let features = null;
        let current = '1612';
        const obsLayer = L.layerGroup();
        OBSERVED.forEach(point => L.marker(point.at, { icon: L.divIcon({ className: 'obs', html: `<b>${point.cm}cm</b><span>${esc(point.name)}</span>`, iconSize: [64, 40], iconAnchor: [32, 20] }), interactive: false, keyboard: false }).addTo(obsLayer));

        function draw() {
            if (coastLayer) map.removeLayer(coastLayer);
            coastLayer = null;
            const config = TSUNAMI[current];
            obsLayer.remove();
            if (current === 'obs') {
                obsLayer.addTo(map);
                $('tsunami-tag').textContent = '일본 쓰나미 관측 · 01-01 ~ 01-02';
                $('tsunami-tag').className = 'hud-tag';
                panel.innerHTML = '<div class="panel-head">관측된 쓰나미 (최대 높이)</div>' + OBSERVED.map(p => `<div class="row"><em>${esc(p.name)}</em><span>${p.cm}cm</span></div>`).join('') + '<div class="row foot"><em>쓰나미 주의보는 1월 2일 10시에 모두 해제</em></div>';
                return;
            }
            $('tsunami-tag').textContent = config.tag;
            $('tsunami-tag').className = 'hud-tag ' + config.cls;
            panel.innerHTML = `<div class="panel-head ${config.cls}">${esc(config.tag)}</div>` + config.groups.map(([kind, title, names]) =>
                `<div class="group g-${kind}"><i></i>${esc(title)}</div>` + names.map(n => `<div class="row"><em>${esc(KO[n] || n)}</em>${HEIGHT[n] && kind !== 'watch' && current === '1622' ? `<span>예상 ${HEIGHT[n]}</span>` : ''}</div>`).join('')).join('');
            if (!features) return;
            const wanted = new Map();
            config.groups.forEach(([kind, , names]) => names.forEach(n => wanted.set(norm(n), kind)));
            const picked = features.filter(f => wanted.has(norm(f.properties.name))).map(f => ({ type: 'Feature', properties: { kind: wanted.get(norm(f.properties.name)) }, geometry: f.geometry }));
            if (!picked.length) { status.hidden = false; status.textContent = '해안선 자료에서 예보구를 찾지 못했습니다.'; return; }
            coastLayer = L.layerGroup([
                L.geoJSON(picked, { pane: 'lines', interactive: false, style: () => ({ color: '#05090c', weight: 8, opacity: 0.55, lineCap: 'round', lineJoin: 'round' }) }),
                L.geoJSON(picked, { pane: 'lines', interactive: false, style: f => ({ color: GRADE[f.properties.kind], weight: 4.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }) })
            ]).addTo(map);
        }

        document.querySelectorAll('#f-tsunami .seg button').forEach(button => button.addEventListener('click', () => {
            document.querySelectorAll('#f-tsunami .seg button').forEach(b => b.classList.toggle('on', b === button));
            current = button.dataset.t;
            draw();
            map.flyTo(current === 'obs' ? [37.6, 137.9] : [38.4, 137.2], current === 'obs' ? 7 : 6, { duration: reduce ? 0 : 0.9 });
        }));
        draw();

        status.hidden = false; status.textContent = '해안선 자료를 받는 중입니다(약 3.5MB)…';
        (async () => {
            for (const base of BASES) {
                try {
                    const response = await fetch(base + 'AreaTsunami_GIS_20190125_1.geojson');
                    if (!response.ok) throw new Error(response.status);
                    features = (await response.json()).features;
                    status.hidden = true;
                    draw();
                    return;
                } catch (error) { /* 다음 주소 */ }
            }
            status.textContent = '해안선 자료를 받지 못해 목록만 보여 드립니다.';
        })();
    }

    // ------------------------------------------------------------ 3. 긴급지진속보(전파 시연)
    const P_SPEED = 7.0;
    const S_SPEED = 4.0;
    const DEPTH = 16;
    const CITIES = [
        { name: '도야마', at: [36.695, 137.214] }, { name: '가나자와', at: [36.561, 136.656] }, { name: '니가타', at: [37.916, 139.036] },
        { name: '나고야', at: [35.181, 136.906] }, { name: '도쿄', at: [35.69, 139.692] }, { name: '오사카', at: [34.686, 135.52] }
    ];
    function km(a, b) {
        const rad = Math.PI / 180;
        const dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) ** 2;
        return 2 * 6371 * Math.asin(Math.sqrt(h));
    }
    const hypo = at => Math.hypot(km(EPI, at), DEPTH);
    const radiusAt = (speed, t) => (speed * t > DEPTH ? Math.sqrt((speed * t) ** 2 - DEPTH ** 2) : 0);

    function buildEew() {
        const map = makeMap('map-eew', [36.3, 137.6], 6);
        epicenterMarker(map);
        const pCircle = L.circle(EPI, { radius: 1, color: '#6aa8ff', weight: 2, fill: false, interactive: false }).addTo(map);
        const sCircle = L.circle(EPI, { radius: 1, color: '#ff6a5a', weight: 2, fillColor: '#ff6a5a', fillOpacity: 0.1, interactive: false }).addTo(map);
        const dots = CITIES.map(city => L.circleMarker(city.at, { radius: 5, color: '#0a0f13', weight: 1.5, fillColor: '#8a9ba7', fillOpacity: 1, interactive: false }).bindTooltip(city.name, { permanent: true, direction: 'right', offset: [6, 0], className: 'city-tip' }).addTo(map));
        const slider = $('eew-time'), out = $('eew-out'), play = $('eew-play'), panel = $('eew-panel');
        let t = 0, playing = !reduce, last = 0, started = false;

        function render() {
            const p = radiusAt(P_SPEED, t), s = radiusAt(S_SPEED, t);
            pCircle.setRadius(Math.max(p * 1000, 1));
            sCircle.setRadius(Math.max(s * 1000, 1));
            slider.value = String(Math.round(t));
            out.textContent = `${Math.round(t)}초`;
            panel.innerHTML = '<div class="panel-head">S파(큰 흔들림) 도착까지</div>' + CITIES.map((city, index) => {
                const arrive = hypo(city.at) / S_SPEED;
                const left = arrive - t;
                const reached = left <= 0;
                dots[index].setStyle({ fillColor: reached ? '#ff6a5a' : '#8a9ba7' });
                return `<div class="row ${reached ? 'hit' : ''}"><em>${esc(city.name)}</em><span>${reached ? '도착' : `약 ${Math.ceil(left)}초 후`}</span></div>`;
            }).join('') + '<div class="row foot"><em>이론 속도 근사값 · 실제와 다를 수 있음</em></div>';
        }
        function frame(now) {
            if (playing) {
                t += (now - last) / 1000 * 4;
                if (t > 150) t = 0;
                render();
            }
            last = now;
            requestAnimationFrame(frame);
        }
        slider.addEventListener('input', () => { t = Number(slider.value); playing = false; play.textContent = '재생'; render(); });
        play.addEventListener('click', () => { playing = !playing; play.textContent = playing ? '일시정지' : '재생'; if (playing && t >= 150) t = 0; });
        play.textContent = playing ? '일시정지' : '재생';
        render();
        requestAnimationFrame(now => { last = now; frame(now); });
    }

    // ------------------------------------------------------------ 4. 장주기 지진동
    function buildLong() {
        const map = makeMap('map-long', [36.8, 137.9], 6);
        epicenterMarker(map);
        areasPromise.then(data => {
            L.geoJSON({ type: 'FeatureCollection', features: data.features.filter(f => f.properties.lg >= 2) }, {
                pane: 'fills', interactive: false,
                style: f => ({ fillColor: LG[f.properties.lg], fillOpacity: 0.7, color: '#0a0f13', weight: 0.8, opacity: 0.8 })
            }).addTo(map);
        }).catch(() => {});
    }

    function start() {
        if (!window.L) {
            document.querySelectorAll('.demo').forEach(demo => demo.insertAdjacentHTML('beforeend', '<p class="fail">지도를 불러오지 못했습니다. 네트워크 상태를 확인하고 새로고침해 주세요.</p>'));
            return;
        }
        lazy('f-intensity', buildIntensity);
        lazy('f-tsunami', buildTsunami);
        lazy('f-eew', buildEew);
        lazy('f-long', buildLong);
    }
    start();
})();
