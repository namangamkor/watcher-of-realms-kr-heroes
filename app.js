// v2.14.197: Ratcher registration, collection value 3.0, and synchronized hero requests.
// v2.14.174: Mobile-friendly collapsible skill cards on hero detail pages; data and hero portraits unchanged.
// v2.14.174: Akira selected WebP portrait in both factions and details; synchronized hero data/cache.
// v2.14.174: Akira Korean-server skills/awakenings, home activity synchronization.
// v2.14.174: Eirlys portrait file update, all faction views and cache-safe static card.
// v2.14.174: Eirlys Korean skill/awakening revision and hero activity synchronization.
// v2.14.174: Estrid and Valara portrait update; synchronized image data and cache requests.
// v2.14.161: Estrid collection value 4.0, owner-provided reason and activity sync.
// v2.14.161: preserve first hero-card click while Korean IME input is active.
// v2.14.161: synchronize homepage data requests with the Worker release.
// v2.14.143 revision 2026-10-17 23:37 KST: owner-confirmed Rorkesh collection value 3.0.
// v2.14.143: Rorkesh registration; synchronized Worker, roster and activity.
// v2.14.139: six home quick links; floating artifact button removed.
// v2.14.137: Amelia gear, two videos, collection values and activity sync.
// v2.14.136: Beirasia portrait and related video update.
// v2.14.122: stable initial roster and synchronized cache updates.
// v2.14.12: owner-confirmed update priority. First 46 are explicitly ordered.
// Remaining heroes retain source-data order; no release/update dates are inferred.
// Use the same baseline as the Worker when activity timestamps are equal.
const heroDisplayOrder = ["ratcher","estrid","gwendolyn","rorkesh","garroq","amelia-ainsworth","rosalia","oakenvar","beirasia","ezio-della-notte","evie-frye","bayek","eivor-varinsdottir","kassandra","ezio-auditore","cainan","jezebelle","vera","lulu","clarissa","gu-shi","su-yue","janus-grismore","oren","solaris","dane","graves-greybeard","gul-drak","akirastar","violetta-vane","gretchen","guan-yu","sergei","pierre","ruen-hollow","khadgrim","aedrin","rivenhald","leikan","lady-mina","count-dracula","dr-van-helsing","kane","eirlys","sythra","ne-zha","erlang-shen","draelyn","valara","astrael","moriden","nerissa","nastya","numera","abomination","abyss","admiral-claw","aeon","aeris","ai","ain","ajax","alaura","alistair","anai","anora","apsan","aracha","ardea","ardeth","ares","arrogance","artemis","atrox","aurelius-gale","autumn","aveline","aylin","azhor","azzoth","baron","beatrix","beelzebub","boreas","borut","brienne","brokkir","brunor","calista","calypso","camille","captain-reve","carnelian","carosa","cassiel","cerberus","constance","corven","crach","cutter","cyclone","cyrene","cyrus","daemon","dagna","dahlia","dalyn","dassomi","decimus","deimos","demi","diaochan","dolores","drayga","drogo","durza","edith","elddr","eliza","elowyn","elukas","elysia","eona","esme","eunomia","ezareth","ezryn","faelin","falcia","fenris","ferssi","filippa","ghan","gisele","glacius","gluttony","gonkba","greed","harpun","hatssut","helga","hex","hollow","idril","imani","ingrid","init","iovar","isolde","janqhar","jeera","jorge","kaede","kai","kalina","khamet","kigiri","kineza","king-harz","knight-arlott","komodo","kria","krodor","lady-alexandra","laseer","laurel","laya","liam","lightlocke","lili","livian","lord-phineas","lu-bu","lucius","lugaru","luneria","lust","lynx","lyra","magda","magmus","malrik","malvira","marri","maul","maw","meriel","midan","morene","morrigan","myca","nauvras","nazeem","niro","nisalt","nissandei","nocturne","nyx","olague","orim","osiren","pelagios","praetus","pyros","raiden","raizan","razaak","regulus","rex","rhox","rork","rygar","sadie","salazar","sargak","scorch","selene","selkath","serephina","setram","shamir","silas","solcadens","soleil","sorzus","sun-wukong","talin","talula","tazira","thallen","theowin","thunkles","titus","torodor","trusk","twinfiend","twyla","uredin","valderon","valeriya","valkyra","vargus","varro-draccus","velisse","venoma","vierna","vixera","vlad-draculea","vladov","volka","voltus","vorn","voroth","vortex","wrath","xaris","xasny","xena","ymiret","yuri","zelus","zilitu"];
const heroDisplayRank = new Map(heroDisplayOrder.map((id, index) => [id, index]));
let heroActivity = new Map();
function heroActivityTime(id) {
  const activity = heroActivity.get(id);
  return activity ? Math.max(activity.infoUpdatedAt, activity.reviewPublishedAt) : 0;
}
function applyHeroActivity(items) {
  if (!Array.isArray(items)) return;
  const incoming = new Map(items.filter((item) => item && typeof item.heroId === "string" && item.heroId).map((item) => {
    const seconds = (value) => Number.isFinite(Number(value)) && Number(value) > 0 && Number(value) <= 8640000000000 ? Number(value) : 0;
    return [item.heroId, { infoUpdatedAt: seconds(item.infoUpdatedAt), reviewPublishedAt: seconds(item.reviewPublishedAt), reviewOrder: Number.isInteger(item.reviewOrder) ? item.reviewOrder : Number.MAX_SAFE_INTEGER }];
  }));
  for (const [id, item] of incoming) {
    const previous = heroActivity.get(id);
    heroActivity.set(id, { ...item, infoUpdatedAt: Math.max(previous?.infoUpdatedAt || 0, item.infoUpdatedAt) });
  }
}
function applyHeroEditorialUpdates(heroList) {
  const records = heroList.flatMap(hero => (hero.updateHistory || []).map(item => ({...item, heroId:hero.id,heroName:hero.nameKr,timestamp:Date.parse(item.updatedAt)/1000})));
  applyHeroActivity(heroList.map(hero => ({heroId:hero.id,infoUpdatedAt:Math.max(Date.parse(hero.infoUpdatedAt || "")/1000 || 0,...records.filter(item=>item.heroId===hero.id).map(item=>item.timestamp || 0)),reviewPublishedAt:0})));
  return records.filter(item=>Number.isFinite(item.timestamp) && item.timestamp>0);
}
function heroActivityBadge(hero) {
  const activity = heroActivity.get(hero.id);
  const timestamp = heroActivityTime(hero.id);
  if (!activity || !timestamp) return "";
  const review = activity.reviewPublishedAt >= activity.infoUpdatedAt;
  const date = new Date(timestamp * 1000);
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).formatToParts(date);
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;
  return `<span class="hero-activity-badge" title="${review ? '가장 최근 공개된 유저 후기' : '영웅 정보 업데이트'}"><span>${review ? '새 후기' : '정보 업데이트'}</span> · <time datetime="${date.toISOString()}">${month}.${day}</time></span>`;
}
function compareHeroActivityOrder(a, b) {
  const activityDifference = heroActivityTime(b.id) - heroActivityTime(a.id);
  if (activityDifference) return activityDifference;
  const reviewOrderDifference = (heroActivity.get(a.id)?.reviewOrder ?? Number.MAX_SAFE_INTEGER) - (heroActivity.get(b.id)?.reviewOrder ?? Number.MAX_SAFE_INTEGER);
  if (reviewOrderDifference) return reviewOrderDifference;
  return (heroDisplayRank.get(a.id) ?? Number.MAX_SAFE_INTEGER)
    - (heroDisplayRank.get(b.id) ?? Number.MAX_SAFE_INTEGER);
}

