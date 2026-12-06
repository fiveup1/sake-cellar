import { useMemo, useRef, useEffect, useState } from "react";
import japanSvg from "../lib/japanMapSvg";
import { computeMapStats, colorLevel, LEVEL_COLORS, PREFECTURES, REGIONS, nextTargetRegion, regionToCode } from "../lib/japanMap";

// 日本地圖「制霸」頁：地圖著色 + 制霸進度 + 八大地區進度 + 縣份排行
export default function JapanMap({ sakes, onOpen }) {
  const gold = "#c9922a";
  const stats = useMemo(() => computeMapStats(sakes), [sakes]);
  // 每縣 code -> 該縣喝過的酒清單（用於點選時列出酒名）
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
  const [picked, setPicked] = useState(null); // 點選的縣 { code, name, count }

  // 把 SVG 注入後，依每縣支數著色，並掛上點擊事件
  useEffect(() => {
    const host = svgHostRef.current;
    if (!host) return;
    host.innerHTML = japanSvg;
    const svg = host.querySelector("svg");
    if (!svg) return;
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    svg.style.width = "100%";
    svg.style.height = "auto";
    svg.style.display = "block";

    // 把輔助線（沖繩引線等 boundary-line）調暗，避免白色刮痕感
    svg.querySelectorAll(".boundary-line, line").forEach(el => {
      el.setAttribute("stroke", "#3a3025");
      el.setAttribute("stroke-width", "1");
    });

    const groups = svg.querySelectorAll("g.prefecture, g[data-code]");
    groups.forEach(g => {
      const code = Number(g.getAttribute("data-code"));
      if (!code) return;
      const count = stats.perCode[code] || 0;
      const level = colorLevel(count, stats.maxCount);
      const fill = LEVEL_COLORS[level];
      // 對 g 底下所有 polygon/path 上色
      g.querySelectorAll("polygon, path").forEach(el => {
        el.setAttribute("fill", fill);
        el.setAttribute("stroke", "#0e0a06");
        el.setAttribute("stroke-width", "0.6");
      });
      g.style.cursor = "pointer";
      g.onclick = () => {
        const p = PREFECTURES[code];
        setPicked({ code, name: p.zh, ja: p.ja, count });
      };
    });
  }, [stats]);

  const target = nextTargetRegion(stats.regionProgress);
  const pct = Math.round((stats.conquered / stats.total) * 100);

  return (
    <div className="fade-in">
      <div className="mincho" style={{ fontSize: 20, color: gold, marginBottom: 4 }}>日本制霸地圖</div>
      <div style={{ fontSize: 12, color: "#8a7055", marginBottom: 16 }}>
        喝過的縣份會點亮，顏色越深代表喝過越多支
      </div>

      {/* 制霸進度卡 */}
      <div style={{ background: "rgba(201,146,42,0.08)", border: "1px solid rgba(201,146,42,0.25)", borderRadius: 14, padding: "16px 18px", marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span className="mincho" style={{ fontSize: 34, fontWeight: 800, color: "var(--ink)" }}>{stats.conquered}</span>
          <span style={{ fontSize: 15, color: "#8a7055" }}>/ {stats.total} 都道府縣</span>
          <span style={{ marginLeft: "auto", fontSize: 13, color: gold, fontWeight: 700 }}>{pct}%</span>
        </div>
        {/* 進度條 */}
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

      {/* 地圖 */}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--line)", borderRadius: 14, padding: 10, marginBottom: 8 }}>
        <div ref={svgHostRef} style={{ width: "100%" }} />
        {/* 圖例 */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 6 }}>
          <span style={{ fontSize: 10, color: "#665a44" }}>少</span>
          {[1, 2, 3, 4].map(l => (
            <span key={l} style={{ width: 20, height: 9, borderRadius: 2, background: LEVEL_COLORS[l], display: "inline-block" }} />
          ))}
          <span style={{ fontSize: 10, color: "#665a44" }}>多</span>
        </div>
      </div>

      {/* 點選的縣：顯示支數 + 列出該縣喝過的酒名 */}
      {picked && (
        <div style={{ background: "rgba(201,146,42,0.07)", border: "1px solid rgba(201,146,42,0.22)", borderRadius: 12, padding: "13px 15px", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: picked.count > 0 ? 10 : 0 }}>
            <span style={{ fontSize: 14, color: "var(--ink)", fontWeight: 600 }}>
              {picked.name}（{picked.ja}）
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {picked.count > 0
                ? <span style={{ fontSize: 13, color: gold, fontWeight: 700 }}>{picked.count} 支</span>
                : <span style={{ fontSize: 12, color: "#8a7055" }}>尚未喝過</span>}
              <button onClick={() => setPicked(null)} style={{ background: "none", border: "none", color: "#8a7055", fontSize: 14, cursor: "pointer", lineHeight: 1 }}>✕</button>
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

      {/* 縣份排行 */}
      {stats.ranking.length > 0 && (
        <div>
          <div style={{ fontSize: 13, color: gold, letterSpacing: 1, marginBottom: 10 }}>縣份排行</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {stats.ranking.map((r, idx) => (
              <div key={r.code} style={{ display: "flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 14px" }}>
                <span style={{ width: 26, height: 26, flexShrink: 0, borderRadius: "50%", background: idx < 3 ? gold : "rgba(255,255,255,0.08)", color: idx < 3 ? "#0e0a06" : "#8a7055", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>{idx + 1}</span>
                <span style={{ flex: 1, fontSize: 14, color: "var(--ink)" }}>{r.name}</span>
                <span style={{ fontSize: 13, color: gold, fontWeight: 600 }}>{r.count} 支</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 未對應提示 */}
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
