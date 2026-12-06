// 日本 47 都道府縣對照表 + 地區分組 + 統計工具
// 用於「地圖制霸」功能。地圖 SVG 的每個縣用 data-code（JIS 1~47）標示，
// 這裡把每個 code 對應到：日文名、繁體名、八大地區，並提供把酒款的
// region 字串（如「日本 山口縣」）正規化成 code 的函式。

// code → { ja(日文正式名), zh(繁體常見名), romaji, region(地區 key) }
export const PREFECTURES = {
  1:  { ja: "北海道", zh: "北海道", romaji: "hokkaido", region: "hokkaido" },
  2:  { ja: "青森県", zh: "青森縣", romaji: "aomori", region: "tohoku" },
  3:  { ja: "岩手県", zh: "岩手縣", romaji: "iwate", region: "tohoku" },
  4:  { ja: "宮城県", zh: "宮城縣", romaji: "miyagi", region: "tohoku" },
  5:  { ja: "秋田県", zh: "秋田縣", romaji: "akita", region: "tohoku" },
  6:  { ja: "山形県", zh: "山形縣", romaji: "yamagata", region: "tohoku" },
  7:  { ja: "福島県", zh: "福島縣", romaji: "fukushima", region: "tohoku" },
  8:  { ja: "茨城県", zh: "茨城縣", romaji: "ibaraki", region: "kanto" },
  9:  { ja: "栃木県", zh: "栃木縣", romaji: "tochigi", region: "kanto" },
  10: { ja: "群馬県", zh: "群馬縣", romaji: "gunma", region: "kanto" },
  11: { ja: "埼玉県", zh: "埼玉縣", romaji: "saitama", region: "kanto" },
  12: { ja: "千葉県", zh: "千葉縣", romaji: "chiba", region: "kanto" },
  13: { ja: "東京都", zh: "東京都", romaji: "tokyo", region: "kanto" },
  14: { ja: "神奈川県", zh: "神奈川縣", romaji: "kanagawa", region: "kanto" },
  15: { ja: "新潟県", zh: "新潟縣", romaji: "niigata", region: "chubu" },
  16: { ja: "富山県", zh: "富山縣", romaji: "toyama", region: "chubu" },
  17: { ja: "石川県", zh: "石川縣", romaji: "ishikawa", region: "chubu" },
  18: { ja: "福井県", zh: "福井縣", romaji: "fukui", region: "chubu" },
  19: { ja: "山梨県", zh: "山梨縣", romaji: "yamanashi", region: "chubu" },
  20: { ja: "長野県", zh: "長野縣", romaji: "nagano", region: "chubu" },
  21: { ja: "岐阜県", zh: "岐阜縣", romaji: "gifu", region: "chubu" },
  22: { ja: "静岡県", zh: "靜岡縣", romaji: "shizuoka", region: "chubu" },
  23: { ja: "愛知県", zh: "愛知縣", romaji: "aichi", region: "chubu" },
  24: { ja: "三重県", zh: "三重縣", romaji: "mie", region: "kinki" },
  25: { ja: "滋賀県", zh: "滋賀縣", romaji: "shiga", region: "kinki" },
  26: { ja: "京都府", zh: "京都府", romaji: "kyoto", region: "kinki" },
  27: { ja: "大阪府", zh: "大阪府", romaji: "osaka", region: "kinki" },
  28: { ja: "兵庫県", zh: "兵庫縣", romaji: "hyogo", region: "kinki" },
  29: { ja: "奈良県", zh: "奈良縣", romaji: "nara", region: "kinki" },
  30: { ja: "和歌山県", zh: "和歌山縣", romaji: "wakayama", region: "kinki" },
  31: { ja: "鳥取県", zh: "鳥取縣", romaji: "tottori", region: "chugoku" },
  32: { ja: "島根県", zh: "島根縣", romaji: "shimane", region: "chugoku" },
  33: { ja: "岡山県", zh: "岡山縣", romaji: "okayama", region: "chugoku" },
  34: { ja: "広島県", zh: "廣島縣", romaji: "hiroshima", region: "chugoku" },
  35: { ja: "山口県", zh: "山口縣", romaji: "yamaguchi", region: "chugoku" },
  36: { ja: "徳島県", zh: "德島縣", romaji: "tokushima", region: "shikoku" },
  37: { ja: "香川県", zh: "香川縣", romaji: "kagawa", region: "shikoku" },
  38: { ja: "愛媛県", zh: "愛媛縣", romaji: "ehime", region: "shikoku" },
  39: { ja: "高知県", zh: "高知縣", romaji: "kochi", region: "shikoku" },
  40: { ja: "福岡県", zh: "福岡縣", romaji: "fukuoka", region: "kyushu-okinawa" },
  41: { ja: "佐賀県", zh: "佐賀縣", romaji: "saga", region: "kyushu-okinawa" },
  42: { ja: "長崎県", zh: "長崎縣", romaji: "nagasaki", region: "kyushu-okinawa" },
  43: { ja: "熊本県", zh: "熊本縣", romaji: "kumamoto", region: "kyushu-okinawa" },
  44: { ja: "大分県", zh: "大分縣", romaji: "oita", region: "kyushu-okinawa" },
  45: { ja: "宮崎県", zh: "宮崎縣", romaji: "miyazaki", region: "kyushu-okinawa" },
  46: { ja: "鹿児島県", zh: "鹿兒島縣", romaji: "kagoshima", region: "kyushu-okinawa" },
  47: { ja: "沖縄県", zh: "沖繩縣", romaji: "okinawa", region: "kyushu-okinawa" },
};