// Always follow actual latest activity; no manual sort control.
function compareHeroUpdateOrder(a, b) {
  return compareHeroActivityOrder(a, b);
}
const searchInput = document.querySelector("#searchInput");
const clearSearch = document.querySelector("#clearSearch");
const heroGrid = document.querySelector("#heroGrid");

// Committing Korean IME text on blur can scroll the input into view between
// mousedown and mouseup, moving the card away from the pointer. Keep focus
// stable until the anchor's ordinary click navigation has run.
heroGrid.addEventListener("mousedown", (event) => {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.altKey || document.activeElement !== searchInput) return;
  const link = event.target instanceof Element
    ? event.target.closest("a.hero-card-link")
    : null;
  if (link && heroGrid.contains(link)) event.preventDefault();
}, true);
const HERO_VIEW_STORAGE_KEY = "worwiki.heroView";
const heroViewControls = document.querySelector("#heroViewControls");
const heroViewButtons = document.querySelectorAll(".hero-view-button[data-hero-view]");

// Change presentation only: keep the same cards, filters, order and page size.
function setHeroListView(view, remember = false) {
  const mode = view === "compact" ? "compact" : "detailed";
  document.documentElement.dataset.heroView = mode;
  heroViewButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.heroView === mode));
  });
  if (remember) {
    try { localStorage.setItem(HERO_VIEW_STORAGE_KEY, mode); } catch (error) {}
  }
}

setHeroListView(document.documentElement.dataset.heroView);
heroViewButtons.forEach((button) => {
  button.onclick = () => setHeroListView(button.dataset.heroView, true);
});

const emptyState = document.querySelector("#emptyState");
const visibleCount = document.querySelector("#visibleCount");
const loadMoreHeroes = document.querySelector("#loadMoreHeroes");
const HERO_PAGE_SIZE = 24;
let visibleLimit = HERO_PAGE_SIZE;
function updatePage(total) {
  visibleCount.textContent = Math.min(visibleLimit, total);
  if (loadMoreHeroes) {
    loadMoreHeroes.hidden = visibleLimit >= total;
    loadMoreHeroes.textContent = `더 보기 · ${Math.min(visibleLimit, total)}/${total}명`;
  }
}
loadMoreHeroes?.addEventListener("click", () => { if (!heroes.length) return; visibleLimit += HERO_PAGE_SIZE; render(); });
const totalCount = document.querySelector("#totalCount");
const resultSummary = document.querySelector("#resultSummary");
const rosterKicker = document.querySelector("#rosterKicker");
const rosterTitle = document.querySelector("#rosterTitle");
const dataNote = document.querySelector("#dataNote");
const artifactProgressNote = document.querySelector("#artifactProgressNote");
const factionSelectShell = document.querySelector("#factionSelectShell");
const factionSelectButton = document.querySelector("#factionSelectButton");
const factionSelectMenu = document.querySelector("#factionSelectMenu");
const factionSelectKr = document.querySelector("#factionSelectKr");
const factionSelectEn = document.querySelector("#factionSelectEn");
const factionSelectCount = document.querySelector("#factionSelectCount");
const factionSelectEmblem = document.querySelector("#factionSelectEmblem");
const factionOptions = document.querySelectorAll(".faction-option[data-faction]");
const recentUpdateList = document.querySelector("#recentUpdateList");

