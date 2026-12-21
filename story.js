// 2024-01-01 노토반도 지진(일본 기상청 발표)을 실제 지도 위에 단계별로 재현한다.
(() => {
    'use strict';

    // 일본 기상청 진도 계급 색(KSH QUAKE 앱과 같은 색).
    const LEVELS = {
        '5+': { label: '5강', color: '#f0344f', text: '#ffffff' },
        '6-': { label: '6약', color: '#d81b60', text: '#ffffff' },
        '7': { label: '7', color: '#7b2cbf', text: '#ffffff' }
    };
    const AREA_KO = {
        '石川県能登': '이시카와현 노토', '石川県加賀': '이시카와현 가가',
        '新潟県上越': '니가타현 조에쓰', '新潟県中越': '니가타현 주에쓰', '新潟県下越': '니가타현 가에쓰', '新潟県佐渡': '니가타현 사도',
        '富山県東部': '도야마현 동부', '富山県西部': '도야마현 서부', '福井県嶺北': '후쿠이현 레이호쿠'
    };
    const EPICENTER = [37.5, 137.3];
    const TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';

    // 쓰나미 관측값(최대): 일본 기상청 지진·화산월보, 위키백과 정리표. 좌표는 지명(도시) 위치.
    const OBSERVED = [
        { name: '가나자와', cm: 80, at: [36.6, 136.6] },
        { name: '사카타', cm: 80, at: [38.92, 139.83] },
        { name: '나나오항', cm: 54, at: [37.05, 136.97] },
        { name: '니가타', cm: 31, at: [37.92, 139.06] }
    ];

    const PANELS = {
        2: {
            head: '일본 쓰나미 예보 · 16:12 발표', cls: 'h-warn',
            groups: [
                { cls: 'g-warn', title: '쓰나미 경보', rows: ['니가타현 가미에쓰·주에쓰·가에쓰', '사도', '도야마현', '이시카와현 노토', '이시카와현 가가'] },
                { cls: 'g-note', title: '쓰나미 주의보', rows: ['홋카이도 동해 연안 남부', '아오모리현 동해 연안', '아키타현 · 야마가타현', '후쿠이현 · 교토부 · 효고현 북부', '돗토리현 · 시마네현 · 오키', '야마구치현 동해 연안'] }
            ]
        },
        3: {
            head: '일본 쓰나미 예보 · 16:22 발표', cls: 'h-major',
            groups: [
                { cls: 'g-major', title: '대쓰나미경보', rows: [['이시카와현 노토', '예상 5m']] },
                { cls: 'g-warn', title: '쓰나미 경보', rows: [['니가타현 가미에쓰·주에쓰·가에쓰', '예상 3m'], '사도 · 도야마현 · 이시카와현 가가', '야마가타현 · 후쿠이현 · 효고현 북부'] }
            ]
        }
    };

    const stage = document.getElementById('stage');
    const hud = document.getElementById('hud');
    const hudTag = document.getElementById('hud-tag');
    const hudInt = document.getElementById('hud-int');
    const hudFoot = document.getElementById('hud-foot');
    const panel = document.getElementById('panel');
    const noteEl = document.getElementById('stage-note');
    const escapeText = value => String(value).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));

    function panelHtml(config) {
        return `<div class="panel-head ${config.cls}">${escapeText(config.head)}</div>` + config.groups.map(group => `
            <div class="group ${group.cls}"><i></i>${escapeText(group.title)}</div>
            ${group.rows.map(row => Array.isArray(row)
                ? `<div class="row"><em>${escapeText(row[0])}</em><span>${escapeText(row[1])}</span></div>`
                : `<div class="row"><em>${escapeText(row)}</em></div>`).join('')}`).join('');
    }

    function areaPanelHtml(features) {
        const order = ['7', '6-', '5+'];
        return '<div class="panel-head h-area">지역별 관측진도 (JMA)</div>' + order.map(key => {
            const rows = features.filter(feature => feature.properties.level === key);
            if (!rows.length) return '';
            const level = LEVELS[key];
            return `<div class="group" style="--c:${level.color}"><i></i>진도 ${escapeText(level.label)} 지역</div>` +
                rows.map(feature => `<div class="row"><em>${escapeText(AREA_KO[feature.properties.name] || feature.properties.name)}</em></div>`).join('');
        }).join('');
    }

    function start() {
        if (!window.L) { document.getElementById('stage-fail').hidden = false; return; }
        const map = L.map('stage-map', { center: EPICENTER, zoom: 6, zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: true, doubleClickZoom: false, boxZoom: false, keyboard: false, preferCanvas: true });
        L.control.zoom({ position: 'bottomright' }).addTo(map);
        const tiles = L.tileLayer(TILE, { maxZoom: 16, attribution: 'Tiles &copy; Esri' }).addTo(map);
        let tileErrors = 0;
        tiles.on('tileerror', () => { if (++tileErrors === 6) document.getElementById('stage-fail').hidden = false; });
        tiles.on('tileload', () => { document.getElementById('stage-fail').hidden = true; });

        map.createPane('areas').style.zIndex = 350;
        const epicenter = L.marker(EPICENTER, {
            icon: L.divIcon({ className: 'epi', html: '<svg viewBox="0 0 32 32" width="30" height="30"><path d="M5 5l22 22m0-22L5 27" stroke="#0a0f13" stroke-width="7" stroke-linecap="round"/><path d="M5 5l22 22m0-22L5 27" stroke="#f4f7f9" stroke-width="3.4" stroke-linecap="round"/></svg>', iconSize: [30, 30], iconAnchor: [15, 15] }),
            interactive: false, keyboard: false
        }).addTo(map);
        const observedLayer = L.layerGroup();
        OBSERVED.forEach(point => {
            L.marker(point.at, {
                icon: L.divIcon({ className: 'obs', html: `<b>${point.cm}cm</b><span>${escapeText(point.name)}</span>`, iconSize: [64, 40], iconAnchor: [32, 20] }),
                interactive: false, keyboard: false
            }).addTo(observedLayer);
        });

        let areaLayer = null;
        let features = [];
        const areasReady = fetch('data/noto-areas.json').then(r => r.json()).then(data => {
            features = data.features;
            areaLayer = L.geoJSON(data, {
                pane: 'areas', interactive: false,
                style: feature => ({ fillColor: LEVELS[feature.properties.level].color, fillOpacity: 0, color: '#0a0f13', weight: 1, opacity: 0 })
            }).addTo(map);
        }).catch(() => { /* 구역을 못 받으면 지도만 보인다 */ });

        const setAreas = visible => {
            if (!areaLayer) return;
            areaLayer.eachLayer(layer => layer.setStyle({ fillOpacity: visible === 'strong' ? 0.72 : visible === 'faint' ? 0.22 : 0, opacity: visible === 'strong' ? 0.9 : visible === 'faint' ? 0.3 : 0 }));
        };
        const view = (center, zoom) => map.flyTo(center, zoom, { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1.1 });

        const narrow = () => matchMedia('(max-width: 900px)').matches;
        function scene(id) {
            hud.hidden = id === 0;
            panel.hidden = id === 0;
            observedLayer.remove();
            if (id === 0) { setAreas('none'); view(EPICENTER, 6); return; }
            hudTag.textContent = id === 1 ? '일본 각지의 진도정보 · 01-01 16:10 발생' : id === 4 ? '일본 쓰나미 관측 · 01-01 ~ 01-02' : '일본 쓰나미 예보';
            hudTag.className = 'hud-tag' + (id >= 3 ? ' major' : '');
            hudInt.style.setProperty('--c', LEVELS['7'].color);
            hudInt.style.color = LEVELS['7'].text;
            hudInt.querySelector('b').textContent = '7';
            hudFoot.textContent = id === 1 ? '장주기 지진동 계급 4 (이시카와현)' : id === 3 ? '대쓰나미경보 발표 중 (이시카와현 노토)' : id === 4 ? '쓰나미 주의보는 1월 2일 10시에 모두 해제' : '쓰나미 경보·주의보 발표 중';
            if (id === 1) {
                setAreas('strong');
                panel.innerHTML = areaPanelHtml(features);
                view([37.2, 138.0], narrow() ? 6 : 7);
            } else if (id === 2 || id === 3) {
                setAreas('faint');
                panel.innerHTML = panelHtml(PANELS[id]);
                view([38.3, 137.0], narrow() ? 5 : 6);
            } else {
                setAreas('faint');
                observedLayer.addTo(map);
                panel.innerHTML = '<div class="panel-head h-area">관측된 쓰나미 (최대 높이)</div>' + OBSERVED.map(point => `<div class="row"><em>${escapeText(point.name)}</em><span>${point.cm}cm</span></div>`).join('') + '<div class="row foot"><em>출처: 일본 기상청</em></div>';
                view([37.6, 137.9], narrow() ? 6 : 7);
            }
        }

        // 좁은 화면에서는 지도가 작아 패널이 가리므로, 같은 내용을 각 단계 글 아래에 붙여 보여 준다.
        function buildInline() {
            const htmlByScene = {
                1: areaPanelHtml(features), 2: panelHtml(PANELS[2]), 3: panelHtml(PANELS[3]),
                4: '<div class="panel-head h-area">관측된 쓰나미 (최대 높이)</div>' + OBSERVED.map(point => `<div class="row"><em>${escapeText(point.name)}</em><span>${point.cm}cm</span></div>`).join('') + '<div class="row foot"><em>출처: 일본 기상청</em></div>'
            };
            document.querySelectorAll('.step').forEach(step => {
                if (step.querySelector('.inline-panel')) return;
                const box = document.createElement('div');
                box.className = 'inline-panel';
                box.innerHTML = htmlByScene[step.dataset.scene] || '';
                step.appendChild(box);
            });
        }
        areasReady.then(() => { buildInline(); scene(current); });
        let current = 0;
        const steps = [...document.querySelectorAll('.step')];
        const io = new IntersectionObserver(entries => {
            entries.forEach(entry => entry.target.classList.toggle('on', entry.isIntersecting));
            const active = steps.filter(step => step.classList.contains('on')).pop();
            const next = active ? Number(active.dataset.scene) : 0;
            if (next !== current) { current = next; scene(current); }
        }, { rootMargin: '-35% 0px -45% 0px' });
        steps.forEach(step => io.observe(step));
        // 맨 위로 돌아오면 소개 장면으로
        const intro = document.querySelector('.intro');
        new IntersectionObserver(entries => { if (entries[0].isIntersecting && current !== 0) { current = 0; steps.forEach(s => s.classList.remove('on')); scene(0); } }, { rootMargin: '0px 0px -40% 0px' }).observe(intro);
        scene(0);
        window.addEventListener('resize', () => map.invalidateSize());
    }

    start();
})();
