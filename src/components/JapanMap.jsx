import { useMemo, useRef, useEffect, useState, useCallback } from "react";
import japanSvg from "../lib/japanMapSvg";
import { computeMapStats, colorLevel, LEVEL_COLORS, PREFECTURES, REGIONS, nextTargetRegion, regionToCode } from "../lib/japanMap";

// code -> 地區顯示名（宮城縣(東北) 用）
const REGION_NAME_BY_CODE = (() => {
  const m = {};
  for (const r of REGIONS) for (const c of r.codes) m[c] = r.name;
  return m;
})();

// 日本地圖「制霸」頁：可縮放地圖 + 縣名標籤 + 選取高亮 + 制霸進度 + 地區進度 + 縣份排行
export default function JapanMap({ sakes, onOpen }) {
  const gold = "#c9922a";
  const stats = useMemo(() => computeMapStats(sakes), [sakes]);

  // 每縣 code -> 該縣喝過的酒清單
  const sakesByCode = useMemo(() => {
    const m = {};
    for (const s of sakes || []) {
      const code = regionToCode((s.info || {}).region);
      if (code == null) continue;
      (m[code] = m[code] || []).push(s);
    }
    return m;
  }, [sakes]);

  const svgHostRef = useRef(null);
  const viewportRef = useRef(null);
  const svgElRef = useRef(null);
  const [picked, setPicked] = useState(null); // { code, name, ja, count }
  const pickedRef = useRef(null);
  const pickedCardRef = useRef(null);

  // 縮放 / 平移狀態
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const [, force] = useState(0); // 觸發重繪 transform
  // 螢幕座標 = 世界座標 * scale + translate(tx,ty)。以此實作「以手勢中點為錨點」的縮放+平移。
  const applyTransform = useCallback(() => {
    const host = svgHostRef.current;
    if (!host) return;
    const { x, y } = panRef.current;
    host.style.transform = `translate(${x}px, ${y}px) scale(${zoomRef.current})`;
    updateLabels();
  }, []);

  // 限制平移範圍：地圖縮放後不可被拖出容器太多（至少保留可見）
  const clampPanXY = () => {
    const vp = viewportRef.current, host = svgHostRef.current;
    if (!vp || !host) return;
    const z = zoomRef.current;
    const w = vp.clientWidth, h = vp.clientHeight;
    // 內容在 scale 後的尺寸（host 寬=容器寬，正方形 aspect）
    const contentW = w * z, contentH = h * z;
    // tx 範圍：[w - contentW, 0]；z=1 時只能是 0
    const minX = Math.min(0, w - contentW);
    const minY = Math.min(0, h - contentH);
    panRef.current.x = Math.max(minX, Math.min(0, panRef.current.x));
    panRef.current.y = Math.max(minY, Math.min(0, panRef.current.y));
  };

  // 依縮放倍率更新標籤：字體反向縮放（看起來大小固定），縮放越大顯示越多縣
  const updateLabels = useCallback(() => {
    const svg = svgElRef.current;
    if (!svg) return;
    const z = zoomRef.current;
    // 顯示門檻：z<1.25 只顯示大縣(area 大的)；z 越大門檻越低，逐一浮現
    // areaRank: 0(最大) ~ 46(最小)，用 data-arearank 存
    svg.querySelectorAll("text.pref-label").forEach(t => {
      const rank = Number(t.getAttribute("data-arearank")) || 0;
      // z=1 時顯示前 ~8 大；z=2 顯示前 ~24；z>=3 全顯示
      // 顯示策略：低倍率先顯示大縣，放大後全部顯示。
      let showN;
      if (z < 1.25) showN = 14;
      else if (z < 1.8) showN = 30;
      else showN = 47;               // 1.8× 以上全部 47 縣都顯示
      const visible = rank < showN;
      t.setAttribute("opacity", visible ? "1" : "0");
      // 字級：基準約 34 單位（螢幕 ~13px）。指數 0.7 → 放大時字只略增，
      // 地圖放更多、字放較少，密集區會逐漸分開、減少重疊。
      const fs = 34 / Math.pow(z, 0.7);
      t.setAttribute("font-size", String(fs));
      t.setAttribute("stroke-width", String(fs * 0.18));
    });
  }, []);

  // 高亮選取的縣
  const highlightPicked = useCallback((code) => {
    const svg = svgElRef.current;
    if (!svg) return;
    const labelLayer = svg.querySelector(".label-layer");
    svg.querySelectorAll("g[data-code]").forEach(g => {
      const c = Number(g.getAttribute("data-code"));
      const baseFill = g.getAttribute("data-fill") || LEVEL_COLORS[0];
      const isSel = c === code;
      g.querySelectorAll("polygon, path").forEach(el => {
        el.setAttribute("fill", isSel ? "#f4d47a" : baseFill);       // 選取：明亮暖金
        el.setAttribute("stroke", isSel ? "#fff2cf" : "#0e0a06");    // 選取：亮描邊
        el.setAttribute("stroke-width", isSel ? "2.4" : "0.6");
      });
      // 選取的縣浮到「色塊層」最上（但仍在文字層之下，所以不會蓋到任何字）
      if (isSel && g.parentNode && labelLayer) g.parentNode.insertBefore(g, labelLayer);
    });
    // 標籤：選取的縣字體加粗、描邊加深，但維持白字（任何底色上都清楚）
    svg.querySelectorAll("text.pref-label").forEach(t => {
      const c = Number(t.getAttribute("data-code"));
      const sel = c === code;
      t.setAttribute("fill", "#ffffff");
      t.setAttribute("stroke", sel ? "#5a3d12" : "#1a120a"); // 選取縣是亮金底，用深金描邊讓白字更立體
      t.setAttribute("font-weight", sel ? "900" : "700");
    });
  }, []);

  // 選一個縣（地圖或排行共用）
  const selectPrefecture = useCallback((code) => {
    const p = PREFECTURES[code];
    const count = stats.perCode[code] || 0;
    const next = { code, name: p.zh, ja: p.ja, count };
    pickedRef.current = next;
    setPicked(next);
    highlightPicked(code);
  }, [stats, highlightPicked]);

  // 注入 SVG、著色、加標籤、掛事件
  useEffect(() => {
    const host = svgHostRef.current;
    if (!host) return;
    host.innerHTML = japanSvg;
    const svg = host.querySelector("svg");
    if (!svg) return;
    svgElRef.current = svg;
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.display = "block";

    // 輔助線調暗
    svg.querySelectorAll(".boundary-line, line").forEach(el => {
      el.setAttribute("stroke", "#3a3025");
      el.setAttribute("stroke-width", "1");
    });

    // 著色 + 記錄基礎色 + 點擊
    const groups = Array.from(svg.querySelectorAll("g.prefecture, g[data-code]"));
    const areas = []; // 計算面積排名（決定標籤浮現順序）
    groups.forEach(g => {
      const code = Number(g.getAttribute("data-code"));
      if (!code) return;
      const count = stats.perCode[code] || 0;
      const fill = LEVEL_COLORS[colorLevel(count, stats.maxCount)];
      g.setAttribute("data-fill", fill);
      g.querySelectorAll("polygon, path").forEach(el => {
        el.setAttribute("fill", fill);
        el.setAttribute("stroke", "#0e0a06");
        el.setAttribute("stroke-width", "0.6");
      });
      g.style.cursor = "pointer";
      g.onclick = (e) => { e.stopPropagation(); selectPrefecture(code); };
      // 取得該縣 translate（用於換算全域座標）
      let tr = { x: 0, y: 0 };
      const trm = (g.getAttribute("transform") || "").match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)/);
      if (trm) tr = { x: parseFloat(trm[1]), y: parseFloat(trm[2]) };
      let bbox = null;
      try { bbox = g.getBBox(); } catch { bbox = null; }
      // 標籤定位改用「面積最大的子圖形(本島)」中心，而非整體 bbox 中心。
      // 否則像鹿兒島、長崎、東京都這種含遠方離島的縣，整體 bbox 中心會被離島拉到海上。
      let labelBox = bbox;
      let maxA = 0;
      g.querySelectorAll("polygon, path").forEach(el => {
        let b = null;
        try { b = el.getBBox(); } catch { b = null; }
        if (!b) return;
        const a = b.width * b.height;
        if (a > maxA) { maxA = a; labelBox = b; }
      });
      areas.push({ code, g, bbox, labelBox, tr, area: bbox ? bbox.width * bbox.height : 0 });
    });

    // 所有縣名放進「單一最上層文字圖層」，這樣字永遠不會被任何縣的色塊（含選取浮起的縣）蓋住
    const labelLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    labelLayer.setAttribute("class", "label-layer");
    labelLayer.setAttribute("pointer-events", "none");

    // 面積大到小排名（決定低倍率時先顯示哪些）
    areas.sort((a, b) => b.area - a.area);
    areas.forEach((a, rank) => {
      if (!a.bbox) return;
      // 全域座標 = 本島(最大子圖形) bbox 中心 + 該縣 translate
      const lb = a.labelBox || a.bbox;
      const cx = lb.x + lb.width / 2 + a.tr.x;
      const cy = lb.y + lb.height / 2 + a.tr.y;
      const p = PREFECTURES[a.code];
      const label = p.zh.replace(/[縣県]$/, "");
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("class", "pref-label");
      t.setAttribute("data-code", String(a.code));
      t.setAttribute("data-arearank", String(rank));
      t.setAttribute("x", String(cx));
      t.setAttribute("y", String(cy));
      t.setAttribute("text-anchor", "middle");
      t.setAttribute("dominant-baseline", "central");
      t.setAttribute("font-size", "34");
      t.setAttribute("font-weight", "700");
      t.setAttribute("fill", "#f4ecd8");
      t.setAttribute("stroke", "#1a120a");
      t.setAttribute("stroke-width", "5.4");
      t.setAttribute("paint-order", "stroke");
      t.setAttribute("pointer-events", "none");
      t.setAttribute("opacity", "0");
      t.style.fontFamily = '"Noto Serif TC", serif';
      t.textContent = label;
      labelLayer.appendChild(t);
    });
    // 放進 .prefectures 群組內當最後一個子元素：繼承和各縣相同的外層 transform，
    // 座標才會對齊；且因為是最後一個子元素，永遠畫在所有縣色塊之上（不被遮蔽）。
    const prefLayer = svg.querySelector("g.prefectures") || svg;
    prefLayer.appendChild(labelLayer);

    // 還原之前選取（資料變動時）
    if (pickedRef.current) highlightPicked(pickedRef.current.code);
    updateLabels();
  }, [stats, selectPrefecture, highlightPicked, updateLabels]);

  // ── 以容器某點(screen x,y)為錨縮放到 newZoom：錨點下的世界座標在縮放後維持不動 ──
  const zoomAtPoint = (newZoom, screenX, screenY) => {
    newZoom = Math.max(1, Math.min(6, newZoom));
    const z0 = zoomRef.current;
    const { x: tx, y: ty } = panRef.current;
    // 錨點對應的世界座標：world = (screen - t) / z0
    const worldX = (screenX - tx) / z0;
    const worldY = (screenY - ty) / z0;
    // 縮放後要讓同一 world 仍落在同一 screen：t' = screen - world * newZoom
    panRef.current.x = screenX - worldX * newZoom;
    panRef.current.y = screenY - worldY * newZoom;
    zoomRef.current = newZoom;
    setZoom(newZoom);
    clampPanXY();
    applyTransform();
  };
  // 按鈕：以容器中心為錨
  const zoomByButton = (delta) => {
    const vp = viewportRef.current;
    const cx = vp ? vp.clientWidth / 2 : 150;
    const cy = vp ? vp.clientHeight / 2 : 150;
    zoomAtPoint(zoomRef.current + delta, cx, cy);
  };
  const zoomIn = () => zoomByButton(0.7);
  const zoomOut = () => zoomByButton(-0.7);
  const resetZoom = () => { zoomRef.current = 1; setZoom(1); panRef.current = { x: 0, y: 0 }; applyTransform(); };

  // ── 觸控：單指拖曳平移、雙指捏放（同時平移，以中點為錨，像看照片）──
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const pointers = new Map();
    let pinch = null;   // { startDist, startZoom, startMid{x,y}, startPan{x,y} }
    let lastX = 0, lastY = 0, dragging = false;

    const rectXY = (e) => {
      const r = vp.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const midOf = () => {
      const pts = [...pointers.values()];
      return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    };
    const distOf = () => {
      const pts = [...pointers.values()];
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onDown = (e) => {
      vp.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, rectXY(e));
      if (pointers.size === 1) {
        dragging = true;
        const p = rectXY(e); lastX = p.x; lastY = p.y;
      } else if (pointers.size === 2) {
        dragging = false;
        pinch = { startDist: distOf(), startZoom: zoomRef.current, startMid: midOf(), startPan: { ...panRef.current } };
      }
    };

    const onMove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, rectXY(e));

      if (pointers.size >= 2 && pinch) {
        const dist = distOf();
        const mid = midOf();
        let z = pinch.startZoom * (dist / (pinch.startDist || 1));
        z = Math.max(1, Math.min(6, z));
        // 錨點 = 起始中點對應的世界座標（用起始 pan/zoom 算），縮放後維持在「現在的中點」
        const worldX = (pinch.startMid.x - pinch.startPan.x) / pinch.startZoom;
        const worldY = (pinch.startMid.y - pinch.startPan.y) / pinch.startZoom;
        panRef.current.x = mid.x - worldX * z;   // 同時跟著中點平移
        panRef.current.y = mid.y - worldY * z;
        zoomRef.current = z; setZoom(z);
        clampPanXY(); applyTransform();
        e.preventDefault();
      } else if (dragging && pointers.size === 1 && zoomRef.current > 1.001) {
        const p = rectXY(e);
        panRef.current.x += p.x - lastX;
        panRef.current.y += p.y - lastY;
        lastX = p.x; lastY = p.y;
        clampPanXY(); applyTransform();
        e.preventDefault();
      }
    };

    const onUp = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (pointers.size === 1) {
        // 從雙指放開剩一指，接續拖曳：重設基準點避免跳動
        const p = [...pointers.values()][0];
        lastX = p.x; lastY = p.y; dragging = true;
      }
      if (pointers.size === 0) dragging = false;
    };

    vp.addEventListener("pointerdown", onDown);
    vp.addEventListener("pointermove", onMove, { passive: false });
    vp.addEventListener("pointerup", onUp);
    vp.addEventListener("pointercancel", onUp);
    return () => {
      vp.removeEventListener("pointerdown", onDown);
      vp.removeEventListener("pointermove", onMove);
      vp.removeEventListener("pointerup", onUp);
      vp.removeEventListener("pointercancel", onUp);
    };
  }, [applyTransform]);

  const target = nextTargetRegion(stats.regionProgress);
  const pct = Math.round((stats.conquered / stats.total) * 100);

  // 點縣份（地圖或排行）後，把酒單捲進視野
  const pickAndScroll = (code) => {
    selectPrefecture(code);
    setTimeout(() => pickedCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const btnStyle = { width: 38, height: 38, borderRadius: 10, background: "rgba(14,10,6,0.85)", border: "1px solid rgba(201,146,42,0.35)", color: gold, fontSize: 18, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", backdropFilter: "blur(4px)" };

  return (
    <div className="fade-in">
      <div className="mincho" style={{ fontSize: 20, color: gold, marginBottom: 4 }}>日本制霸地圖</div>
      <div style={{ fontSize: 12, color: "#8a7055", marginBottom: 16 }}>
        喝過的縣份會點亮，顏色越深代表越多支 · 雙指縮放或用 ＋/－ 放大看縣名
      </div>

      {/* 制霸進度卡 */}
      <div style={{ background: "rgba(201,146,42,0.08)", border: "1px solid rgba(201,146,42,0.25)", borderRadius: 14, padding: "16px 18px", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span className="mincho" style={{ fontSize: 34, fontWeight: 800, color: "var(--ink)" }}>{stats.conquered}</span>
          <span style={{ fontSize: 15, color: "#8a7055" }}>/ {stats.total} 都道府縣</span>
          <span style={{ marginLeft: "auto", fontSize: 13, color: gold, fontWeight: 700 }}>{pct}%</span>
        </div>
        <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: 99, height: 7, marginTop: 10, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg,${gold},#e8b84b)`, borderRadius: 99, transition: "width .5s" }} />
        </div>
        {target && (
          <div style={{ fontSize: 13, color: "var(--ink-soft)", marginTop: 10 }}>
            再 <span style={{ color: gold, fontWeight: 700 }}>{target.total - target.done}</span> 縣即可制霸「{target.name}」
          </div>
        )}
        {stats.conquered === stats.total && (
          <div style={{ fontSize: 13, color: gold, marginTop: 10, fontWeight: 700 }}>🎉 全國制霸達成！</div>
        )}
      </div>

      {/* 地圖（可縮放／平移） */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--line)", borderRadius: 14, padding: 10, marginBottom: 8 }}>
        <div
          ref={viewportRef}
          style={{ position: "relative", width: "100%", overflow: "hidden", borderRadius: 10, touchAction: "none", aspectRatio: "1 / 1", background: "#0e0a06" }}
        >
          <div ref={svgHostRef} style={{ width: "100%", transformOrigin: "0 0" }} />
          {/* 縮放控制按鈕 */}
          <div style={{ position: "absolute", right: 10, bottom: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={btnStyle} onClick={zoomIn}>＋</div>
            <div style={btnStyle} onClick={zoomOut}>－</div>
            {zoom > 1.01 && <div style={{ ...btnStyle, fontSize: 12 }} onClick={resetZoom}>重置</div>}
          </div>
          {/* 目前倍率 */}
          {zoom > 1.01 && (
            <div style={{ position: "absolute", left: 10, bottom: 10, fontSize: 11, color: "#bba080", background: "rgba(14,10,6,0.7)", padding: "3px 8px", borderRadius: 7 }}>
              {zoom.toFixed(1)}×
            </div>
          )}
        </div>
        {/* 圖例 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: 10, color: "#665a44" }}>少</span>
          {[1, 2, 3, 4].map(l => (
            <span key={l} style={{ width: 20, height: 9, borderRadius: 2, background: LEVEL_COLORS[l], display: "inline-block" }} />
          ))}
          <span style={{ fontSize: 10, color: "#665a44" }}>多</span>
        </div>
      </div>

      {/* 點選的縣：支數 + 酒名清單 */}
      {picked && (
        <div ref={pickedCardRef} style={{ background: "rgba(201,146,42,0.07)", border: "1px solid rgba(201,146,42,0.22)", borderRadius: 12, padding: "13px 15px", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: picked.count > 0 ? 10 : 0 }}>
            <span style={{ fontSize: 14, color: "var(--ink)", fontWeight: 600 }}>
              {picked.name}（{picked.ja}）
              <span style={{ fontSize: 11, color: "#8a7055", marginLeft: 6 }}>{REGION_NAME_BY_CODE[picked.code]}</span>
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {picked.count > 0
                ? <span style={{ fontSize: 13, color: gold, fontWeight: 700 }}>{picked.count} 支</span>
                : <span style={{ fontSize: 12, color: "#8a7055" }}>尚未喝過</span>}
              <button onClick={() => { setPicked(null); pickedRef.current = null; highlightPicked(-1); }} style={{ background: "none", border: "none", color: "#8a7055", fontSize: 14, cursor: "pointer", lineHeight: 1 }}>✕</button>
            </div>
          </div>
          {picked.count > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {(sakesByCode[picked.code] || []).map(s => {
                const i = s.info || {};
                return (
                  <div
                    key={s.id}
                    onClick={() => onOpen && onOpen(s)}
                    style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.03)", borderRadius: 9, padding: "9px 11px", cursor: onOpen ? "pointer" : "default" }}
                  >
                    {s.imageUrl
                      ? <img src={s.imageUrl} alt="" loading="lazy" decoding="async" style={{ width: 30, height: 38, objectFit: "cover", borderRadius: 5, flexShrink: 0 }} />
                      : <div style={{ width: 30, height: 38, borderRadius: 5, background: "rgba(201,146,42,0.12)", flexShrink: 0 }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="mincho" style={{ fontSize: 13, color: "var(--ink)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.name || "未知酒款"}</div>
                      {i.brewery && <div style={{ fontSize: 10, color: "#8a7055", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.brewery}</div>}
                    </div>
                    {onOpen && <span style={{ fontSize: 14, color: "#5a5042", flexShrink: 0 }}>›</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 八大地區進度 */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 13, color: gold, letterSpacing: 1, marginBottom: 10 }}>地區進度</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 16px" }}>
          {stats.regionProgress.map(r => (
            <div key={r.key}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: "var(--ink)" }}>{r.name}</span>
                <span style={{ color: r.done > 0 ? gold : "#665a44" }}>{r.done}/{r.total}</span>
              </div>
              <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 99, height: 4 }}>
                <div style={{ height: "100%", width: `${(r.done / r.total) * 100}%`, background: gold, borderRadius: 99, transition: "width .4s" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 縣份排行（可點，列出該縣的酒） */}
      {stats.ranking.length > 0 && (
        <div>
          <div style={{ fontSize: 13, color: gold, letterSpacing: 1, marginBottom: 10 }}>縣份排行 <span style={{ fontSize: 11, color: "#665a44", fontWeight: 400 }}>· 點縣份看酒單</span></div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {stats.ranking.map((r, idx) => (
              <div
                key={r.code}
                onClick={() => pickAndScroll(r.code)}
                style={{ display: "flex", alignItems: "center", gap: 12, background: picked && picked.code === r.code ? "rgba(201,146,42,0.14)" : "rgba(255,255,255,0.03)", border: picked && picked.code === r.code ? "1px solid rgba(201,146,42,0.4)" : "1px solid transparent", borderRadius: 10, padding: "10px 14px", cursor: "pointer" }}
              >
                <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: "50%", background: idx < 3 ? gold : "rgba(255,255,255,0.08)", color: idx < 3 ? "#0e0a06" : "#8a7055", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>{idx + 1}</span>
                <span style={{ flex: 1, fontSize: 14, color: "var(--ink)" }}>
                  {r.name}
                  <span style={{ fontSize: 11, color: "#8a7055", marginLeft: 5 }}>（{REGION_NAME_BY_CODE[r.code]}）</span>
                </span>
                <span style={{ fontSize: 13, color: gold, fontWeight: 600 }}>{r.count} 支</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats.unmatched > 0 && (
        <div style={{ fontSize: 11, color: "#665a44", marginTop: 16, textAlign: "center" }}>
          另有 {stats.unmatched} 支日本酒的產地無法對應到縣份（辨識資料較模糊）
        </div>
      )}
      {stats.conquered === 0 && (
        <div style={{ fontSize: 12, color: "#8a7055", marginTop: 16, textAlign: "center" }}>
          還沒有可定位的日本酒。匯入有標示產地的清酒後，地圖就會點亮。
        </div>
      )}
    </div>
  );
}