let heroes = [];
let currentFaction = "all";
const active = { rarity: "all", class: "all", content: "all", collection: "all", trait: new Set() };

const contentMeta = {
  abyss: { kr: "심연", en: "Abyss" },
  "fallen-twins": { kr: "타천의쌍둥이", en: "Fallen Twins" },
  "arena-air": { kr: "아레나공중", en: "Arena Air" },
  "arena-aoe": { kr: "아레나광역", en: "Arena AoE" },
  "arena-single": { kr: "아레나단일", en: "Arena Single Target" }
};

const COLLECTION_VALUE_META = {
  "5.0": { label: "최우선급", icon: "crown" },
  "4.0": { label: "높은 가치", icon: "medal" },
  "3.0": { label: "보통", icon: "crest" },
  "2.0": { label: "낮은 편", icon: "shield-dim" },
  "1.0": { label: "수집 우선도 낮음", icon: "empty" }
};

function normalizeCollectionValue(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) return null;
  if (numeric < 1 || numeric > 5) return null;
  return numeric;
}

function getCollectionValueMeta(value) {
  const score = normalizeCollectionValue(value);
  if (score === null) return null;
  const key = score.toFixed(1);
  const meta = COLLECTION_VALUE_META[key];
  return meta ? { ...meta, score, key, className: `cv-${Math.round(score * 10)}` } : null;
}