// 八大地區：顯示名 + 該地區的縣 code 清單（順序大致由北到南）
export const REGIONS = [
  { key: "hokkaido",       name: "北海道", codes: [1] },
  { key: "tohoku",         name: "東北",   codes: [2, 3, 4, 5, 6, 7] },
  { key: "kanto",          name: "關東",   codes: [8, 9, 10, 11, 12, 13, 14] },
  { key: "chubu",          name: "中部",   codes: [15, 16, 17, 18, 19, 20, 21, 22, 23] },
  { key: "kinki",          name: "近畿",   codes: [24, 25, 26, 27, 28, 29, 30] },
  { key: "chugoku",        name: "中國",   codes: [31, 32, 33, 34, 35] },
  { key: "shikoku",        name: "四國",   codes: [36, 37, 38, 39] },
  { key: "kyushu-okinawa", name: "九州・沖繩", codes: [40, 41, 42, 43, 44, 45, 46, 47] },
];

export const TOTAL_PREFECTURES = 47;

// ── 名稱正規化：把各種寫法對應到縣 code ──
// 處理：繁體「縣」vs 日文「県」、府/都/道、有無「日本」前綴、羅馬拼音、常見簡寫。
// 先建一組查找鍵 → code 的索引。
const nameIndex = (() => {
  const idx = {};
  const put = (key, code) => { if (key) idx[key.toLowerCase()] = code; };
  for (const [codeStr, p] of Object.entries(PREFECTURES)) {
    const code = Number(codeStr);
    put(p.ja, code);                    // 山口県
    put(p.zh, code);                    // 山口縣
    put(p.romaji, code);                // yamaguchi
    // 去掉尾綴的裸名（県/府/都/縣），北海道特殊保留全名也加裸名「北海」
    const bare = p.ja.replace(/[県府都]$/,"").replace(/道$/, m => p.ja === "北海道" ? "" : m);
    put(bare, code);                    // 山口 / 大阪 / 京都 / 東京 / 北海
    const bareZh = p.zh.replace(/[縣府都]$/,"");
    put(bareZh, code);                  // 山口（繁）/ 大阪 / 京都 / 東京
  }
  // 北海道的裸名特別處理
  idx["北海道"] = 1; idx["北海"] = 1; idx["hokkaido"] = 1;
  return idx;
})();

