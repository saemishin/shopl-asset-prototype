// 앱(리더·직원) 자산 상세의 연결된 자산 영역과 연결 자산 이동·반납 확인 시트.
// 기준은 Policy_15·대시보드 Web_dc_23 4번·3-3-3·3-4-2와 같고 저장소는 window.AssetLinks를 공유한다.
(() => {
  const L = () => window.AssetLinks;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const STATUS = { assigned: ["배정 중", "assigned"], stock: ["배정 가능", "stock"], repair: ["수리/점검 중", "repair"], lost: ["분실", "lost"], disposed: ["폐기", "disposed"] };
  const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const INFO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8v.01"/></svg>';
  const label = b => `${b.product} · ${b.assetNo}`;
  // A non-interactive placeholder per hidden asset, generated from the permitted count only.
  const maskedRows = count => Array.from({length: count}, () => `<div class="mlink-row link-unavailable-card"><span class="link-unavailable-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><div class="mlink-row-main"><b>조회 불가 자산</b><span class="link-unavailable-mask" aria-hidden="true">••••••••</span></div></div>`).join("");
  const badge = b => `<span class="badge ${STATUS[b.status][1]}">${STATUS[b.status][0]}</span>`;
  const thumb = b => AssetThumbnail.html(b,"thumb");
  function assetSummaryHtml(a) {
    return `<div class="aa-asset-summary" data-current-asset>${thumb(a)}<div class="aa-asset-summary-main"><strong>${esc(a.product)}</strong><span>${esc(a.assetNo)}</span></div></div>`;
  }
  // 현재 자산·배정 정보 카드(대시보드 asset-assignment-summary와 같은 구성)
  function currentCardHtml(a, r, identityInner) {
    return `<div class="asset-assignment-summary" data-current-asset-assignment>${assetSummaryHtml(a)}<div class="asset-assignment-current"><div class="acard-id">${identityInner}</div><span class="acard-date">배정일 <b>${window.fmtDate(r.since)}</b></span></div></div>`;
  }
  function toast(msg) {
    const t = document.createElement("div"), screen = document.querySelector(".mapp-screen"), r = screen ? screen.getBoundingClientRect() : null;
    t.textContent = msg, t.style.cssText = `position:fixed;${r ? `left:${r.left + r.width / 2}px;bottom:${window.innerHeight - r.bottom + 32}px;` : "left:50%;bottom:32px;"}transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:400;max-width:280px;text-align:center`;
    document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  function linkPage(title, z) {
    const page = overlay("mapp-fullpage-back", z);
    page.innerHTML = `<div class="mapp-fullpage-head"><button type="button" class="mapp-back" data-link-back aria-label="뒤로">←</button><span class="mapp-fullpage-head-title">${esc(title)}</span></div><div class="mapp-fullpage-body"></div>`;
    page.querySelector("[data-link-back]").onclick = () => page.remove();
    return page;
  }
  function confirm(title, body, onOk, z = 340) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = z, cb.innerHTML = `<div class="modal" style="width:340px"><div class="body" style="padding-top:20px"><p style="font-size:14px;font-weight:700;margin-bottom:6px">${title}</p>${body ? `<div class="hint" style="margin-top:0">${body}</div>` : ""}</div><div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok>확인</button></div></div>`;
    document.body.appendChild(cb);
    cb.querySelector("[data-no]").onclick = () => cb.remove();
    cb.querySelector("[data-ok]").onclick = () => { cb.remove(), onOk(); };
  }
  const canState = (a, me) => window.AssetAccess.canState(a, me);
  function rowHtml(a, b, me, withCut = true) {
    const cut = withCut && canState(a, me) && canState(b, me);
    return `<div class="mlink-row" data-mlink-open="${b.id}">${thumb(b)}<div class="mlink-row-main"><b>${esc(b.product)}</b><span>${esc(b.assetNo)}</span></div>${badge(b)}${cut ? `<button type="button" class="mlink-cut" data-mlink-cut="${b.id}" aria-label="연결 해제">${CLOSE_ICON}</button>` : ""}</div>`;
  }
  // 배정 탭의 배정 카드 아래 영역(활성 배정이 있을 때만)
  function sectionHtml(a, me) {
    if (!(a.assignments || []).length || a.status === "disposed") return "";
    const v = L().view(a, me), full = L().count(a.id) >= L().MAX;
    return `<div class="dsection mlink-sec">
      <div class="mlink-head"><h2>연결된 자산 <span>${v.visible.length}</span></h2>${canState(a, me) ? `<button type="button" class="btn sm icon-only" aria-label="자산 연결" data-mlink-add${full ? " disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>` : ""}</div>
      ${v.visible.length ? `<div class="mlink-list">${v.visible.slice(0, 5).map(b => rowHtml(a, b, me)).join("")}</div>` : v.hidden ? "" : '<p class="mlink-empty">연결된 자산이 없습니다.</p>'}
      ${v.visible.length > 5 ? `<button type="button" class="mlink-all" data-mlink-all>전체 보기</button>` : ""}
      ${v.hidden ? `<p class="mlink-hidden">조회 불가 자산 ${v.hidden}건</p><div class="mlink-list link-unavailable-list">${maskedRows(v.hidden)}</div>` : ""}
    </div>`;
  }
  function prune(log, cause) {
    L().prune().forEach(([x, y]) => {
      log(x, { script: `자산 연결: 연결 해제(${cause})`, before: label(y), after: "" });
      log(y, { script: `자산 연결: 연결 해제(${cause})`, before: label(x), after: "" });
    });
  }
  function cutConfirm(a, b, log, after) {
    confirm("연결을 해제하시겠습니까?", `<span class="mlink-cut-cards">${assetSummaryHtml(a)}${assetSummaryHtml(b)}</span>배정은 바뀌지 않습니다.`, () => {
      if (!L().remove(a, b)) return toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요."), after();
      log(a, { script: "자산 연결: 연결 해제", before: label(b), after: "" });
      log(b, { script: "자산 연결: 연결 해제", before: label(a), after: "" });
      toast("연결이 해제되었습니다."), after();
    }, 380);
  }
  function wireRows(scope, a, ctx, after, open = ctx.open) {
    scope.querySelectorAll("[data-mlink-open]").forEach(row => row.onclick = e => {
      if (e.target.closest("[data-mlink-cut]")) return;
      const peer = window.DATA.assets.find(b => b.id === row.dataset.mlinkOpen);
      if (!window.AssetAccess.canView(peer, ctx.me)) {
        after();
        window.AssetShare.showAccessError(true);
        return;
      }
      open(peer.id);
    });
    scope.querySelectorAll("[data-mlink-cut]").forEach(btn => btn.onclick = e => {
      e.stopPropagation();
      cutConfirm(a, window.DATA.assets.find(x => x.id === btn.dataset.mlinkCut), ctx.log, after);
    });
  }
  function openAll(a, ctx, scrollTop = 0) {
    const page = linkPage("연결된 자산", 110);
    page.dataset.linkPage = "all";
    const body = page.querySelector(".mapp-fullpage-body");
    function draw() {
      const visible = L().view(a, ctx.me).visible;
      body.innerHTML = `<h3>전체 (${visible.length})</h3><div class="mlink-list">${visible.map(b => rowHtml(a, b, ctx.me)).join("")}</div>`;
      wireRows(body, a, ctx, () => { draw(); ctx.after(); }, id => {
        const offset = body.scrollTop;
        page.remove();
        ctx.open(id, () => openAll(a, ctx, offset));
      });
    }
    draw();
    body.scrollTop = scrollTop;
  }
  function openLinkedDetail(state, id, draw, restoreList, me) {
    if (restoreList || state.linkedDetailBack) {
      const previous = {
        detailAssetId: state.detailAssetId,
        detailTarget: state.detailTarget,
        linkedDetailBack: state.linkedDetailBack
      };
      if ("holderPage" in state) previous.holderPage = state.holderPage;
      const offset = document.querySelector("#app .mapp-screen").scrollTop;
      state.linkedDetailBack = () => {
        Object.assign(state, previous);
        const origin = window.DATA.assets.find(asset => asset.id === previous.detailAssetId);
        if (!window.AssetAccess.canView(origin, me)) {
          document.querySelector("#app [data-mapp-back]")?.click();
          window.AssetShare.showAccessError(true);
          return;
        }
        draw();
        document.querySelector("#app .mapp-screen").scrollTop = offset;
        restoreList?.();
      };
      state.detailTarget = null;
    }
    state.detailAssetId = id;
    if ("holderPage" in state) state.holderPage = 1;
    draw();
  }
  // 휴대폰 화면을 덮는 전체 화면·팝업
  function overlay(cls, z) {
    const screen = document.querySelector(".mapp-screen"), r = screen ? screen.getBoundingClientRect() : { top: 0, left: 0, width: 390, height: 844 };
    const back = document.createElement("div");
    back.className = cls;
    back.style.cssText = `position:absolute;top:${r.top + window.scrollY}px;left:${r.left + window.scrollX}px;width:${r.width}px;height:${r.height}px;z-index:${z};`;
    document.body.appendChild(back);
    return back;
  }
  const targetActive = r => {
    const type = r.employee ? "employee" : "worksite", name = r.employee || r.worksite;
    if (r.worksite) return window.MappWorksitePicker.valid(r);
    if (r.employeeId) return window.TargetPicker.available(r.employee, r.employeeId);
    return !["retired", "resigned", "inactive"].includes(window.DATA.targetStatuses?.[type]?.[name]);
  };
  const emptyListIcon = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M7 11h42v7H7zM7 25h30M7 25v7h24M7 39h22M7 39v7h24"/><circle cx="46" cy="39" r="10"/><path d="m42 35 8 8m0-8-8 8"/></svg>';
  // 앱 공통06. 같은 소분류명이 다른 대분류에도 있을 수 있다.
  const categoryKey = c => JSON.stringify([c.group, c.sub]);
  function groupCategories(cats) {
    const groups = new Map();
    for (const c of cats) {
      if (!groups.has(c.group)) groups.set(c.group, []);
      groups.get(c.group).push(c);
    }
    return groups;
  }
  function openSubSelect(cats, current, onApply) {
    const groups = groupCategories(cats);
    const selected = new Set(current.map(categoryKey));
    const p = overlay("mapp-fullpage-back sub-picker", 160);
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-label", "분류");
    p.innerHTML = `
      <div class="mapp-fullpage-head"><span class="mapp-fullpage-head-title">분류</span><button type="button" class="mapp-add-category-close" data-sp-close aria-label="닫기">×</button></div>
      <div data-sp-tools>
        <label class="pk-query"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" data-sp-q placeholder="검색" aria-label="분류 검색" autocomplete="off"></label>
        <label class="mapp-pick-row sp-all"><input type="checkbox" data-sp-all>전체 선택</label>
      </div>
      <div data-sp-body>
        ${[...groups].map(([name, items], i) => `<section>
          <div class="sp-head">
            <label class="mapp-pick-row"><input type="checkbox" data-sp-group="${i}"><span>${esc(name)}</span></label>
            <button type="button" data-sp-fold aria-expanded="true" aria-label="${esc(name)} 접기"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 12 5-5 5 5"/></svg></button>
          </div>
          <div class="sp-children">${items.map(c => `<label class="mapp-pick-row"><input type="checkbox" data-sp-sub="${esc(c.sub)}"><span>${esc(c.sub)}</span></label>`).join("")}</div>
        </section>`).join("")}
        <div class="pk-empty" role="status">${emptyListIcon}<span></span></div>
      </div>
      <button type="button" class="pk-apply" data-sp-apply>적용</button>`;
    const input = p.querySelector("[data-sp-q]"), all = p.querySelector("[data-sp-all]");
    const body = p.querySelector("[data-sp-body]"), apply = p.querySelector("[data-sp-apply]");
    const empty = body.querySelector(".pk-empty"), sections = body.querySelectorAll("section");
    const collapsed = new Set(), searchCollapsed = new Set();
    let noCategories = !cats.length;
    const rows = [...groups].map(([name, items], i) => {
      const section = sections[i];
      const check = section.querySelector("[data-sp-group]"), fold = section.querySelector("[data-sp-fold]");
      const children = section.querySelector(".sp-children");
      const options = [...children.querySelectorAll("input")].map((box, j) => {
        const key = categoryKey(items[j]);
        const option = { key, box, text: items[j].sub.toLowerCase() };
        box.onchange = () => toggle([option], box.checked);
        return option;
      });
      return { name, section, check, fold, children, options };
    });
    function toggle(options, on) {
      for (const { key } of options) on ? selected.add(key) : selected.delete(key);
      draw();
    }
    function draw() {
      const query = input.value.trim().toLowerCase();
      const folded = query ? searchCollapsed : collapsed;
      const results = [];
      p.querySelector("[data-sp-tools]").hidden = noCategories;
      for (const { name, section, check, fold, children, options } of rows) {
        const whole = name.toLowerCase().includes(query);
        const matches = noCategories ? [] : options.filter(o => whole || o.text.includes(query));
        section.hidden = !matches.length;
        if (section.hidden) continue;
        results.push(...matches);
        for (const o of options) {
          o.box.parentElement.hidden = !whole && !o.text.includes(query);
          o.box.checked = selected.has(o.key);
        }
        check.checked = matches.every(o => o.box.checked);
        check.onchange = () => toggle(matches, check.checked);
        children.hidden = folded.has(name);
        fold.setAttribute("aria-expanded", String(!children.hidden));
        fold.setAttribute("aria-label", name + (children.hidden ? " 펼치기" : " 접기"));
        fold.onclick = () => { children.hidden ? folded.delete(name) : folded.add(name); draw(); };
      }
      const hasResults = results.length > 0;
      all.closest(".sp-all").hidden = !hasResults;
      all.disabled = !hasResults;
      apply.hidden = !hasResults;
      apply.disabled = !hasResults;
      all.checked = hasResults && results.every(o => o.box.checked);
      all.onchange = () => toggle(results, all.checked);
      empty.hidden = hasResults;
      if (!empty.hidden) empty.querySelector("span").textContent = noCategories ? "선택할 수 있는 분류가 없습니다." : "결과가 없습니다.";
    }
    input.oninput = () => { searchCollapsed.clear(); body.scrollTop = 0; draw(); };
    p.querySelector("[data-sp-close]").onclick = () => p.remove();
    apply.onclick = () => {
      if (apply.disabled) return;
      const result = cats.filter(c => selected.has(categoryKey(c)));
      p.remove();
      onApply(result.length === cats.length ? [] : result);
    };
    function reset(example = "default") {
      noCategories = !cats.length || example === "candidates-none";
      selected.clear();
      collapsed.clear();
      searchCollapsed.clear();
      input.value = example === "search-none" ? "검색결과없는조건" : "";
      body.scrollTop = 0;
      const group = rows.find(r => r.options.length > 1);
      if (example === "partial" && group) selected.add(group.options[0].key);
      if (example === "folded" && rows.length) collapsed.add(rows[0].name);
      if (example === "all") cats.forEach(c => selected.add(categoryKey(c)));
      if (example === "default") current.forEach(c => selected.add(categoryKey(c)));
      draw();
    }
    window.MobileCases?.fixture(p, "분류 선택", "App 공통06", [
      ["none", "선택 없음", "2·4·5번", () => reset("none"), !cats.length],
      ["partial", "소분류 일부 선택", "2·4번", () => reset("partial"), !rows.some(r => r.options.length > 1)],
      ["all", "전체 선택", "2·4번", () => reset("all"), !cats.length],
      ["folded", "대분류 접힘", "3번", () => reset("folded"), !cats.length],
      ["search-none", "검색 결과 없음", "1·2·5번", () => reset("search-none"), !cats.length],
      ["candidates-none", "선택 가능한 분류 없음", "4·5번", () => reset("candidates-none")]
    ], () => reset());
    draw();
  }
  // 공통05. 분류와 검색어는 화면 안에서만 사용한다. 자산의 선택 순서와 선택 당시 소분류는 저장까지 보존한다.
  function openAssetPick({ me, candidates, initialIds = [], initialSubs = [], initialCategories = new Map(),
      limit = Infinity, showStatus = false, onApply }) {
    const pageSize = 20;
    const cats = window.DATA.categories.filter(c => window.AssetAccess.scope(c, "view", me) && window.AssetAccess.scope(c, "assign", me));
    const groups = [...groupCategories(cats)];
    const selection = new Map();
    const p = overlay("mapp-fullpage-back asset-picker", 150);
    p.setAttribute("role", "dialog");
    p.setAttribute("aria-label", "자산 선택");
    p.innerHTML = `
      <header class="mapp-fullpage-head">
        <button type="button" class="mapp-back" data-pk-back aria-label="뒤로">←</button>
        <span class="mapp-fullpage-head-title">자산 선택</span>
      </header>
      <div class="pk-filter">
        <strong>분류</strong>
        <div data-pk-filters>
          <button type="button" aria-label="분류 초기화" data-pk-reset hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6v5h-5M20 11a8 8 0 1 0-2 7"/></svg></button>
          ${groups.map(([name]) => `<button type="button" data-pk-sub="${esc(name)}" aria-haspopup="dialog">
            <span data-pk-sub-label></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
          </button>`).join("")}
        </div>
      </div>
      <div class="mapp-fullpage-body">
        <label class="pk-query"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="품목명/고유관리번호" aria-label="품목명/고유관리번호" data-pk-q autocomplete="off"></label>
        <div class="mapp-pick-list" data-pk-list></div>
      </div>
      <button type="button" class="pk-apply" data-pk-apply disabled>적용</button>`;
    const list = p.querySelector("[data-pk-list]"), input = p.querySelector("[data-pk-q]");
    const apply = p.querySelector("[data-pk-apply]"), filters = p.querySelector("[data-pk-filters]");
    const resetFilter = filters.querySelector("[data-pk-reset]"), chips = filters.querySelectorAll("[data-pk-sub]");
    const scroll = p.querySelector(".mapp-fullpage-body");
    let subs, fixtureEmpty, matches, offset;
    function update() {
      const full = selection.size >= limit;
      for (const box of list.querySelectorAll("[data-pk-id]")) {
        box.checked = selection.has(box.dataset.pkId);
        box.disabled = full && !box.checked;
      }
      apply.disabled = selection.size > limit || (!selection.size && !initialIds.length);
    }
    function nextPage() {
      const batch = matches.slice(offset, offset + pageSize);
      offset += batch.length;
      list.insertAdjacentHTML("beforeend", batch.map(a => `<label class="mapp-pick-row">
        <input type="checkbox" data-pk-id="${esc(a.id)}">
        <span class="pk-card">${window.AssetThumbnail.html(a)}
          <span class="pk-info">${showStatus ? badge(a) : ""}
            <span class="mapp-pick-name">${esc(a.product)}</span>
            <span class="mapp-pick-no">${esc(a.assetNo)}</span>
          </span>
        </span></label>`).join(""));
      update();
    }
    // 칩과 팝업 모두 분류 관리 순서로 표시한다. 필터는 모든 대분류에서 함께 적용한다.
    function setFilter(values) {
      subs = values;
      const keys = new Set(subs.map(categoryKey));
      resetFilter.hidden = !keys.size;
      filters.scrollLeft = 0;
      groups.forEach(([name, items], i) => {
        const selected = items.filter(c => keys.has(categoryKey(c)));
        const label = selected.length ? selected[0].sub + (selected.length > 1 ? "+" + (selected.length - 1) : "") : name;
        const chip = chips[i];
        chip.querySelector("[data-pk-sub-label]").textContent = label;
        chip.classList.toggle("is-selected", !!selected.length);
        chip.setAttribute("aria-label", name + " 분류 선택, " + (selected.length ? selected.map(c => c.sub).join(", ") : "미선택"));
      });
      draw();
    }
    function draw() {
      const query = input.value.trim().toLowerCase();
      const pool = fixtureEmpty ? [] : candidates();
      const keys = new Set(subs.map(categoryKey));
      matches = pool.filter(a => (!keys.size || keys.has(categoryKey(a))) &&
        (!query || [a.product, a.assetNo].some(value => String(value || "").toLowerCase().includes(query)))).sort(byName);
      offset = 0;
      scroll.scrollTop = 0;
      list.replaceChildren();
      if (!matches.length) {
        list.innerHTML = `<div class="pk-empty" role="status">${emptyListIcon}${pool.length ? "결과가 없습니다." : "배정할 수 있는 자산이 없습니다."}</div>`;
      }
      nextPage();
    }
    scroll.onscroll = () => {
      if (offset < matches.length && scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 32) nextPage();
    };
    list.onchange = e => {
      const box = e.target.closest("[data-pk-id]");
      if (!box) return;
      const id = box.dataset.pkId;
      if (box.checked && selection.size < limit) selection.set(id, categoryKey(matches.find(a => a.id === id)));
      if (!box.checked) selection.delete(id);
      update();
    };
    chips.forEach(chip => chip.onclick = () => openSubSelect(cats, subs, setFilter));
    resetFilter.onclick = () => setFilter([]);
    input.oninput = draw;
    p.querySelector("[data-pk-back]").onclick = () => p.remove();
    apply.onclick = () => {
      if (apply.disabled) return;
      p.remove();
      onApply([...selection.keys()], selection);
    };
    const sampleSub = cats.find(c => c.sub === "노트북") || cats[0];
    // 전체 선택으로 정규화되지 않도록 예시에서도 한 항목 이상은 남긴다.
    const sampleGroup = groups.find(([, items]) => items.length >= 2);
    const sampleMultiple = [];
    if (sampleGroup) {
      const secondGroup = groups.find(([name]) => name !== sampleGroup[0]);
      const sample = [...sampleGroup[1].slice(0, 3), ...(secondGroup?.[1].slice(0, 2) || [])];
      sampleMultiple.push(...sample.slice(0, cats.length - 1));
    }
    function reset(example = "default") {
      fixtureEmpty = example === "empty";
      input.value = example === "search-none" ? "검색결과없는조건" : "";
      selection.clear();
      if (example === "default") initialIds.forEach(id => selection.set(id, initialCategories.get(id)));
      const presets = { default: initialSubs, "filter-one": [sampleSub], "filter-multiple": sampleMultiple };
      setFilter(presets[example] || []);
      const count = { one: 1, several: 3, limit }[example];
      if (count) {
        matches.slice(0, Math.min(count, limit)).forEach(a => selection.set(a.id, categoryKey(a)));
        update();
      }
    }
    reset();
    const available = candidates().length;
    window.MobileCases?.fixture(p, "자산 선택", "App 공통05", [
      ["filter-all", "분류 · 전체 조회", "Case 2-1", () => reset("filter-all")],
      ["filter-one", "분류 · 소분류 1개", "Case 2-2", () => reset("filter-one"), cats.length < 2],
      ["filter-multiple", "분류 · 같은 대분류에서 2개 이상", "Case 2-3", () => reset("filter-multiple"), sampleMultiple.length < 2],
      ["none", "선택 없음", "4·5번", () => reset("none")],
      ["one", "한 개 선택", "4·5번", () => reset("one"), !available || !limit],
      ["several", "복수 선택", "4·5번", () => reset("several"), Math.min(limit, available) < 2],
      ["limit", "선택 상한 도달", "4번", () => reset("limit"), !Number.isFinite(limit) || available < limit],
      ["search-none", "검색 결과 없음", "3·4번", () => reset("search-none"), !available],
      ["empty", "후보 없음", "4번", () => reset("empty")]
    ], () => reset());
  }
  const byName = (x, y) => String(x.product).localeCompare(String(y.product), "ko") || String(x.assetNo || "").localeCompare(String(y.assetNo || ""));
  function selectionLabel(assets) {
    if (!assets.length) return "";
    return assets.length === 1 ? assets[0].product : `${assets[0].product} +${assets.length - 1}`;
  }
  function pickAssigned(a, ctx, applied, limit, onApply) {
    const page = linkPage("배정된 자산 연결", 145);
    page.dataset.linkPage = "assigned";
    const body = page.querySelector(".mapp-fullpage-body");
    body.innerHTML = `<div class="acard-id">${ctx.identityInner(a.assignments[0])}</div><div class="mlink-list" data-candidates></div>`;
    page.insertAdjacentHTML("beforeend", '<div class="mapp-fullpage-foot mapp-return-actions"><button type="button" class="btn" data-cancel>취소</button><button type="button" class="btn primary" data-apply>적용</button></div>');
    const list = body.querySelector("[data-candidates]");
    const candidates = L().candidates(a, ctx.me);
    const draft = new Set(applied);
    const apply = page.querySelector("[data-apply]");
    function draw() {
      list.innerHTML = candidates.map(b => {
        const checked = draft.has(b.id);
        return `<label class="mlink-cand">
          <input type="checkbox" data-pick="${esc(b.id)}"${checked ? " checked" : ""}${!checked && draft.size >= limit ? " disabled" : ""}>
          <span class="mlink-cand-card">${badge(b)}<b>${esc(b.product)}</b><span class="mlink-cand-no">${esc(b.assetNo)}</span></span>
        </label>`;
      }).join("") || '<p class="mlink-empty">연결할 수 있는 자산이 없습니다.</p>';
      apply.disabled = draft.size > limit || (draft.size === applied.size && [...draft].every(id => applied.has(id)));
    }
    list.onchange = e => {
      const box = e.target.closest("[data-pick]");
      if (!box) return;
      if (box.checked) draft.add(box.dataset.pick); else draft.delete(box.dataset.pick);
      draw();
    };
    page.querySelector("[data-cancel]").onclick = () => page.remove();
    apply.onclick = () => { onApply(draft); page.remove(); };
    draw();
  }
  function commitLinkBatch(origin, existing, fresh, record, log) {
    log = window.assetSaveHistory(log);
    const targets = [...existing, ...fresh];
    const snapshots = [origin, ...targets].map(asset => ({
      asset, assignments: asset.assignments, status: asset.status, history: asset._activityLog?.slice()
    }));
    const added = [];
    try {
      for (const asset of fresh) {
        // Seed existing history from the pre-assignment state.
        log(asset, { script: "배정 관리: 신규 배정", target: { ...record }, before: "", after: window.fmtDate(record.since) });
        asset.assignments = [{ ...record }];
        if (asset.status === "stock") asset.status = "assigned";
      }
      for (const asset of targets) {
        if (!L().add(origin, asset)) throw new Error("ASSET_LINK_CHANGED");
        added.push(asset);
      }
      for (const asset of targets) {
        log(origin, { script: "자산 연결: 연결", relatedAssetId: asset.id, before: "", after: label(asset) });
        log(asset, { script: "자산 연결: 연결", relatedAssetId: origin.id, before: "", after: label(origin) });
      }
    } catch (error) {
      for (const asset of added) L().remove(origin, asset);
      for (const { asset, assignments, status, history } of snapshots) {
        asset.assignments = assignments;
        asset.status = status;
        if (history === undefined) delete asset._activityLog;
        else asset._activityLog = history;
      }
      throw error;
    }
  }
  // 자산 연결 전체 화면: 배정 대상 → 연결되지 않은 자산 → 새로 배정할 자산 선택 → 배정일
  function openAdd(a, ctx) {
    const room = () => Math.max(0, L().MAX - L().count(a.id));
    const same = new Set(), f = { newIds: [], dateIso: "" };
    let r = a.assignments[0], originalTarget = L().targetKey(a);
    const p = overlay("mapp-fullpage-back", 100);
    p.innerHTML = `
      <div class="mapp-fullpage-head">
        <button type="button" class="mapp-back" data-la-back aria-label="뒤로">←</button>
        <span class="mapp-fullpage-head-title">자산 연결</span>
      </div>
      <div class="mapp-fullpage-body" data-la-body></div>
      <div class="mapp-fullpage-foot"><button type="button" class="btn primary" data-la-save disabled>저장</button></div>`;
    const body = p.querySelector("[data-la-body]"), save = p.querySelector("[data-la-save]");
    const chip = (val, openKey, clearKey) => val ? `<div class="aa-target-selected"><button type="button" class="perm-chip" ${openKey}>${esc(val)}</button><button type="button" class="aa-target-x" ${clearKey} aria-label="선택 해제">${CLOSE_ICON}</button></div>` : `<button type="button" class="perm-target-btn" ${openKey}><span class="muted">선택</span><span class="chev">›</span></button>`;
    const canAssignAndLink = asset => asset && asset.id !== a.id && !asset.deleted_at && !asset.assignments?.length &&
      ["stock", "lost", "repair"].includes(asset.status) && canState(asset, ctx.me) &&
      window.AssetAccess.canView(asset, ctx.me) && !L().linked(a.id, asset.id);
    const newAssignmentCandidates = () => window.DATA.assets.filter(canAssignAndLink);
    const draw = () => {
      const canLink = !!L().targetKey(a) && canState(a, ctx.me);
      const byId = id => window.DATA.assets.find(asset => asset.id === id);
      const assetLabel = selectionLabel(f.newIds.map(byId).filter(Boolean));
      const assignedLabel = selectionLabel([...same].map(byId).filter(Boolean));
      body.innerHTML = `
        ${r ? currentCardHtml(a, r, ctx.identityInner(r)) : assetSummaryHtml(a)}
        <section class="mlink-add-sec"><h3>배정된 자산 연결</h3>
          ${canLink ? chip(assignedLabel, "data-la-assigned", "data-la-assigned-clear") : '<p class="mlink-empty">연결할 수 있는 자산이 없습니다.</p>'}
          <p class="link-section-help">현재 배정 대상에게 배정되어 있는 자산입니다.</p></section>
        ${canLink && targetActive(r) ? `<section class="mlink-add-sec"><h3>자산 추가 연결</h3><p class="link-section-help">현재 배정 대상에게 새로 배정하며 자산을 연결합니다.</p>
          <div class="field"><label>자산</label>${chip(assetLabel, "data-la-asset", "data-la-asset-clear")}</div>
          <div class="field"><label for="mlink-assignment-date">배정일</label><div class="mapp-date-wrap">
            <button type="button" id="mlink-assignment-date" class="perm-target-btn" data-la-date aria-label="배정일 ${f.dateIso ? window.fmtDate(f.dateIso) : "선택"}">
              ${f.dateIso ? window.fmtDate(f.dateIso) : '<span class="muted">선택</span>'}<span class="chev" aria-hidden="true">⌄</span>
            </button></div></div></section>` : ""}`;
      const assignedButton = body.querySelector("[data-la-assigned]");
      if (assignedButton) assignedButton.onclick = () => pickAssigned(a, ctx, same, Math.max(0, room() - f.newIds.length), draft => {
        same.clear();
        draft.forEach(id => same.add(id));
        draw();
      });
      const assetBtn = body.querySelector("[data-la-asset]");
      assetBtn && (assetBtn.onclick = () => openAssetPick({ me: ctx.me, candidates: newAssignmentCandidates, showStatus: true, initialIds: f.newIds, limit: Math.max(0, room() - same.size), onApply: ids => { f.newIds = ids, draw(); } }));
      const dateBtn = body.querySelector("[data-la-date]");
      dateBtn && (dateBtn.onclick = () => ctx.pickDate(f.dateIso, v => { f.dateIso = v, draw(); }));
      [["[data-la-assigned-clear]", () => same.clear()], ["[data-la-asset-clear]", () => { f.newIds = []; }]].forEach(([q, fn]) => {
        const x = body.querySelector(q);
        x && (x.onclick = e => { e.stopPropagation(), fn(), draw(); });
      });
      const count = same.size + f.newIds.length;
      save.disabled = !canLink || !count || count > room() || (f.newIds.length > 0 && !f.dateIso);
    };
    p.querySelector("[data-la-back]").onclick = () => {
      if (!(same.size || f.newIds.length || f.dateIso)) return p.remove();
      MappExit.confirm(() => p.remove());
    };
    const demo = window.PrototypeCases?.linkChanges(a, sample => {
      if (sample) { same.clear(); same.add(sample.same.id); f.newIds = [sample.fresh.id]; }
      if (!same.size && !f.newIds.length) {
        const stock = newAssignmentCandidates()[0];
        if (stock && targetActive(r)) f.newIds = [stock.id];
        else {
          const peer = L().candidates(a, ctx.me)[0];
          if (peer) same.add(peer.id);
        }
      }
      if (f.newIds.length && !f.dateIso) f.dateIso = "2026-09-01";
      draw();
    }, "App(E,L)04 · Case 6-6", ctx.scoped, targetActive(r));
    if (demo) window.MobileCases?.fixture(p, "자산 연결", "App(E,L)04 · 6-6번", demo.cases, demo.reset);
    save.onclick = () => {
      if (save.disabled) return;
      demo?.beforeSave();
      const source = window.DATA.assets.find(asset => asset.id === a.id);
      if (!source || source.deleted_at || !window.AssetAccess.canView(source, ctx.me)) {
        p.remove();
        document.querySelector("#app [data-mapp-back]")?.click();
        window.AssetShare.showAccessError(true);
        return;
      }
      const changed = "설정이 변경되었습니다. 잠시 후 다시 시도해주세요.";
      const target = L().targetKey(source);
      const moved = target !== originalTarget;
      const changedRecord = moved || r !== source.assignments?.[0];
      a = source;
      if (!target || (ctx.scoped && moved)) {
        p.remove();
        ctx.refreshDetail();
        toast(changed);
        return;
      }
      r = a.assignments[0];
      originalTarget = target;
      if (moved) f.newIds = [];
      if (!canState(a, ctx.me)) {
        same.clear();
        f.newIds = [];
        ctx.refreshDetail();
        draw();
        toast(changed);
        return;
      }

      const count = same.size + f.newIds.length;
      const candidates = L().candidates(a, ctx.me);
      const eligible = new Map(candidates.map(b => [b.id, b]));
      const existing = [...same].map(id => eligible.get(id)).filter(b => b && L().count(b.id) < L().MAX);
      const byId = new Map(window.DATA.assets.map(asset => [asset.id, asset]));
      const fresh = f.newIds.map(id => byId.get(id)).filter(asset =>
        targetActive(r) && canAssignAndLink(asset) && L().count(asset.id) < L().MAX);
      if (changedRecord || existing.length + fresh.length !== count || count > room()) {
        if (changedRecord) ctx.refreshDetail();
        same.clear();
        existing.forEach(asset => same.add(asset.id));
        f.newIds = fresh.map(asset => asset.id);
        toast(changed);
        draw();
        return;
      }

      const record = { employee: r.employee || null, ...(r.employeeId ? {employeeId:r.employeeId} : {}), worksite: r.worksite || null, ...(r.worksiteId ? {worksiteId:r.worksiteId} : {}), since: f.dateIso };
      try {
        commitLinkBatch(a, existing, fresh, record, ctx.log);
      } catch (error) {
        toast(error.message === "ASSET_LINK_CHANGED" ? changed : "에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
        draw();
        return;
      }
      p.remove(), toast("저장되었습니다."), ctx.after();
    };
    draw();
  }
  function wire(root, a, ctx) {
    const sec = root.querySelector(".mlink-sec");
    if (!sec) return;
    sec.querySelector("[data-mlink-add]")?.addEventListener("click", () => openAdd(a, ctx));
    sec.querySelector("[data-mlink-all]")?.addEventListener("click", () => openAll(a, ctx));
    wireRows(sec, a, ctx, ctx.after);
  }
  // Selection stays in the first step, including across target/date redraws.
  function createChoice(a, kind, me) {
    const hasLinks = !!L().count(a.id), verb = kind === "reassign" ? "이동" : "반납", plan = L().togetherPlan(a, me);
    let mode = "all";
    const html = () => hasLinks ? `<div class="field" data-mlink-choice><label>연결 자산 처리</label><div class="mlink-modes"><label class="radio-row"><input type="radio" name="mlink-mode" value="all"${mode === "all" ? " checked" : ""}><span>함께</span></label><label class="radio-row"><input type="radio" name="mlink-mode" value="one"${mode === "one" ? " checked" : ""}><span>이 자산만</span></label></div><div data-linked-body></div></div>` : "";
    const wire = root => {
      const area = root.querySelector("[data-mlink-choice]");
      if (!area) return;
      const rows = list => list.map(b => `<div class="mlink-row mlink-row-plain"><div class="mlink-row-main"><b>${esc(b.product)}</b><span>${esc(b.assetNo)}</span></div>${badge(b)}</div>`).join("");
      const others = plan.move.filter(b => b.id !== a.id);
      const cutCount = plan.cutVisible.length + plan.cutHidden;
      const summaryCount = others.length + cutCount;
      const summaryName = others.length ? others[0].product : "연결이 끊어질 자산";
      const summaryLabel = summaryCount > 1 ? `${summaryName} +${summaryCount - 1}` : summaryName;
      const excluded = cutCount ? `<div class="mlink-group warn"><div class="mlink-group-head">연결이 끊어질 자산 <b>${cutCount}</b>건</div><p class="tg-permission-note">배정 및 상태 관리 권한이 없습니다.</p><div class="mlink-list">${rows(plan.cutVisible)}${maskedRows(plan.cutHidden)}</div></div>` : "";
      const note = '<p class="mlink-note">반납 시 연결은 모두 해제됩니다.</p>';
      const draw = () => {
        const body = area.querySelector("[data-linked-body]");
        if (mode === "one") {
          body.innerHTML = kind === "return" ? note : '<p class="mlink-note">이 자산에 연결된 자산들은 해제됩니다.</p>';
          return;
        }
        const summary = summaryCount ? `<button type="button" class="perm-target-btn" data-process-list><span>${esc(summaryLabel)}</span><span aria-hidden="true">›</span></button>` : "";
        body.innerHTML = summary + (kind === "return" ? note : "");
        const detail = body.querySelector("[data-process-list]");
        if (detail) detail.onclick = () => {
          const page = linkPage("연결 자산 처리", 155);
          page.dataset.linkPage = "process";
          const title = kind === "return" ? "함께 반납할 자산" : "함께 이동할 자산";
          const together = others.length ? `<div class="mlink-group"><div class="mlink-group-head">${title} <b>${others.length}</b>건</div><div class="mlink-list">${rows(others)}</div></div>` : "";
          page.querySelector(".mapp-fullpage-body").innerHTML = together + excluded;
        };
      };
      area.querySelectorAll('[name="mlink-mode"]').forEach(r => r.onchange = () => { mode = r.value; draw(); });
      draw();
    };
    return { html, wire, plan, get mode() { return mode; }, valid: () => !hasLinks || mode !== "all" || L().togetherPlan(a, me).signature === plan.signature };
  }
  function returnReview(a, me, currentHtml, onRun, onStale) {
    const choice = createChoice(a, "return", me);
    const hasLinks = L().count(a.id) > 0;
    const s = overlay(hasLinks ? "mapp-fullpage-back" : "modal-back mapp-return-back", 120);
    const buttons = '<button type="button" class="btn" data-close>취소</button><button type="button" class="btn primary" data-save>저장</button>';
    const content = `<p class="mapp-return-note">현재 배정을 종료합니다.</p>${currentHtml}`;
    s.dataset.returnView = hasLinks ? "page" : "popup";
    s.innerHTML = hasLinks
      ? `<div class="mapp-fullpage-head"><span class="mapp-fullpage-head-title">반납</span></div>
         <div class="mapp-fullpage-body"><h3>기존 배정</h3>${content}${choice.html()}</div>
         <div class="mapp-fullpage-foot mapp-return-actions">${buttons}</div>`
      : `<div class="modal" role="dialog" aria-modal="true" aria-label="반납">
           <h3>반납</h3><div class="body">${content}</div><div class="foot">${buttons}</div>
         </div>`;
    choice.wire(s);
    s.querySelector("[data-close]").onclick = () => s.remove();
    s.querySelector("[data-save]").onclick = () => confirm("반납하시겠습니까?", "현재 배정을 종료합니다.", () => {
      if (!canState(a, me) || !a.assignments?.length || hasLinks !== (L().count(a.id) > 0) || !choice.valid()) { s.remove(); toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요."); onStale?.(); return; }
      if (s.dataset.returnFailure === "once") {
        delete s.dataset.returnFailure;
        toast("일시적인 에러가 발생했습니다. 다시 시도해 보세요.");
        return;
      }
      s.remove(); onRun(choice.mode, choice.plan);
    });
  }
  // 함께 처리 실행: 이동은 같은 기록을 모두에 적용하고 경계 연결을 끊는다.
  function runReassign(a, mode, plan, record, log, name) {
    log = window.assetSaveHistory(log);
    const items = mode === "all" ? plan.move : [a];
    // Initialize original activity snapshots before the atomic record transition.
    window.AssetMoves.moveBatch(items,record,"2026-09-04",name,log,a);
    // 이동 대상과 기존 대상의 연결은 prune에서 해제하며 양쪽에 이력을 남긴다.
    prune(log, "이동");
  }
  function runReturn(a, mode, plan, log, nextStatus) {
    log = window.assetSaveHistory(log);
    const one = (x, note) => {
      const rec = x.assignments[0];
      x.assignments = [];
      if (x.status === "assigned") x.status = nextStatus(x);
      log(x, { script: "배정 관리: 반납" + (note || ""), ...(x !== a ? {originAssetId:a.id} : {}), target: rec, before: window.fmtDate(rec.since), after: "" });
    };
    mode === "all" ? plan.move.forEach(x => one(x, x === a ? "" : ` (${a.product} · ${a.assetNo}과 함께)`)) : one(a);
    prune(log, "반납");
  }
  // 이력 계산과 원인 작업이 성공해야 실제 연결 및 상대 자산의 이력을 변경한다.
  function detachAll(asset, log, cause, complete) {
    log = window.assetSaveHistory(log);
    const copyWithLog = item => ({ ...item, _activityLog: item._activityLog?.slice() });
    const source = copyWithLog(asset);
    const script = '자산 연결: 연결 해제(' + cause + ')';
    const peers = L().partners(asset.id).map(peer => {
      const updated = copyWithLog(peer);
      log(source, { script, before: label(peer), after: '' });
      log(updated, { script, before: label(asset), after: '' });
      return { peer, history: updated._activityLog };
    });
    const original = asset._activityLog;
    asset._activityLog = source._activityLog;
    try {
      complete();
    } catch (error) {
      asset._activityLog = original;
      throw error;
    }
    for (const { peer, history } of peers) {
      L().remove(asset, peer);
      peer._activityLog = history;
    }
  }
  window.MappLinks = { categoryKey, openLinkedDetail, currentCardHtml, openAssetPick, openSubSelect, assetSummaryHtml, sectionHtml, wire, createChoice, returnReview, runReassign, runReturn, prune, detachAll };
})();