function collectionIconSvg(icon) {
  const icons = {
    crown: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7.5 7.4 11 12 5l4.6 6L20 7.5l-1.7 10.2H5.7L4 7.5Z"/><path d="M7 20h10"/></svg>`,
    gem: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l4 5-9 11L3 9l4-5Z"/><path d="M3 9h18M7 4l5 16 5-16"/></svg>`,
    medal: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 6 4-6"/><circle cx="12" cy="14.5" r="5.5"/><path d="m12 11.4 1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3 1-2Z"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5.2c0 4.5-2.7 7.7-7 9.8-4.3-2.1-7-5.3-7-9.8V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>`,
    crest: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 7 4v10l-7 4-7-4V7l7-4Z"/><circle cx="12" cy="12" r="2.2"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1 5.1-2.1Z"/><circle cx="12" cy="12" r="1"/></svg>`,
    "shield-dim": `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 4.3-2.6 7.5-7 9.6C7.6 18.5 5 15.3 5 11V6l7-3Z"/><path d="M8.5 12h7"/></svg>`,
    cracked: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 7 4v10l-7 4-7-4V7l7-4Z"/><path d="m13 5-2.1 5 2.2 2-3.1 6"/></svg>`,
    empty: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`
  };
  return icons[icon] || icons.crest;
}


function getExclusiveArtifactStats(heroList) {
  const getArtifact = (hero) => hero.recommendedArtifact || hero.exclusiveArtifact || hero.recommendedArtifacts?.find(artifact => artifact && (artifact.nameKr || artifact.nameEn)) || null;
  const entries = heroList.filter((hero) => {
    const artifact = getArtifact(hero);
    return Boolean(artifact && (artifact.nameKr || artifact.nameEn));
  });

  const complete = entries.filter((hero) => {
    const artifact = getArtifact(hero);
    return artifact?.nameKr && artifact?.nameEn;
  }).length;
  const krOnly = entries.filter((hero) => {
    const artifact = getArtifact(hero);
    return artifact?.nameKr && !artifact?.nameEn;
  }).length;
  const enOnly = entries.filter((hero) => {
    const artifact = getArtifact(hero);
    return !artifact?.nameKr && artifact?.nameEn;
  }).length;

  return { total: entries.length, complete, krOnly, enOnly };
}

function updateArtifactProgressNote() {
  if (!artifactProgressNote) return;
  const stats = getExclusiveArtifactStats(heroes);
  artifactProgressNote.textContent =
    `추천 아티팩트 등록 영웅 ${stats.total}명 · 한·영 이름 완전 매칭 ${stats.complete}명 · 한국명만 확인 ${stats.krOnly}명 · 영문명만 확인 ${stats.enOnly}명`;
}

function matchesRarity(hero, membership = null) {
  if (active.rarity === "all") return true;
  if (active.rarity === "lord") {
    return membership ? Boolean(membership.lord) : (hero.memberships || []).some((item) => item.lord);
  }
  return hero.rarity === active.rarity;
}

function matchesContent(hero) {
  return (
    active.content === "all" ||
    (hero.contentTags || []).includes(active.content)
  );
}

function getCollectionBucket(value) {
  return normalizeCollectionValue(value);
}

function matchesCollectionValue(hero) {
  if (active.collection === "all") return true;
  const bucket = getCollectionBucket(hero.collectionValue);
  return bucket !== null && String(bucket) === active.collection;
}

function normalizeTrait(value) {
  return String(value).replace(/\s+/g, "");
}

function matchesTraits(hero) {
  const traits = new Set((hero.traits || []).map(normalizeTrait));
  return [...active.trait].every((trait) => traits.has(trait));
}

function getContentTagMarkup(hero) {
  return (hero.contentTags || [])
    .map((tag) => {
      const meta = contentMeta[tag];
      return meta
        ? `<span class="content-tag ${tag}" title="${meta.en} 추천 영웅">${meta.kr}</span>`
        : "";
    })
    .join("");
}

const factionMeta = {
  "all": {
    kr: "전체 영웅",
    en: "All Heroes",
    total: 0
  },
  "grey-blades": {
    kr: "황혼 그림자의 칼날",
    en: "The Grey Blades",
    total: 0
  },
  "watch-guard": {
    kr: "파수꾼 소대",
    en: "Watch Guard",
    total: 0
  },
  "north-throne": {
    kr: "북쪽 경계 왕좌",
    en: "North Throne",
    total: 0
  },
  "nightmare-council": {
    kr: "악몽 의회",
    en: "Nightmare Council",
    total: 0
  },
  "cursed-cult": {
    kr: "저주신교",
    en: "Cursed Cult",
    total: 0
  },
  "infernal-blast": {
    kr: "연옥 폭파",
    en: "Infernal Blast",
    total: 0
  },
  "star-piercers": {
    kr: "관성의 화살",
    en: "Star Piercers",
    total: 0
  },
  "esoteria-order": {
    kr: "비법회",
    en: "Esoteria Order",
    total: 0
  },
  "chaos-dominion": {
    kr: "혼돈 정복자",
    en: "Chaos Dominion",
    total: 0
  },
  "supreme-arbiters": {
    kr: "최고 중재자",
    en: "Supreme Arbiters",
    total: 0
  },
  "unnamable": {
    kr: "알 수 없는 자",
    en: "Unnamable",
    total: 0
  }
};

function buildFactionTotals(data) {
  const totals = { all: data.length };

  data.forEach((hero) => {
    (hero.memberships || []).forEach((membership) => {
      if (!membership.faction) return;
      totals[membership.faction] = (totals[membership.faction] || 0) + 1;
    });
  });

  return totals;
}

function syncFactionTotalsFromHeroes() {
  const totals = buildFactionTotals(heroes);

  Object.entries(factionMeta).forEach(([factionId, meta]) => {
    meta.total = totals[factionId] || 0;
  });

  factionOptions.forEach((option) => {
    const countNode = option.querySelector(".faction-option-count");
    if (!countNode) return;

    const total = factionMeta[option.dataset.faction]?.total ?? 0;
    countNode.textContent = `${total}명`;
  });
}

const normalize = (value = "") =>
  value.toString().toLowerCase().normalize("NFKC").replace(/\s+/g, "").trim();

function matchesSearch(hero, query) {
  if (!query) return true;

  const haystack = [
    hero.nameKr,
    hero.nameEn,
    ...(hero.aliases || [])
  ].map(normalize).join(" ");

  return haystack.includes(normalize(query));
}

function rarityClass(rarity) {
  if (rarity === "전설") return "legendary";
  if (rarity === "에픽") return "epic";
  if (rarity === "레어") return "rare";
  if (rarity === "일반") return "common";
  return "unknown";
}

function getMembership(hero, factionId) {
  return (hero.memberships || []).find(
    (membership) => membership.faction === factionId
  );
}

function getPrimaryMembership(hero) {
  return (hero.memberships || [])[0] || null;
}

function getFactionNames(hero) {
  return (hero.memberships || [])
    .map((membership) => membership.factionKr)
    .filter(Boolean)
    .join(" · ");
}

function getCollectionValueMarkup(hero) {
  const meta = getCollectionValueMeta(hero.collectionValue);
  if (!meta) return "";

  const scoreText = meta.score.toFixed(1);
  const title = `수집가치 ${scoreText} / 5.0 · ${meta.label}`;

  return `
    <div class="collection-value-badge ${meta.className}" title="${title}" aria-label="${title}">
      <span class="collection-value-icon">${collectionIconSvg(meta.icon)}</span>
      <span class="collection-value-mini-label">수집</span>
      <strong>${scoreText}</strong>
    </div>
  `;
}

function card(hero, membership, searchMode = false) {
  const initial = (hero.nameEn || hero.nameKr).trim().charAt(0).toUpperCase();
  const memberships = hero.memberships || [];
  const isMultiFaction = memberships.length > 1;
  const factionNames = getFactionNames(hero);
  const showLord = searchMode
    ? memberships.some((item) => item.lord)
    : Boolean(membership?.lord);
  const contentTags = getContentTagMarkup(hero);

  return `
    <a class="hero-card-link" href="/hero/${hero.id}/" aria-label="${hero.nameKr} (${hero.nameEn}) 상세 보기">
    <article class="hero-card">
      <div class="card-visual">
        ${membership?.portrait
          ? `<img src="${membership.portrait}" alt="${hero.nameKr} (${hero.nameEn}) 영웅 카드" loading="lazy">`
          : `<span>${initial}</span>`}
        ${getCollectionValueMarkup(hero)}
      </div>
      <div class="card-body">
        ${heroActivityBadge(hero)}
        <div class="card-topline">
          ${showLord ? '<span class="tag lord">영주</span>' : ''}
          <span class="tag ${rarityClass(hero.rarity)}">${hero.rarity}</span>
          ${isMultiFaction
            ? `<span class="tag dual" title="${factionNames}">이중 진영</span>`
            : ''}
        </div>
        <h3>${hero.nameKr}</h3>
        <p class="en">${hero.nameEn}</p>
        <p class="meta">${hero.class} · ${searchMode ? factionNames : (membership?.factionKr || "")}</p>
        ${contentTags ? `<div class="content-tags">${contentTags}</div>` : ""}
      </div>
    </article>
    </a>
  `;
}

function setAllFilters() {
  active.rarity = "all";
  active.class = "all";
  active.content = "all";
  active.collection = "all";
  active.trait.clear();

  document.querySelectorAll(".filter").forEach((button) => {
    button.classList.toggle("active", button.dataset.value === "all");
    if (button.dataset.filterType === "trait") button.setAttribute("aria-pressed", String(button.dataset.value === "all"));
  });
}

function updateFactionSelectState(searchMode = false) {
  const meta = factionMeta[currentFaction];
  const selectedOption = Array.from(factionOptions).find(
    (option) => option.dataset.faction === currentFaction
  );
  const resolvedTotal =
    currentFaction === "all" ? heroes.length : meta.total;

  if (factionSelectKr) factionSelectKr.textContent = meta.kr;
  if (factionSelectEn) factionSelectEn.textContent = meta.en;
  if (factionSelectCount) {
    const shouldShowCount = searchMode || currentFaction !== "all";
    factionSelectCount.hidden = !shouldShowCount;
    factionSelectCount.textContent = searchMode
      ? "전 진영 검색 중"
      : `${resolvedTotal}명`;
  }
  if (factionSelectEmblem && selectedOption) {
    factionSelectEmblem.textContent = selectedOption.dataset.emblem || "◎";
  }

  const allCount = document.querySelector("#allHeroesOptionCount");
  if (allCount) allCount.textContent = `${heroes.length}명`;

  factionOptions.forEach((option) => {
    const isSelected = option.dataset.faction === currentFaction;
    option.classList.toggle("selected", isSelected);
    option.setAttribute("aria-selected", isSelected ? "true" : "false");
  });

  if (factionSelectButton) {
    factionSelectButton.classList.toggle("search-mode", searchMode);
  }
}

function closeFactionSelect() {
  if (!factionSelectMenu || !factionSelectButton) return;
  factionSelectMenu.hidden = true;
  factionSelectButton.setAttribute("aria-expanded", "false");
  factionSelectShell?.classList.remove("open");
}

function openFactionSelect() {
  if (!factionSelectMenu || !factionSelectButton) return;
  factionSelectMenu.hidden = false;
  factionSelectButton.setAttribute("aria-expanded", "true");
  factionSelectShell?.classList.add("open");
}

function toggleFactionSelect() {
  if (!factionSelectMenu) return;
  if (factionSelectMenu.hidden) openFactionSelect();
  else closeFactionSelect();
}

function updateFactionHeader(meta) {
  if (rosterKicker) rosterKicker.textContent = "FACTION HEROES";
  if (rosterTitle) rosterTitle.textContent = meta.kr;
  if (totalCount) totalCount.textContent = meta.total;
  if (resultSummary) resultSummary.textContent = "선택한 진영의 영웅 목록입니다.";

  if (dataNote) {
    dataNote.textContent =
      `${meta.kr} ${meta.total}명 등록 완료 · 이중 진영 영웅도 각 진영에서 정상 표시됩니다.`;
  }
}

function updateAllHeroesHeader(resultCount) {
  if (rosterKicker) rosterKicker.textContent = "HERO INDEX";
  if (rosterTitle) rosterTitle.textContent = "영웅 목록";
  if (totalCount) totalCount.textContent = heroes.length;

  if (resultSummary) {
    if (active.rarity !== "all" || active.class !== "all" || active.content !== "all" || active.collection !== "all" || active.trait.size > 0) {
      resultSummary.textContent = `필터 적용 · ${resultCount}명 표시`;
    } else {
      resultSummary.textContent = "최근 정보·후기가 업데이트된 영웅부터 표시합니다.";
    }
  }

  if (dataNote) {
    dataNote.textContent =
      "전체 영웅 모드 · 이중 진영 영웅은 한 번만 표시되고 모든 소속 진영을 함께 보여줍니다.";
  }
}

function updateSearchHeader(query, resultCount) {
  if (rosterKicker) rosterKicker.textContent = "HERO SEARCH";
  if (rosterTitle) rosterTitle.textContent = "영웅 검색 결과";
  if (totalCount) totalCount.textContent = heroes.length;

  if (resultSummary) {
    resultSummary.textContent =
      `"${query}" 검색 결과 ${resultCount}명 · 등록 영웅 ${heroes.length}명`;
  }

  if (dataNote) {
    dataNote.textContent =
      "전 진영 통합 검색 · 이중 진영 영웅은 한 번만 표시되고 모든 소속 진영을 함께 보여줍니다.";
  }
}

// Keep unchanged cards (and their loaded images) across startup and pagination.
// The Worker uses the same markup, so hydration does not replace the initial grid.
function renderHeroCards(markup) {
  const template = document.createElement("template");
  template.innerHTML = markup;
  const existing = new Map(Array.from(heroGrid.children, node => [node.getAttribute("href"), node]));
  const cards = Array.from(template.content.children, node => {
    const current = existing.get(node.getAttribute("href"));
    return current?.isEqualNode(node) ? current : node;
  });
  cards.forEach((node, index) => {
    const current = heroGrid.children[index];
    if (node !== current) heroGrid.insertBefore(node, current || null);
  });
  while (heroGrid.children.length > cards.length) heroGrid.lastElementChild.remove();
}

function render() {
  if (!heroes.length) return;
  const query = searchInput.value.trim();
  const isSearchMode = Boolean(query);

  updateFactionSelectState(isSearchMode);

  if (isSearchMode) {
    const filtered = heroes
      .filter((hero) =>
        matchesSearch(hero, query) &&
        matchesRarity(hero) &&
        (active.class === "all" || hero.class === active.class) &&
        matchesContent(hero) &&
        matchesCollectionValue(hero) && matchesTraits(hero)
      )
      .sort(compareHeroUpdateOrder);

    updateSearchHeader(query, filtered.length);

    renderHeroCards(filtered.slice(0, visibleLimit)
      .map((hero) => card(hero, getPrimaryMembership(hero), true))
      .join(""));

    emptyState.hidden = filtered.length !== 0;
    updatePage(filtered.length);
    return;
  }

  if (currentFaction === "all") {
    const filtered = heroes
      .filter((hero) =>
        matchesRarity(hero) &&
        (active.class === "all" || hero.class === active.class) &&
        matchesContent(hero) &&
        matchesCollectionValue(hero) && matchesTraits(hero)
      )
      .sort(compareHeroUpdateOrder);

    updateAllHeroesHeader(filtered.length);

    renderHeroCards(filtered.slice(0, visibleLimit)
      .map((hero) => card(hero, getPrimaryMembership(hero), true))
      .join(""));

    emptyState.hidden = filtered.length !== 0;
    updatePage(filtered.length);
    return;
  }

  const meta = factionMeta[currentFaction];

  const filtered = heroes
    .map((hero) => ({
      hero,
      membership: getMembership(hero, currentFaction)
    }))
    .filter(({ hero, membership }) =>
      Boolean(membership) &&
      matchesRarity(hero, membership) &&
      (active.class === "all" || hero.class === active.class) &&
      matchesContent(hero) &&
      matchesCollectionValue(hero) && matchesTraits(hero)
    )
    .sort((a, b) => compareHeroUpdateOrder(a.hero, b.hero));

  updateFactionHeader(meta);

  renderHeroCards(filtered.slice(0, visibleLimit)
    .map(({ hero, membership }) => card(hero, membership, false))
    .join(""));

  emptyState.hidden = filtered.length !== 0;
  updatePage(filtered.length);

  if (active.rarity !== "all" || active.class !== "all" || active.content !== "all" || active.collection !== "all" || active.trait.size > 0) {
    resultSummary.textContent = `필터 적용 · ${filtered.length}명 표시`;
  } else {
    resultSummary.textContent = "선택한 진영의 영웅 목록입니다.";
  }
}


function shortUpdateMessage(value) {
  const chars = Array.from(String(value || "").replace(/\s+/g, " ").trim());
  return chars.length > 20 ? chars.slice(0, 19).join("") + "…" : chars.join("");
}
function renderRecentUpdates(items) {
  if (!recentUpdateList || !Array.isArray(items) || !items.length) return;
  const fragment = document.createDocumentFragment();
  items.slice(0, 3).forEach((item) => {
    if (!item || !item.heroId || !item.heroName || !item.message) return;
    const link = document.createElement("a");
    link.className = "recent-fix-item";
    link.href = item.heroId === "site-update" ? "/" : `/hero/${encodeURIComponent(item.heroId)}/${item.kind === "review" ? "#hero-comments" : ""}`;

    const kind = document.createElement("span");
    kind.className = `recent-fix-kind ${item.kind === "review" ? "review" : "info"}`;
    kind.textContent = item.kindLabel || (item.kind === "review" ? "후기" : "정보");

    const hero = document.createElement("strong");
    hero.textContent = item.heroName;

    const message = document.createElement("span");
    message.className = "recent-fix-message-text";
    message.textContent = shortUpdateMessage(item.shortMessage || item.message);

    const timestamp = Number(item.timestamp);
    const date = document.createElement("time");
    date.className = "recent-fix-date";
    if (Number.isFinite(timestamp)) {
      const value = new Date(timestamp * 1000);
      const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" }).formatToParts(value);
      const month = parts.find((part) => part.type === "month")?.value || "";
      const day = parts.find((part) => part.type === "day")?.value || "";
      date.textContent = month && day ? `${month}.${day}` : "";
      date.dateTime = value.toISOString();
    }

    link.append(kind, hero, message);
    if (date.textContent) link.append(date);
    fragment.append(link);
  });
  if (fragment.childNodes.length) recentUpdateList.replaceChildren(fragment);
}

// Preserve the server's activity/order if the subsequent API request fails.
let initialHeroActivity = [];
try {
  const snapshot = JSON.parse(document.querySelector("#heroActivitySnapshot")?.textContent || "{}");
  if (Array.isArray(snapshot.heroActivity)) initialHeroActivity = snapshot.heroActivity;
} catch (error) { console.warn("Initial hero activity could not be read", error); }

// Keep the server-rendered cards visible until both sources are ready.
// A partial render with heroes.json but no activity briefly restores the old order.
const recentUpdatesPromise = fetch("/api/recent-updates?v=2.14.197", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("recent updates load failed");
    return response.json();
  })
  .catch((error) => { console.warn(error); return null; });

const heroesPromise = fetch("./heroes.json?v=2.14.197", { cache: "no-store" })
  .then((response) => {
    if (!response.ok) throw new Error("heroes.json load failed");
    return response.json();
  });

Promise.all([heroesPromise, recentUpdatesPromise])
  .then(([data, updates]) => {
    heroes = data;
    const editorial = applyHeroEditorialUpdates(heroes);
    const combined = [...editorial, ...(updates?.updates || [])];
    const distinct = [...new Map(combined.map(item=>[item.id,item])).values()].sort((a,b)=>b.timestamp-a.timestamp);
    if (distinct.length) renderRecentUpdates(distinct);
    applyHeroActivity(updates?.heroActivity || initialHeroActivity);
    syncFactionTotalsFromHeroes();
    updateArtifactProgressNote();
    render();
  })
  .catch((error) => {
    console.error(error);
    resultSummary.textContent = "영웅 데이터를 불러오지 못했습니다.";
    if (loadMoreHeroes) loadMoreHeroes.hidden = true;
  });

function syncSearchClearButton() {
  if (!clearSearch) return;
  clearSearch.hidden = false;
}

syncSearchClearButton();

searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim();
  syncSearchClearButton();

  // 이름 검색은 전 진영 통합 검색 모드.
  // 검색을 시작하는 순간 기존 희귀도/직업/콘텐츠/수집가치 필터를 전체로 초기화한다.
  if (query) {
    setAllFilters();
  }

  visibleLimit = HERO_PAGE_SIZE;
  render();
});

function resetHeroView() {
  searchInput.value = "";
  currentFaction = "all";
  setAllFilters();
  closeFactionSelect();
  syncSearchClearButton();
  visibleLimit = HERO_PAGE_SIZE;
  render();
}
clearSearch.addEventListener("click", () => { resetHeroView(); searchInput.focus(); });
const traitChoiceDialog = document.querySelector("#traitChoiceDialog");
let pendingTraitChoice = null;
let traitChoiceTrigger = null;

function applyTraitSelection() {
  document.querySelectorAll('.filter[data-filter-type="trait"]').forEach((candidate) => {
    const selected = candidate.dataset.value === "all" ? active.trait.size === 0 : active.trait.has(candidate.dataset.value);
    candidate.classList.toggle("active", selected);
    candidate.setAttribute("aria-pressed", String(selected));
  });
  visibleLimit = HERO_PAGE_SIZE;
  render();
}

function openTraitChoice(value, trigger) {
  pendingTraitChoice = value;
  traitChoiceTrigger = trigger;
  traitChoiceDialog.showModal();
}

traitChoiceDialog?.querySelectorAll("[data-trait-choice]").forEach((button) => {
  button.addEventListener("click", () => {
    if (pendingTraitChoice === null) return;
    if (button.dataset.traitChoice === "replace") active.trait.clear();
    active.trait.add(pendingTraitChoice);
    traitChoiceDialog.close();
    applyTraitSelection();
  });
});
traitChoiceDialog?.addEventListener("close", () => {
  pendingTraitChoice = null;
  traitChoiceTrigger?.focus();
  traitChoiceTrigger = null;
});

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.filterType;
    if (type === "trait") {
      const value = button.dataset.value;
      if (value !== "all" && !active.trait.has(value) && active.trait.size > 0) {
        openTraitChoice(value, button);
        return;
      }
      if (value === "all") active.trait.clear();
      else if (active.trait.has(value)) active.trait.delete(value);
      else active.trait.add(value);
      applyTraitSelection();
      return;
    }
    active[type] = button.dataset.value;

    document
      .querySelectorAll(`.filter[data-filter-type="${type}"]`)
      .forEach((candidate) =>
        candidate.classList.toggle("active", candidate === button)
      );

    visibleLimit = HERO_PAGE_SIZE;
    render();
  });
});

if (factionSelectButton) {
  factionSelectButton.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFactionSelect();
  });
}

factionOptions.forEach((option) => {
  option.addEventListener("click", () => {
    currentFaction = option.dataset.faction;

    // 영주 필터는 진영을 옮겨도 유지하고, 그 외 조건은 기존 동작대로 초기화한다.
    const keepLord = active.rarity === "lord" && !searchInput.value.trim();
    searchInput.value = "";
    setAllFilters();
    if (keepLord) {
      active.rarity = "lord";
      document.querySelector('.filter[data-filter-type="rarity"][data-value="all"]')?.classList.remove("active");
      document.querySelector('.filter[data-filter-type="rarity"][data-value="lord"]')?.classList.add("active");
    }
    closeFactionSelect();
    visibleLimit = HERO_PAGE_SIZE;
    render();

    // 선택 후 영웅 목록 시작부가 자연스럽게 이어지도록 너무 과한 스크롤은 하지 않는다.
    document.querySelector(".roster")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });
});

document.addEventListener("click", (event) => {
  if (
    factionSelectShell &&
    !factionSelectShell.contains(event.target)
  ) {
    closeFactionSelect();
  }
});

// ---------------------------
// PWA install / home-screen flow
// ---------------------------
let deferredInstallPrompt = null;

const installAppButton = document.querySelector("#installAppButton");
const installModal = document.querySelector("#installModal");
const installModalBody = document.querySelector("#installModalBody");
const installModalAction = document.querySelector("#installModalAction");

const ua = window.navigator.userAgent || "";
const isIOS = /iphone|ipad|ipod/i.test(ua);
const isAndroid = /android/i.test(ua);
const isKakaoInApp = /KAKAOTALK/i.test(ua);
const isAndroidWebView = /;\s*wv\)/i.test(ua) || /\bwv\b/i.test(ua);
const isOtherInApp =
  /NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua);
const isInAppBrowser = isKakaoInApp || isAndroidWebView || isOtherInApp;

const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

function openInstallModal(mode = "install") {
  if (!installModal) return;

  installModal.hidden = false;
  document.body.classList.add("modal-open");

  if (mode === "inapp") {
    installModalBody.innerHTML = `
      <p><strong>지금은 앱 안의 브라우저로 열려 있어서 바로 설치할 수 없습니다.</strong></p>
      <p>현재 화면의 <strong>⋮ 메뉴</strong>를 누른 뒤
      <strong>Chrome에서 열기</strong> 또는 <strong>다른 브라우저에서 열기</strong>를 선택하세요.</p>
      <p>Chrome에서 이 사이트를 다시 열고 <strong>폰에 도감 추가</strong>를 누르면 설치할 수 있습니다.</p>
      <p class="install-note">카카오톡, 일부 메신저·앱 내부 브라우저에서는 PWA 설치 기능이 제한될 수 있습니다.</p>
    `;
    installModalAction.textContent = "확인";
    return;
  }

  if (mode === "ios") {
    installModalBody.innerHTML = `
      <p>아이폰·아이패드에서는 <strong>Safari</strong>로 열어주세요.</p>
      <ol>
        <li>Safari의 <strong>공유 버튼</strong>을 누릅니다.</li>
        <li><strong>홈 화면에 추가</strong>를 선택합니다.</li>
        <li>오른쪽 위 <strong>추가</strong>를 누르면 완료됩니다.</li>
      </ol>
    `;
    installModalAction.textContent = "확인";
    return;
  }

  if (mode === "manual") {
    installModalBody.innerHTML = `
      <p>브라우저가 자동 설치창을 아직 준비하지 않았습니다.</p>
      <p>Chrome 오른쪽 위 <strong>⋮ 메뉴</strong>에서
      <strong>앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 선택해보세요.</p>
      <p class="install-note">잠시 후 페이지를 새로고침하면 설치 버튼이 활성화되는 경우도 있습니다.</p>
    `;
    installModalAction.textContent = "확인";
    return;
  }

  installModalBody.innerHTML = `
    <p>홈 화면에 <strong>나만겜 영웅 위키</strong> 아이콘을 추가하고 앱처럼 바로 실행할 수 있습니다.</p>
    <p class="install-note">설치해도 별도 회원가입은 필요하지 않습니다.</p>
  `;
  installModalAction.textContent = "지금 설치";
}

function closeInstallModal() {
  if (!installModal) return;
  installModal.hidden = true;
  document.body.classList.remove("modal-open");
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;

  if (installAppButton && !isStandalone) {
    installAppButton.classList.add("ready");
  }
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  closeInstallModal();

  if (installAppButton) {
    installAppButton.classList.add("installed");
    installAppButton.innerHTML = "<span>✓ 설치됨</span>";
  }
});

if (installAppButton) {
  if (isStandalone) {
    installAppButton.classList.add("installed");
    installAppButton.innerHTML = "<span>✓ 설치됨</span>";
  }

  installAppButton.addEventListener("click", () => {
    if (isStandalone) return;

    if (isInAppBrowser) {
      openInstallModal("inapp");
      return;
    }

    if (isIOS) {
      openInstallModal("ios");
      return;
    }

    if (deferredInstallPrompt) {
      openInstallModal("install");
      return;
    }

    openInstallModal("manual");
  });
}

if (installModalAction) {
  installModalAction.addEventListener("click", async () => {
    if (
      isInAppBrowser ||
      isIOS ||
      !deferredInstallPrompt ||
      installModalAction.textContent !== "지금 설치"
    ) {
      closeInstallModal();
      return;
    }

    const promptEvent = deferredInstallPrompt;
    closeInstallModal();

    await promptEvent.prompt();
    await promptEvent.userChoice;

    deferredInstallPrompt = null;
  });
}

document.querySelectorAll("[data-close-install]").forEach((el) => {
  el.addEventListener("click", closeInstallModal);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeFactionSelect();

    if (installModal && !installModal.hidden) {
      closeInstallModal();
    }
  }
});

// Back to top
const backToTopButton = document.querySelector("#backToTopButton");

if (backToTopButton) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const syncBackToTopVisibility = () => {
    backToTopButton.classList.toggle("visible", window.scrollY > 600);
  };

  window.addEventListener("scroll", syncBackToTopVisibility, { passive: true });
  syncBackToTopVisibility();

  backToTopButton.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  });
}

// Register service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}

// v2.14.104: expand only the trait controls; selected filters remain active.
const traitExpandButton = document.querySelector("#traitExpandButton");
const traitFilterGroup = document.querySelector("#traitFilters");
traitExpandButton?.addEventListener("click", () => {
  const expanded = traitExpandButton.getAttribute("aria-expanded") !== "true";
  traitExpandButton.setAttribute("aria-expanded", String(expanded));
  traitExpandButton.innerHTML = expanded ? '접기 <span aria-hidden="true">▴</span>' : '전체 특성 보기 <span aria-hidden="true">▾</span>';
  traitFilterGroup?.classList.toggle("is-expanded", expanded);
  traitFilterGroup?.querySelectorAll("[data-trait-extra]").forEach(button => { button.hidden = !expanded; });
});