// 從酒款的 region 字串解析出縣 code；解析不出回傳 null（例如葡萄酒「法國 波爾多」）
export function regionToCode(region) {
  if (!region || typeof region !== "string") return null;
  let s = region.trim();
  // 非日本的直接略過（葡萄酒等）
  // 但 region 可能是「日本 山口縣」或「山口県」或「Yamaguchi」
  // 去掉「日本」「日本・」「Japan」前綴與空白、間隔符
  s = s.replace(/日本[\s・,，/]*/g, "").replace(/japan[\s・,，/]*/gi, "").trim();
  if (!s) return null;
  const lower = s.toLowerCase();

  // 1) 整串直接命中
  if (nameIndex[lower] != null) return nameIndex[lower];

  // 2) 掃描每個縣，看字串是否「包含」該縣名（處理「山口縣 岩国」這種多餘字）
  for (const [codeStr, p] of Object.entries(PREFECTURES)) {
    const code = Number(codeStr);
    const bare = p.ja.replace(/[県府都道]$/,"");
    const bareZh = p.zh.replace(/[縣府都道]$/,"");
    if (s.includes(p.ja) || s.includes(p.zh) || (bare && s.includes(bare)) || (bareZh && s.includes(bareZh))) {
      return code;
    }
    if (p.romaji && lower.includes(p.romaji)) return code;
  }
  return null;
}

// ── 統計：給一組 sakes，算出每縣支數、制霸數、各地區進度 ──
// sakes: [{ info: { category, region } , ... }]
export function computeMapStats(sakes) {
  const perCode = {}; // code -> count（只算日本酒、且 region 能解析）
  let unmatched = 0;  // 是日本酒但 region 解析不出
  for (const s of sakes || []) {
    const info = s.info || {};
    // 只統計日本酒（葡萄酒 region 是外國，解析不出也不算）
    const code = regionToCode(info.region);
    if (code == null) {
      if (info.category === "日本酒") unmatched += 1;
      continue;
    }
    perCode[code] = (perCode[code] || 0) + 1;
  }

  const visitedCodes = Object.keys(perCode).map(Number);
  const conquered = visitedCodes.length; // 已制霸縣數

  // 每地區進度
  const regionProgress = REGIONS.map(r => {
    const done = r.codes.filter(c => perCode[c] > 0).length;
    return { key: r.key, name: r.name, done, total: r.codes.length };
  });

  // 縣份排行（有記錄的，依支數多到少）
  const ranking = visitedCodes
    .map(c => ({ code: c, name: PREFECTURES[c].zh, ja: PREFECTURES[c].ja, count: perCode[c] }))
    .sort((a, b) => b.count - a.count);

  // 最大支數（給地圖著色分級用）
  const maxCount = ranking.length ? ranking[0].count : 0;

  return { perCode, conquered, total: TOTAL_PREFECTURES, regionProgress, ranking, maxCount, unmatched };
}

// 依支數回傳著色等級 0~4（0=未喝，1~4 由淺到深）
export function colorLevel(count, maxCount) {
  if (!count) return 0;
  if (maxCount <= 1) return 4;
  const r = count / maxCount;
  if (r <= 0.25) return 1;
  if (r <= 0.5) return 2;
  if (r <= 0.75) return 3;
  return 4;
}

// 等級對應的填色（沿用金色主題，由淺到深）
export const LEVEL_COLORS = {
  0: "#241b10",   // 未喝（深底上的淺灰金）
  1: "#5c4a24",
  2: "#8a6f2e",
  3: "#b08a2f",
  4: "#e8b84b",   // 最多
};

// 找出「只差一點就制霸」的地區（done>0 且 done<total，缺最少的優先）
export function nextTargetRegion(regionProgress) {
  const candidates = regionProgress
    .filter(r => r.done > 0 && r.done < r.total)
    .map(r => ({ ...r, remain: r.total - r.done }))
    .sort((a, b) => a.remain - b.remain);
  return candidates[0] || null;
}
