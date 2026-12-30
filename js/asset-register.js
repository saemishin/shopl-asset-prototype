(function () {
  const normalizeTagName = value => value.trim().replace(/\s+/g, " ");
  function bindTagNameInput(input, onInput) {
    function insertWithoutSeparator(event, text) {
      if (!text || !text.includes("|")) return;
      event.preventDefault();
      const start = input.selectionStart,
        end = input.selectionEnd,
        room = input.maxLength < 0 ? text.length : Math.max(0, input.maxLength - input.value.length + end - start),
        allowed = text.replace(/\|/g, "").slice(0, room);
      allowed && (input.setRangeText(allowed, start, end, "end"), input.dispatchEvent(new Event("input", {
        bubbles: !0
      })));
    }
    input.addEventListener("beforeinput", event => {
      event.isComposing || insertWithoutSeparator(event, event.data);
    }), input.addEventListener("paste", event => insertWithoutSeparator(event, event.clipboardData.getData("text"))), input.addEventListener("input", () => {
      const before = input.value;
      if (before.includes("|")) {
        const start = before.slice(0, input.selectionStart).replace(/\|/g, "").length,
          end = before.slice(0, input.selectionEnd).replace(/\|/g, "").length;
        input.value = before.replace(/\|/g, ""), input.setSelectionRange(start, end);
      }
      onInput();
    });
  }
  function toast(msg) {
    const t = document.createElement("div");
    t.setAttribute("role", "status");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:300;box-shadow:0 8px 24px rgba(0,0,0,.25)", document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  const CLOSE_ICON_SM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    TAG_COLORS = [{
      fg: "#3461c9",
      bg: "#eaf1ff"
    }, {
      fg: "#6b3fd4",
      bg: "#f1ecff"
    }, {
      fg: "#c23c56",
      bg: "#fdecef"
    }, {
      fg: "#1f8f5f",
      bg: "#e8f8f0"
    }, {
      fg: "#b5790a",
      bg: "#fdf3e0"
    }, {
      fg: "#1f8fae",
      bg: "#e6f6fa"
    }];
  function tagColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return TAG_COLORS[Math.abs(h) % TAG_COLORS.length];
  }
  // The saved name is the tag identity in the in-memory model. Keep it on undo.
  window.AssetTagDraft = {
    add(rows, originals, name) {
      const restore = originals.includes(name) && !rows.some(row => row.orig === name);
      rows.unshift({name, orig: restore ? name : null});
    },
    changed(rows, originals) {
      return rows.length !== originals.length ||
        rows.some(row => row.orig === null || row.orig !== normalizeTagName(row.name));
    }
  };

  function openTagManageModal(onSaved, onPermissionLost) {
    if (!window.hasPrototypeAssetManagePermission()) return;
    const esc = window.AssetExtra.esc;
    // Synthetic case lists stay inside the modal until a successful save.
    const companyTags = window.DATA.tags;
    let master = companyTags, saveCase = "";
    const originalTags = [...master], caseSeedTags = [...master];
    let draft = master.map(t => ({
      name: t,
      orig: t
    }));
    const back = document.createElement("div");
    back.className = "modal-back", back.innerHTML = `
      <div class="modal sm tag-manager" role="dialog" aria-modal="true" aria-label="태그 관리">
        <h3>태그 관리</h3>
        <div class="body">
          <p class="tpl-manage-desc">자산에 사용할 태그를 추가하고 관리합니다.</p>
          <div class="tag-manage-add">
            <input type="text" class="cat-manage-input" data-tm-input placeholder="입력" aria-label="추가할 태그명" aria-describedby="tm-add-err" maxlength="20">
            <button type="button" data-tm-add aria-label="태그 추가" disabled>
              <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10h14M10 3v14" stroke="currentColor" stroke-width="1.8"/></svg>
            </button>
          </div>
          <p class="field-err" id="tm-add-err" data-tm-add-err hidden>동일한 명칭이 존재합니다.</p>
        </div>
        <div class="tag-manage-list" data-tm-list></div>
        <div class="foot">
          <button type="button" class="btn" data-tm-cancel>취소</button>
          <button type="button" class="btn primary" data-tm-save disabled>저장</button>
        </div>
      </div>`, document.body.appendChild(back);
    const listEl = back.querySelector("[data-tm-list]"),
      addInput = back.querySelector("[data-tm-input]"),
      addBtn = back.querySelector("[data-tm-add]"),
      addErr = back.querySelector("[data-tm-add-err]"),
      saveBtn = back.querySelector("[data-tm-save]");
    function dupNameSet() {
      const names = new Set(), duplicates = new Set();
      for (const row of draft) {
        const name = normalizeTagName(row.name);
        if (row.conflict !== name) delete row.conflict;
        if (name && (row.conflict || names.has(name))) duplicates.add(name);
        names.add(name);
      }
      return duplicates;
    }
    function isDirty() {
      return window.AssetTagDraft.changed(draft, originalTags);
    }
    function updateValidity() {
      const dups = dupNameSet();
      listEl.querySelectorAll("[data-tm-rename]").forEach(inp => {
        const name = normalizeTagName(inp.value),
          invalid = !name || dups.has(name);
        inp.classList.toggle("has-err", invalid), inp.setAttribute("aria-invalid", String(invalid)), listEl.querySelector(`[data-tm-required="${inp.dataset.tmRename}"]`).hidden = !!name, listEl.querySelector(`[data-tm-duplicate="${inp.dataset.tmRename}"]`).hidden = !name || !dups.has(name);
      });
      const addDup = !!normalizeTagName(addInput.value) && draft.some(t => normalizeTagName(t.name) === normalizeTagName(addInput.value));
      addInput.setAttribute("aria-invalid", String(addDup && !!normalizeTagName(addInput.value)));
      addInput.classList.toggle("has-err", !!normalizeTagName(addInput.value) && addDup), addErr.hidden = !(normalizeTagName(addInput.value) && addDup), addBtn.disabled = draft.length >= window.ASSET_COMPANY_TAG_MAX_COUNT || !normalizeTagName(addInput.value) || addDup, saveBtn.disabled = draft.length > window.ASSET_COMPANY_TAG_MAX_COUNT || !isDirty() || dups.size > 0 || draft.some(t => !normalizeTagName(t.name));
    }
    function renderList() {
      listEl.innerHTML = draft.length ? draft.map((t, i) => `
        <div class="cat-manage-row">
          <div class="tag-manage-name-field">
            <input type="text" class="cat-manage-name-input" data-tm-rename="${i}" value="${esc(t.name)}" aria-label="태그명 ${i+1}" maxlength="20" aria-describedby="tm-name-required-${i} tm-name-duplicate-${i}">
            <p class="field-err" id="tm-name-required-${i}" data-tm-required="${i}" hidden>명칭은 필수로 입력해야 합니다.</p>
            <p class="field-err" id="tm-name-duplicate-${i}" data-tm-duplicate="${i}" hidden>동일한 명칭이 존재합니다.</p>
          </div>
          <div class="cat-manage-row-acts">
            <button type="button" class="cat-manage-icon" data-tm-del="${i}" aria-label="태그 삭제"
              data-tip="삭제 시 이 태그를 사용 중인 자산에서 모두 삭제됩니다.">
              <svg aria-hidden="true" viewBox="0 0 20 20"><circle fill="currentColor" cx="10" cy="10" r="8"/><path d="M7 7l6 6m0-6l-6 6" stroke="white" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
          </div>
        </div>`).join("") : '<p class="tag-manage-empty">등록된 태그가 없습니다.</p>', listEl.querySelectorAll("[data-tm-rename]").forEach(input => bindTagNameInput(input, () => {
        draft[+input.dataset.tmRename].name = input.value, updateValidity();
      })), updateValidity();
    }

    const tip = document.createElement("span");
    tip.className = "tm-tooltip";
    tip.hidden = true;
    tip.setAttribute("role", "tooltip");
    tip.id = "tm-delete-tip";
    back.appendChild(tip);
    function showDeleteTip(event) {
      const button = event.target.closest("[data-tm-del]");
      if (!button) return;
      tip.textContent = button.dataset.tip;
      tip.hidden = false;
      button.setAttribute("aria-describedby", tip.id);
      const r = button.getBoundingClientRect();
      tip.style.left = Math.max(4, r.right - tip.offsetWidth) + "px";
      tip.style.top = (r.bottom + tip.offsetHeight + 6 < innerHeight ? r.bottom + 6 : r.top - tip.offsetHeight - 6) + "px";
    }
    function hideDeleteTip() {
      if (tip.hidden) return;
      tip.hidden = true;
      listEl.querySelector('[aria-describedby="tm-delete-tip"]')?.removeAttribute("aria-describedby");
    }
    for (const type of ["mouseover", "focusin"]) listEl.addEventListener(type, showDeleteTip);
    for (const type of ["mouseleave", "focusout", "scroll", "click"]) listEl.addEventListener(type, hideDeleteTip);
    listEl.addEventListener("mouseout", event => {
      if (!event.target.closest("[data-tm-del]")?.contains(event.relatedTarget)) hideDeleteTip();
    });
    function setTagCount(count) {
      draft = caseSeedTags.slice(0, count).map(name => ({name, orig: name}));
      let i = 1;
      while (draft.length < count) {
        const name = '디자인 태그 ' + String(i++).padStart(3, '0');
        if (!draft.some(tag => tag.name === name)) draft.push({name, orig: name});
      }
      master = draft.map(tag => tag.name);
      originalTags.splice(0, originalTags.length, ...master);
      addInput.value = freshName();
      renderList();
    }
    function freshName() {
      let nextName = '새 태그', suffix = 1;
      while (draft.some(tag => tag.name === nextName)) nextName = '새 태그 ' + suffix++;
      return nextName;
    }
    function resetCase() {
      saveCase = "";
      master = companyTags;
      originalTags.splice(0, originalTags.length, ...master);
      draft = master.map(name => ({name, orig:name}));
      addInput.value = "";
      listEl.scrollTop = 0;
      hideDeleteTip();
      renderList();
    }
    function prepareSave(scenario) {
      if (draft.length >= window.ASSET_COMPANY_TAG_MAX_COUNT) {
        draft[0].name = freshName();
        renderList();
      } else {
        addInput.value = freshName();
        addRow();
      }
      saveCase = scenario;
    }
    window.DashboardCases?.attach(back, {
      reference:"Web 공통07", reset:resetCase, resetBeforeCase:true,
      cases:[
        ["tag-list-99","99개 · 추가 가능","1번",()=>setTagCount(99)],
        ["tag-list-limit","100개 · 추가 불가","1번",()=>setTagCount(100)],
        ["tag-list-empty","등록된 태그 없음","2-2번",()=>{setTagCount(0);addInput.value="";updateValidity();}],
        ["tag-list-cleared","기존 태그 전체 삭제","2-2번",()=>{draft=[];renderList();}],
        ["tag-list-many","긴 태그 목록","2번",()=>{setTagCount(40);addInput.value="";updateValidity();}],
        ["tag-restore","같은 이름으로 삭제 취소","3-1번",()=>{
          const index = Math.max(0, draft.findIndex(row => row.name === "개발팀"));
          const [row] = draft.splice(index,1);
          if (row) { addInput.value = row.name; addRow(); }
        }],
        ["tag-save-error","일시적 오류 · 다시 저장","4-2번",()=>prepareSave("error")],
        ["tag-permission-lost","저장 시 관리 권한 상실","4-3번",()=>prepareSave("permission")],
        ["tag-server-duplicate","저장 시 태그명 중복","4-4번",()=>prepareSave("duplicate")],
        ["tag-concurrent-limit","동시 추가 · 저장 시 상한 초과","4-5번",()=>{
          setTagCount(99);addRow();master.push("다른 사용자가 추가한 태그");
        }]
      ]
    });
    renderList();
    function addRow() {
      const name = normalizeTagName(addInput.value).slice(0, 20);
      if (draft.length >= window.ASSET_COMPANY_TAG_MAX_COUNT || !name || draft.some(t => normalizeTagName(t.name) === name)) {
        addInput.focus();
        return;
      }
      window.AssetTagDraft.add(draft, originalTags, name);
      addInput.value = "";
      renderList();
      listEl.scrollTop = 0;
    }
    return addBtn.onclick = addRow, bindTagNameInput(addInput, updateValidity), addInput.addEventListener("keydown", e => {
      e.key === "Enter" && e.preventDefault();
    }), listEl.addEventListener("click", e => {
      const d = e.target.closest("[data-tm-del]");
      d && (draft.splice(+d.dataset.tmDel, 1), renderList());
    }), back.querySelector("[data-tm-cancel]").onclick = () => isDirty() ? window.confirmAssetExit("edit", () => back.remove()) : back.remove(), saveBtn.onclick = () => {
      if (draft.length > window.ASSET_COMPANY_TAG_MAX_COUNT || !isDirty() || dupNameSet().size > 0 || draft.some(t => !normalizeTagName(t.name))) return;
      const scenario = saveCase;
      saveCase = "";
      if (scenario === "permission") window.DashboardCases.access("view");
      if (!window.hasPrototypeAssetManagePermission()) {
        back.remove();
        onPermissionLost?.();
        toast("자산 관리 권한이 없습니다.");
        return;
      }
      if (scenario === "error") {
        toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
        return;
      }
      // Check the live master before merging names. A Set merge alone hides a conflict.
      const external = new Set(master.filter(name => !originalTags.includes(name)).map(normalizeTagName));
      if (scenario === "duplicate") {
        const changed = draft.find(row => row.orig !== normalizeTagName(row.name));
        if (changed) external.add(normalizeTagName(changed.name));
      }
      for (const row of draft) {
        const name = normalizeTagName(row.name);
        if (external.has(name)) row.conflict = name;
      }
      if (draft.some(row => row.conflict)) {
        updateValidity();
        listEl.querySelector('[aria-invalid="true"]')?.scrollIntoView({block:"nearest"});
        return;
      }
      const finalNames = window.assetTagSaveNames(draft, originalTags, master),
        remainingOrigs = new Set(draft.filter(t => t.orig).map(t => t.orig)),
        deletedOrigs = originalTags.filter(t => !remainingOrigs.has(t)),
        renamed = draft.filter(t => t.orig && t.orig !== normalizeTagName(t.name)).map(t => ({
          from: t.orig,
          to: normalizeTagName(t.name)
        }));
      if (finalNames.length > window.ASSET_COMPANY_TAG_MAX_COUNT) {
        originalTags.splice(0, originalTags.length, ...master);
        draft = master.map(name => ({name, orig:name}));
        addInput.value = ''; renderList(); listEl.scrollTop = 0;
        toast('저장에 실패했습니다. 다시 시도해 주세요.');
        return;
      }
      [...(window.DATA.assets || []), ...(window.DATA.deletedAssets || [])].forEach(a => {
        !a.labels || !a.labels.length || (a.labels = a.labels.filter(l => !deletedOrigs.includes(l)).map(l => {
          const r = renamed.find(rn => rn.from === l);
          return r ? r.to : l;
        }));
      });
      companyTags.splice(0, companyTags.length, ...finalNames);
      back.remove();
      toast("저장되었습니다.");
      const detail = {renamed, deletedOrigs};
      window.dispatchEvent(new CustomEvent("asset-tags-saved", {detail}));
      onSaved?.(detail);
    }, back;
  }
  window.openAssetTagManageModal = openTagManageModal;
  window.openAssetCategoryPickModal = openCategoryPickModal;
  function openCategoryPickModal(categories, currentValue, onApply) {
    const esc = window.AssetExtra.esc;
    const key = c => `${c.group}|${c.sub}`;
    const options = categories.filter(c => c.group && c.sub && !c.deleted && !c.deleted_at);
    const groups = new Map();
    for (const c of options) {
      if (!groups.has(c.group)) groups.set(c.group, []);
      groups.get(c.group).push(c);
    }
    const initial = options.some(c => key(c) === currentValue) ? currentValue : null;
    let selected = initial;
    const collapsed = new Set();
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = `
      <div class="modal sm category-pick-modal" role="dialog" aria-modal="true" aria-label="분류">
        <h3>분류</h3>
        <div class="body">
          <input type="text" class="picker-search" data-cp-search placeholder="검색" aria-label="분류 검색" autocomplete="off">
          <div class="catpick-list" data-cp-list></div>
        </div>
        <div class="foot">
          <button type="button" class="btn" data-cp-cancel>취소</button>
          <button type="button" class="btn primary" data-cp-apply>적용</button>
        </div>
      </div>`;
    document.body.appendChild(back);
    const list = back.querySelector("[data-cp-list]");
    const search = back.querySelector("[data-cp-search]");
    const apply = back.querySelector("[data-cp-apply]");

    function renderList() {
      const q = search.value.trim().toLowerCase();
      const rows = [];
      for (const [group, subs] of search.hidden ? [] : groups) {
        const matches = group.toLowerCase().includes(q) ? subs : subs.filter(c => c.sub.toLowerCase().includes(q));
        if (!matches.length) continue;
        const closed = !q && collapsed.has(group);
        rows.push(`<div class="catpick-group">
          <button type="button" class="catpick-group-name" data-cp-group="${esc(group)}" aria-expanded="${!closed}">${esc(group)}</button>
          <div${closed ? " hidden" : ""}>${matches.map(c => {
            const active = selected === key(c);
            return `<button type="button" class="catpick-row${active ? " active" : ""}" aria-pressed="${active}" data-v="${esc(key(c))}">${esc(c.sub)}</button>`;
          }).join("")}</div>
        </div>`);
      }
      list.innerHTML = rows.join("") || `<p class="tag-manage-empty" role="status">${search.hidden ? "표시할 목록이 없습니다." : "결과가 없습니다."}</p>`;
      list.scrollTop = 0;
      apply.disabled = !selected;
    }
    list.onclick = event => {
      const toggle = event.target.closest("[data-cp-group]");
      if (toggle) {
        const closed = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!closed));
        toggle.nextElementSibling.hidden = closed;
        // 검색 결과에서 접은 상태는 검색 이전 목록에 반영하지 않는다.
        if (!search.value.trim()) {
          if (closed) collapsed.add(toggle.dataset.cpGroup);
          else collapsed.delete(toggle.dataset.cpGroup);
        }
        return;
      }
      const item = event.target.closest("[data-v]");
      if (!item) return;
      const previous = list.querySelector(".active");
      previous?.classList.remove("active");
      previous?.setAttribute("aria-pressed", "false");
      selected = item.dataset.v;
      item.classList.add("active");
      item.setAttribute("aria-pressed", "true");
      apply.disabled = false;
    };
    search.oninput = renderList;
    back.querySelector("[data-cp-cancel]").onclick = () => back.remove();
    apply.onclick = () => {
      if (apply.disabled || !selected) return;
      back.remove();
      onApply(selected);
    };
    function reset(value = initial, empty = false) {
      collapsed.clear();
      search.hidden = empty || !options.length;
      search.value = "";
      selected = search.hidden ? null : value;
      renderList();
      list.querySelector(".active")?.scrollIntoView({block: "nearest"});
    }
    reset();
    if (window.DashboardCases) {
      const first = options.length ? key(options[0]) : null;
      const find = value => window.DashboardCases.input(back, "[data-cp-search]", value);
      const miss = "일치하는 결과 없음 999";
      window.DashboardCases.attach(back, {
        title: "분류 선택(단일)", reference: "Web 공통06", reset: () => reset(),
        cases: [
          ...(first ? [
            ["category-none", "기본 펼침 · 미선택", "2·4번", () => reset(null)],
            ["category-one", "소분류 한 개 선택", "2·4번", () => reset(first)],
            ["category-collapsed", "대분류 모두 접힘", "2번", () => {
              reset(null);
              list.querySelectorAll("[data-cp-group]").forEach(button => button.click());
            }],
            ["search-hit", "일부 검색 결과", "1번", () => { reset(selected); find(options[0].sub); }],
            ["search-empty", "검색 결과 없음 · 미선택", "Case 2-3", () => { reset(null); find(miss); }],
            ["category-hidden", "검색 결과 밖의 선택 유지", "1·2·4번", () => { reset(selected || first); find(miss); }],
            ["search-clear", "검색어 지우기", "1번", () => { if (search.hidden) reset(); else find(""); }]
          ] : []),
          ["category-empty", "선택 가능한 소분류 없음", "Case 2-2", () => reset(null, true)]
        ]
      });
    }
    return back;
  }
  function todayStr() {
    return new Intl.DateTimeFormat("en-CA", {
      year: "numeric", month: "2-digit", day: "2-digit", timeZone: window.AssetPrototypeActor.timeZone
    }).format(new Date());
  }
  window.openAssetAddModal = function (opts) {
    opts = opts || {};
    const hasAssetManagePermission = () => window.hasPrototypeAssetManagePermission();
    if (opts.asset ? !window.AssetAccess.canInfo(opts.asset) : !hasAssetManagePermission()) return null;
    const categories = (window.DATA && window.DATA.categories || []).filter(c => hasAssetManagePermission() || opts.asset && c.group===opts.asset.group && c.sub===opts.asset.sub),
      preselectValue = opts.group && opts.sub ? `${opts.group}|${opts.sub}` : null,
      findCat = v => {
        const [g, s] = (v || "").split("|");
        return categories.find(c => c.group === g && c.sub === s);
      };
    let type = (findCat(preselectValue) || {}).type || "individual";
    const IC_CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
    function dateFieldHtml() {
      return `
        <div class="dfield">
          <input type="text" inputmode="numeric" data-dtext placeholder="YYYY.MM.DD" maxlength="10">
          <span class="dfield-pick">${IC_CAL}<input type="date" data-dnative tabindex="-1"></span>
        </div>`;
    }
    const isRealDate = (y, m, dd) => {
      const dt = new Date(y, m - 1, dd);
      return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === dd;
    };
    function wireDateField(scope, maxIso) {
      const text = scope.querySelector("[data-dtext]"),
        native = scope.querySelector("[data-dnative]");
      maxIso && (native.max = maxIso);
      const digitsOf = v => v.replace(/\D/g, "").slice(0, 8),
        format = d => d.length > 6 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}.${d.slice(4)}` : d,
        getValue = () => {
          const d = digitsOf(text.value);
          if (!d.length) return "";
          if (d.length !== 8) return null;
          const y = +d.slice(0, 4),
            m = +d.slice(4, 6),
            dd = +d.slice(6, 8);
          if (!isRealDate(y, m, dd)) return null;
          const iso = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
          return maxIso && iso > maxIso ? null : iso;
        };
      return getValue.touched = !1, text.addEventListener("input", () => {
        text.value = format(digitsOf(text.value)), getValue.touched = !1, checkValid();
      }), text.addEventListener("blur", () => {
        getValue.touched = !0, checkValid();
      }), native.addEventListener("change", () => {
        native.value && (text.value = native.value.replace(/-/g, ".")), getValue.touched = !0, checkValid();
      }), getValue;
    }
    function monthFieldHtml() {
      return `
        <div class="dfield">
          <input type="text" inputmode="numeric" data-dtext placeholder="YYYY.MM" maxlength="7">
          <span class="dfield-pick">${IC_CAL}<input type="month" data-dnative tabindex="-1"></span>
        </div>`;
    }
    function wireMonthField(scope, maxIso) {
      const text = scope.querySelector("[data-dtext]"),
        native = scope.querySelector("[data-dnative]"),
        maxMonth = maxIso ? maxIso.slice(0, 7) : null;
      maxMonth && (native.max = maxMonth);
      const digitsOf = v => v.replace(/\D/g, "").slice(0, 6),
        format = d => d.length > 4 ? `${d.slice(0, 4)}.${d.slice(4)}` : d,
        getValue = () => {
          const d = digitsOf(text.value);
          if (!d.length) return "";
          if (d.length !== 6) return null;
          const y = d.slice(0, 4),
            m = d.slice(4, 6);
          if (+m < 1 || +m > 12) return null;
          const ym = `${y}-${m}`;
          return maxMonth && ym > maxMonth ? null : `${ym}-01`;
        };
      return getValue.touched = !1, text.addEventListener("input", () => {
        text.value = format(digitsOf(text.value)), getValue.touched = !1, checkValid();
      }), text.addEventListener("blur", () => {
        getValue.touched = !0, checkValid();
      }), native.addEventListener("change", () => {
        native.value && (text.value = native.value.replace("-", ".")), getValue.touched = !0, checkValid();
      }), getValue;
    }
    const tags = [],
      PHOTO_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7", "#c2554e", "#3f9ba0", "#9a6bd6", "#5aa06a"];
    let photos = [],
      primaryIdx = 0;
    const back = document.createElement("div");
    back.className = "modal-back" + (/app\.html$/.test(location.pathname) ? " mapp-register-edit" : ""), back.innerHTML = `
      <div class="modal scroll-body areg">
        <div class="areg-head">
          <h3>${opts.asset ? "자산 수정" : "자산 추가"}</h3>
          ${!window.ASSET_PHOTO_AI_ENABLED || opts.asset ? "" : '<button type="button" class="areg-ai-trigger" data-ai-input>AI로 입력</button>'}
        </div>
        <div class="body">
          <div class="areg-col-left">
            <div class="field"><label>분류 <span class="req">*</span></label>
              <div class="tag-input-wrap" id="areg-catwrap" style="cursor:pointer">
                <span id="areg-cat-display" style="flex:1;font-size:12.5px">선택</span>
              </div>
            </div>
            <div class="field" id="areg-name-field">
              <div class="field-label-row"><label for="areg-name">품목명 <span class="req">*</span></label>${hasAssetManagePermission() ? '<button type="button" class="btn sm" data-manage-products>품목 관리</button>' : ''}</div>
              <input type="text" id="areg-name" placeholder="검색" maxlength="50" autocomplete="off" aria-describedby="areg-name-error">
              <p class="field-err" id="areg-name-error" data-name-err hidden>동일한 명칭이 이미 등록되어 있습니다.</p></div>
          </div>
          <div class="areg-col-right" id="areg-col-right">
            <div class="field" id="areg-photo-field">
              <label>사진</label>
              <div class="areg-photo-row" id="areg-photo-row"></div>
              <input type="file" data-photo-files hidden multiple accept=".jpg,.jpeg,.png,image/jpeg,image/png">
            </div>
            <div class="field" id="areg-assetno"><label>고유관리번호${opts.asset ? ' <span class="req">*</span>' : ""}</label><input type="text" id="areg-assetno-input" placeholder="입력" maxlength="30">
              ${opts.asset ? "" : `<p class="hint">${window.ASSET_NUMBER_GUIDE}</p>`}
              <p class="field-err" data-assetno-err hidden>이미 등록된 번호입니다.</p>
            </div>
            <div class="field" id="areg-expiry-field"><label>유효기한</label>${dateFieldHtml()}
              <p class="field-err" data-date-err hidden>유효한 날짜가 아닙니다.</p>
            </div>
            <div class="field" id="areg-tag-field">
              <div class="field-label-row">
                <label>태그</label>
                <button type="button" class="btn sm" id="areg-tag-manage">태그 관리</button>
              </div>
              <p class="hint areg-tag-hint">최대 10개까지 선택할 수 있습니다.</p>
              <div class="tag-input-wrap" id="areg-tagwrap">
                <div class="tag-chips" data-chips></div>
                <input type="text" data-taginput placeholder="검색" autocomplete="off">
              </div>
            </div>
            <div class="field" id="areg-serial-field"><label>S/N</label><input type="text" id="areg-serial-input" placeholder="입력" maxlength="40"></div>
            <div class="field" id="areg-imei-field"><label>IMEI</label><input type="text" id="areg-imei-input" placeholder="입력" maxlength="40"></div>
            <div class="field" id="areg-manufactured-field"><label>제조연월</label>${monthFieldHtml()}
              <p class="field-err" data-date-err hidden>유효한 연월이 아닙니다.</p>
            </div>
            <div class="field" id="areg-purchasedate-field"><label>구매연월</label>${monthFieldHtml()}
              <p class="field-err" data-date-err hidden>유효한 연월이 아닙니다.</p>
            </div>
            <div class="field" id="areg-purchaseprice-field"><label>구매가격</label><input type="text" inputmode="decimal" id="areg-purchaseprice-input" placeholder="입력" maxlength="21"></div>
            <div class="field" id="areg-note-field"><label>메모</label><textarea id="areg-note-input" placeholder="입력" maxlength="500"></textarea></div>
          </div>
        </div>
        <div class="foot">
          <button type="button" class="btn" data-close>취소</button>
          <button type="button" class="btn primary" id="areg-save" disabled>저장</button>
        </div>
      </div>`, back.querySelectorAll("[data-close]").forEach(b => b.onclick = () => {
      b.disabled || requestClose();
    }), document.body.appendChild(back);
    const modalEl = back.querySelector(".modal"),
      rightCol = back.querySelector("#areg-col-right"),
      nameField = back.querySelector("#areg-name-field"),
      nameInput = back.querySelector("#areg-name"),
      nameErr = back.querySelector("[data-name-err]"),
      photoRow = back.querySelector("#areg-photo-row"),
      assetNoField = back.querySelector("#areg-assetno"),
      assetNoInput = back.querySelector("#areg-assetno-input"),
      assetNoErr = back.querySelector("[data-assetno-err]"),
      tagFieldEl = back.querySelector("#areg-tag-field"),
      expiryField = back.querySelector("#areg-expiry-field"),
      serialField = back.querySelector("#areg-serial-field"),
      serialInput = back.querySelector("#areg-serial-input"),
      imeiField = back.querySelector("#areg-imei-field"),
      imeiInput = back.querySelector("#areg-imei-input"),
      manufacturedField = back.querySelector("#areg-manufactured-field"),
      purchaseDateField = back.querySelector("#areg-purchasedate-field"),
      purchasePriceField = back.querySelector("#areg-purchaseprice-field"),
      purchasePriceInput = back.querySelector("#areg-purchaseprice-input"),
      noteField = back.querySelector("#areg-note-field"),
      noteInput = back.querySelector("#areg-note-input");
    window.AssetMemo.mountTextarea(noteInput);
    const saveBtn = back.querySelector("#areg-save");
    let selectedProductId = opts.asset?.productId || null;
    // 모의 응답에서 거절된 품목은 이 등록 초안의 검색 결과에서만 제외한다.
    let rejectedProductId = null;
    let initialEditValues = null,
      savedNumberError = null,
      savedNameError = null;
    const getExpiry = wireDateField(expiryField),
      getManufactured = wireMonthField(manufacturedField, todayStr()),
      getPurchaseDate = wireMonthField(purchaseDateField, todayStr());
    function assetNoDup(v) {
      return v ? (window.DATA.assets || []).some(a => a.id !== opts.asset?.id && !a.deleted_at && a.assetNo && a.assetNo === v) : !1;
    }
    function dateFieldValid(fieldEl, getValue) {
      if (fieldEl.style.display === "none") return !0;
      const invalid = getValue() === null,
        errEl = fieldEl.querySelector("[data-date-err]"),
        showErr = invalid && getValue.touched;
      return errEl && (errEl.hidden = !showErr), fieldEl.querySelector("[data-dtext]").classList.toggle("has-err", showErr), !invalid;
    }
    // A newly enabled field stays out of the edit until the user actually changes it.
    const untouchedFields = new Set();
    const fixedEditRows = {expiry:expiryField, manufactured:manufacturedField, purchaseDate:purchaseDateField, purchasePrice:purchasePriceField};
    for (const [id, row] of Object.entries(fixedEditRows)) row.dataset.editField = id;
    function markEdited(event) {
      const id = event.target.dataset.extraInput || event.target.closest('[data-edit-field]')?.dataset.editField;
      if (id) untouchedFields.delete(id);
    }
    back.addEventListener('input', markEdited, true);
    back.addEventListener('change', markEdited, true);
    function editValues() {
      const dateValue = (field, getValue) => getValue() === null ? field.querySelector("[data-dtext]").value : getValue(),
        price = window.normalizePurchasePrice(purchasePriceInput.value);
      return {
        category: catValue,
        extraValues:window.AssetExtra.readInputs(back),
        productId: selectedProductId,
        search: selectedProductId ? "" : nameInput.value.trim(),
        assetNo: assetNoInput.value.trim(),
        expiry: dateValue(expiryField, getExpiry),
        manufactured: dateValue(manufacturedField, getManufactured),
        purchaseDate: dateValue(purchaseDateField, getPurchaseDate),
        price,
        serial: serialInput.value.trim(),
        imei: imeiInput.value.trim(),
        note: noteInput.value.trim(),
        tags: [...tags].sort(),
        photos: photos.map(photo => ({
          ...photo
        })),
        primary: primaryIdx
      };
    }
    function editDirty() {
      if (!initialEditValues) return false;
      const current = editValues();
      for (const [id, row] of Object.entries(fixedEditRows)) {
        const key = id === 'purchasePrice' ? 'price' : id;
        if (untouchedFields.has(id) || !fieldIsShown(row)) current[key] = initialEditValues[key];
      }
      for (const id of untouchedFields) {
        if (id in current.extraValues) {
          if (id in initialEditValues.extraValues) current.extraValues[id] = initialEditValues.extraValues[id];
          else delete current.extraValues[id];
        }
      }
      return JSON.stringify(current) !== JSON.stringify(initialEditValues);
    }
    function hasAddInput() {
      const inputs = [nameInput, assetNoInput, serialInput, imeiInput, purchasePriceInput, noteInput, ...[expiryField, manufacturedField, purchaseDateField].map(field => field.querySelector("[data-dtext]"))];
      // 진입 시 사전 선택된 소분류를 그대로 둔 상태는 작성 내용으로 보지 않는다(새06 Case 13-1-1).
      const categoryTouched = !!catValue && catValue !== preselectValue || categoryDrafts.size > 0;
      return categoryTouched || inputs.some(input => input.value.trim()) || tags.length > 0 || photos.length > 0 || !!window.AssetMemo?.has?.(noteInput.value) || Object.values(window.AssetExtra.readInputs(back.querySelector('[data-custom-inputs]') || back)).some(v => String(v || "").trim());
    }
    function requestClose() {
      if (closeMenu(), closeProdMenu(), opts.asset ? !editDirty() : !hasAddInput()) {
        back.remove();
        return;
      }
      window.confirmAssetExit(opts.asset ? "edit" : "create", () => back.remove());
    }
    function checkValid() {
      const name = nameInput.value.trim(),
        nameKey = `${catValue}|${name}`;
      savedNameError !== nameKey && (savedNameError = null);
      const nameDup = opts.asset ? !1 : savedNameError === nameKey;
      nameErr.hidden = !nameDup, nameInput.classList.toggle("has-err", nameDup), nameInput.setAttribute("aria-invalid", String(nameDup));
      const nameOk = window.AssetProducts.matches(selectedProductId, name, findCat(catValue)) && !nameDup,
        noVal = assetNoInput.value.trim();
      savedNumberError !== noVal && (savedNumberError = null);
      // Existing-asset duplicates are checked only when saving, including edit mode.
      const dup = !!noVal && savedNumberError === noVal;
      assetNoErr.hidden = !dup, assetNoInput.classList.toggle("has-err", dup);
      const noOk = (!opts.asset || noVal.length > 0) && !dup,
        expiryOk = dateFieldValid(expiryField, getExpiry),
        manufacturedOk = dateFieldValid(manufacturedField, getManufactured),
        purchaseDateOk = dateFieldValid(purchaseDateField, getPurchaseDate);
      saveBtn.disabled = photos.some(photo=>photo.upload) || !(catValue && nameOk && noOk && expiryOk && manufacturedOk && purchaseDateOk && (!opts.asset || editDirty()));
    }
    let prodMenu = null,
      prodHi = -1;
    function closeProdMenu() {
      prodMenu && (prodMenu.remove(), prodMenu = null), prodHi = -1;
    }
    function pickProduct(product) {
      const next = `${product.group}|${product.sub}`;
      if (next !== catValue) selectCat(next);
      selectedProductId = product.id;
      nameInput.value = product.name;
      closeProdMenu();
      checkValid();
    }
    function openProdMenu() {
      if (nameInput.readOnly) return;
      closeProdMenu();
      const options = window.AssetProducts.search(nameInput.value, findCat(catValue))
        .filter(p => p.id !== rejectedProductId);
      prodMenu = document.createElement("div");
      prodMenu.className = "dropdown-menu";
      prodHi = 0;
      prodMenu.innerHTML = options.map((p,i) => `<button type="button" data-product-id="${window.AssetExtra.esc(p.id)}" class="${i ? '' : 'active'}">${window.AssetExtra.esc(p.name)}</button>`).join('') || '<span>검색 결과가 없습니다.</span>';
      const r = nameInput.getBoundingClientRect();
      prodMenu.style.cssText = `position:fixed;top:${r.bottom+4}px;left:${r.left}px;min-width:${r.width}px;max-height:240px;overflow:auto`;
      document.body.appendChild(prodMenu);
      prodMenu.querySelectorAll('button').forEach((button,i) => button.onclick = () => pickProduct(options[i]));
    }
    function closeAfterManageLoss() {
      closeMenu();
      closeProdMenu();
      back.remove();
      opts.onRefresh?.();
    }
    const manageProducts = back.querySelector('[data-manage-products]');
    if (manageProducts) manageProducts.onclick = () => {
      closeProdMenu();
      window.openAssetProductManageModal(() => {
        if (selectedProductId) {
          const p = window.AssetProducts.byId(selectedProductId);
          nameInput.value = p && !p.deleted ? p.name : '';
          if (!nameInput.value) selectedProductId = null;
        }
        // A saved rename belongs to the catalog. The same product ID is still selected.
        if (opts.asset) opts.onRefresh?.();
        checkValid();
        nameInput.focus();
      }, findCat(catValue), closeAfterManageLoss);
    };
    function moveProdHi(delta) {
      if (!prodMenu) return;
      const btns = [...prodMenu.querySelectorAll("button")];
      btns.length && (btns[prodHi] && btns[prodHi].classList.remove("active"), prodHi = Math.max(0, Math.min(btns.length - 1, prodHi + delta)), btns[prodHi].classList.add("active"), btns[prodHi].scrollIntoView({
        block: "nearest"
      }));
    }
    nameInput.addEventListener("input", () => {
      selectedProductId = null;
      if (activeAiDraft) activeAiDraft.name = null;
      checkValid(), openProdMenu();
    }), nameInput.addEventListener("focus", () => {
      nameInput.disabled || openProdMenu();
    }), nameInput.addEventListener("keydown", e => {
      if (prodMenu) if (e.key === "ArrowDown") e.preventDefault(), moveProdHi(1);else if (e.key === "ArrowUp") e.preventDefault(), moveProdHi(-1);else if (e.key === "Enter") {
        e.preventDefault();
        const b = [...prodMenu.querySelectorAll("button")][prodHi];
        b?.click();
      } else e.key === "Escape" && closeProdMenu();
    }), document.addEventListener("click", e => {
      prodMenu && !e.composedPath().includes(document.getElementById("case-scenarios")) && !prodMenu.contains(e.target) && e.target !== nameInput && closeProdMenu();
    }), assetNoInput.addEventListener("input", () => {
      const before = assetNoInput.value,
        pos = assetNoInput.selectionStart,
        filtered = before.replace(/[^A-Za-z0-9\-_]/g, "");
      if (filtered !== before) {
        const removedBefore = before.slice(0, pos).length - before.slice(0, pos).replace(/[^A-Za-z0-9\-_]/g, "").length;
        assetNoInput.value = filtered;
        const newPos = Math.max(0, pos - removedBefore);
        assetNoInput.setSelectionRange(newPos, newPos);
      }
      checkValid();
    }), window.bindPurchasePriceInput(purchasePriceInput);
    const catWrap = back.querySelector("#areg-catwrap"),
      catDisplay = back.querySelector("#areg-cat-display");
    let catValue = null,
      activeAiDraft = null;
    const categoryDrafts = /* @__PURE__ */new Map();
    function catLabel(v) {
      const c = findCat(v);
      return c ? `${c.group} › ${c.sub}` : "";
    }
    function applyFieldVisibility(newFields = []) {
 const cat=findCat(catValue), manage=window.hasPrototypeAssetManagePermission();
 rightCol.style.display='flex';modalEl.classList.remove('wide');assetNoField.style.display='';
 serialField.style.display='none';imeiField.style.display='none';
 const rows=[['expiry',expiryField],['manufactured',manufacturedField],['purchaseDate',purchaseDateField],['purchasePrice',purchasePriceField]];
 let section=back.querySelector('[data-extra-section]');
 if(!section){section=document.createElement('section');section.className='extra-info-section';section.dataset.extraSection='';section.innerHTML='<div data-custom-inputs></div>';rightCol.appendChild(section);}
 // 기본 정보의 마지막은 메모. 날짜·가격은 기본 정보로 유지한다.
 for(const [id,field] of rows){field.style.display=!cat||window.AssetExtra.visible(cat,id,manage)?'':'none';field.querySelectorAll('input,button').forEach(el=>el.disabled=false);rightCol.insertBefore(field,noteField);}
 rightCol.insertBefore(tagFieldEl,expiryField);
 const custom=section.querySelector('[data-custom-inputs]'), current=window.AssetExtra.readInputs(custom);
 const customValues = {...(opts.asset?.extraValues || {}), ...current};
 for (const {id} of newFields) {
   untouchedFields.add(id);
   if (id === 'purchasePrice') purchasePriceInput.value = '';
   else if (fixedEditRows[id]) setDateInputs(fixedEditRows[id], '');
   else customValues[id] = '';
 }
 custom.innerHTML=window.AssetExtra.customInputs(cat,customValues,'data-extra-input',manage);
 tagFieldEl.hidden=false;noteField.hidden=false;
 section.hidden=!custom.children.length;
}
    function renderCatDisplay() {
      catValue ? (catDisplay.textContent = catLabel(catValue), catDisplay.style.color = "var(--text)") : (catDisplay.textContent = "선택", catDisplay.style.color = "var(--text-mut)");
    }
    function resetOtherFields() {
      back.querySelectorAll("[data-extra-input]").forEach(el=>el.value="");
      assetNoInput.value = "", assetNoErr.hidden = !0, assetNoInput.classList.remove("has-err"), tags.length = 0, renderChips(), photos.length = 0, primaryIdx = 0, renderPhotos(), [expiryField, manufacturedField, purchaseDateField].forEach(f => {
        f.querySelector("[data-dtext]").value = "", f.querySelector("[data-dnative]").value = "";
      }), serialInput.value = "", imeiInput.value = "", purchasePriceInput.value = "", noteInput.value = "", window.AssetMemo.syncTextarea(noteInput);
    }
    function captureCategoryDraft() {
      return {
        extraValues:window.AssetExtra.readInputs(back),
        fields: [assetNoInput, serialInput, imeiInput, purchasePriceInput, noteInput].map(el => el.value),
        dates: [expiryField, manufacturedField, purchaseDateField].map(el => el.querySelector("[data-dtext]").value),
        tags: tags.slice(),
        photos: photos.map(p => ({
          ...p
        })),
        primaryIdx
      };
    }
    function restoreCategoryDraft(saved) {
      back.querySelectorAll("[data-extra-input]").forEach(el=>el.value=(saved.extraValues||{})[el.dataset.extraInput]||"");
      [assetNoInput, serialInput, imeiInput, purchasePriceInput, noteInput].forEach((el, i) => el.value = saved.fields[i]), [expiryField, manufacturedField, purchaseDateField].forEach((el, i) => {
        el.querySelector("[data-dtext]").value = saved.dates[i], el.querySelector("[data-dnative]").value = saved.dates[i].replaceAll(".", "-");
      }), tags.splice(0, tags.length, ...saved.tags), photos = saved.photos.map(p => ({
        ...p
      })), primaryIdx = saved.primaryIdx, window.AssetMemo.syncTextarea(noteInput), renderChips(), renderPhotos();
    }
    function selectCat(v) {
      const previousValue = catValue,
        changed = v !== previousValue;
      if (changed && !opts.asset && previousValue) {
        categoryDrafts.set(previousValue, captureCategoryDraft());
      }
      if (changed) {
        selectedProductId = null;
        if (previousValue) nameInput.value = "";
      }
      catValue = v;
      const cat = findCat(v);
      type = cat && cat.type || "individual";
      renderCatDisplay();
      applyFieldVisibility(opts.asset ? window.AssetExtra.newlyEnabledFields(findCat(previousValue), cat) : []);
      if (changed && !opts.asset) {
        // The first category attaches the existing uncategorized draft as-is.
        // Only a change from an already chosen category resets/restores its draft.
        if (previousValue) {
          resetOtherFields();
          if (categoryDrafts.has(v)) restoreCategoryDraft(categoryDrafts.get(v));
        }
        if (activeAiDraft) {
          const pending = activeAiDraft;
          activeAiDraft = null;
          if (pending.name && pending.name === nameInput.value) selectRecognizedProduct(pending.name);
          applyAiExtra(pending.extraValues, true);
        }
      }
      checkValid();
    }
    function setDateInputs(fieldEl, iso) {
      const native = fieldEl.querySelector("[data-dnative]"),
        isMonth = native.type === "month",
        shown = iso && isMonth ? iso.slice(0, 7) : iso;
      fieldEl.querySelector("[data-dtext]").value = shown ? shown.replace(/-/g, ".") : "", native.value = shown || "";
    }
    function prefillFromAsset(asset) {
      catValue = `${asset.group}|${asset.sub}`, type = asset.type, renderCatDisplay(), applyFieldVisibility(), nameInput.value = asset.product || "", assetNoInput.value = asset.assetNo || "", tags.length = 0, (asset.labels || []).forEach(l => tags.push(l)), renderChips(), photos.length = 0, window.assetPhotos(asset).forEach(p => photos.push({
        ...p
      })), primaryIdx = asset._primary || 0, renderPhotos(), setDateInputs(expiryField, asset.expiry), serialInput.value = asset.serial || "", imeiInput.value = asset.imei || "", setDateInputs(manufacturedField, asset.manufactured), setDateInputs(purchaseDateField, asset.purchaseDate), purchasePriceInput.value = window.formatPurchasePriceInput(asset.price), noteInput.value = asset.note || "", window.AssetMemo.syncTextarea(noteInput), checkValid();
    }
    catWrap.addEventListener("click", () => {
      if(opts.asset&&!hasAssetManagePermission())return;
      openCategoryPickModal(categories, catValue, selectCat);
    }), renderCatDisplay(), applyFieldVisibility();
    const tagWrap = back.querySelector("#areg-tagwrap"),
      tagInput = tagWrap.querySelector("[data-taginput]"),
      chipsEl = tagWrap.querySelector("[data-chips]");
    let menu = null,
      hiIndex = -1;
    function closeMenu() {
      menu && (menu.remove(), menu = null), hiIndex = -1;
    }
    function renderChips() {
      chipsEl.innerHTML = tags.map(t => {
        const c = tagColor(t);
        return `<span class="tag-chip" style="background:${c.bg};border-color:${c.fg};color:${c.fg}">${window.AssetExtra.esc(t)}<button type="button" data-untag="${window.AssetExtra.esc(t)}" aria-label="태그 제거" style="color:${c.fg}">${CLOSE_ICON_SM}</button></span>`;
      }).join(""), chipsEl.querySelectorAll("[data-untag]").forEach(b => b.onclick = () => {
        tags.splice(tags.indexOf(b.dataset.untag), 1), renderChips();
      }), tagInput.placeholder = tags.length ? "" : "검색", checkValid();
    }
    function addTag(v) {
      !v || tags.includes(v) || tags.length >= window.ASSET_TAG_MAX_COUNT || (tags.push(v), tagInput.value = "", renderChips(), closeMenu());
    }
    function tagOptions() {
      const q = tagInput.value.trim().toLowerCase();
      return (window.DATA && window.DATA.tags || []).filter(l => l.toLowerCase().includes(q) && !tags.includes(l));
    }
    function openMenu() {
      if (tags.length >= window.ASSET_TAG_MAX_COUNT) return;
      const opts2 = tagOptions();
      closeMenu(), menu = document.createElement("div"), menu.className = "dropdown-menu", hiIndex = opts2.length ? 0 : -1, menu.innerHTML = opts2.length ? opts2.map((l, i) => `<button type="button" data-pick="${window.AssetExtra.esc(l)}" class="${i === 0 ? "active" : ""}">${window.AssetExtra.esc(l)}</button>`).join("") : '<div class="dropdown-empty">결과가 없습니다.</div>';
      const r = tagWrap.getBoundingClientRect();
      menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${r.left}px;min-width:${r.width}px`, document.body.appendChild(menu), menu.querySelectorAll("[data-pick]").forEach(b => b.onclick = () => addTag(b.dataset.pick));
    }
    function moveHi(delta) {
      if (!menu) return;
      const btns = [...menu.querySelectorAll("button")];
      btns.length && (btns[hiIndex] && btns[hiIndex].classList.remove("active"), hiIndex = Math.max(0, Math.min(btns.length - 1, hiIndex + delta)), btns[hiIndex].classList.add("active"), btns[hiIndex].scrollIntoView({
        block: "nearest"
      }));
    }
    tagInput.addEventListener("input", openMenu), tagInput.addEventListener("focus", openMenu), tagInput.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") e.preventDefault(), moveHi(1);else if (e.key === "ArrowUp") e.preventDefault(), moveHi(-1);else if (e.key === "Enter") {
        if (e.preventDefault(), menu) {
          const b = [...menu.querySelectorAll("button")][hiIndex];
          b && addTag(b.dataset.pick);
        }
      } else e.key === "Escape" && closeMenu();
    }), document.addEventListener("click", e => {
      menu && !menu.contains(e.target) && e.target !== tagInput && closeMenu();
    });
    const photoInput = back.querySelector("[data-photo-files]");
    function previewImage(photo) {
      return photo.src ? '<img class="areg-photo-preview" src="' + window.AssetExtra.esc(photo.src) + '" alt="">' : "";
    }
    async function readPhoto(file) {
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      const jpeg = signature[0] === 255 && signature[1] === 216 && signature[2] === 255;
      const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => signature[i] === byte);
      if (!jpeg && !png) throw new Error("Unsupported image");
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([file], {type: jpeg ? "image/jpeg" : "image/png"}));
      });
      const image = new Image();
      image.src = src;
      await image.decode();
      const time = new Date().toLocaleTimeString("en-GB", {
        timeZone: window.AssetPrototypeActor.timeZone, hour: "2-digit", minute: "2-digit"
      });
      return {id: window.assetPhotoId(), src, color: PHOTO_COLORS[0], at: todayStr() + " " + time, by: "dana"};
    }
    async function readPhotoBatch(files, remaining) {
      const accepted = [];
      const selected = files.slice(0, remaining);
      const withinSize = selected.filter(file => file.size <= 20 * 1024 * 1024);
      let error = files.length > remaining ? "파일은 최대 10개까지 첨부할 수 있습니다." :
        withinSize.length < selected.length ? "20MB 이하의 jpg, jpeg, png 파일만 업로드할 수 있습니다." : "";
      for (const file of withinSize) {
        try {
          accepted.push(await readPhoto(file));
        } catch {
          error ||= "지원되지 않는 파일 형식이거나 파일이 손상되어 불러올 수 없습니다.";
        }
      }
      return {accepted, error};
    }
    // The prototype stores decoded files in the form draft. A failed transfer
    // keeps its original slot, so a retry never changes order or the cover.
    const uploadError = "파일 업로드에 실패하였습니다.";
    const coverMark = '<span class="areg-cover-check" role="img" aria-label="대표 사진">✓</span>';
    const retryMark = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M20 10a8 8 0 1 0-1.35 7M20 5v5h-5"/></svg>';
    const coverIcon = '<svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.4" fill="none" aria-hidden="true"><rect x="2" y="3" width="16" height="14" rx="3"/><circle cx="7" cy="8" r="1.5"/><path d="m2 15 4-4 3 3 5-6 4 5"/></svg>';
    const deleteIcon = '<svg width="16" height="16" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.4" fill="none" aria-hidden="true"><path d="M2 5h16M7 5V2h6v3m-9 0 1 12h10l1-12M8 8v6m4-6v6"/></svg>';
    async function uploadBatch(dialog, list, files, room, fail, redraw, retryPhoto) {
      if (dialog.inert || (!retryPhoto && !files.length)) return;
      dialog.inert = true;
      dialog.setAttribute("aria-busy","true");
      try {
        const {accepted, error} = retryPhoto ? {accepted:[retryPhoto]} : await readPhotoBatch(files,room);
        if (!dialog.isConnected) return;
        if (!retryPhoto) list.push(...accepted);
        if (accepted.length) {
          for (const photo of accepted) photo.upload="pending";
          redraw();
          await new Promise(resolve=>setTimeout(resolve,750));
          if (!dialog.isConnected) return;
          for (const photo of accepted) delete photo.upload;
          if (fail) accepted[0].upload="failed";
          redraw();
        }
        if (error) toast(error);
        if (fail && accepted.length) toast(uploadError);
      } finally {
        dialog.inert = false;
        dialog.removeAttribute("aria-busy");
        window.PrototypeCases?.refresh();
      }
    }
    function uploadTile(photo, i, scope) {
      const remove = scope==="form" ? 'data-photo-del="'+i+'"' : scope==="new" ? 'data-ai-photo-del="'+i+'"' : "";
      const content = photo.upload==="pending"
        ? previewImage(photo)+'<span class="areg-uploading" role="status" aria-label="사진 업로드 중"><span class="areg-ai-spinner"></span></span>'
        : `<button type="button" data-photo-retry="${scope}" data-index="${i}" aria-label="사진 ${i+1} 업로드 재시도">${retryMark}</button>
           ${remove ? `<button type="button" class="areg-ai-photo-del" ${remove} aria-label="실패한 사진 삭제">${CLOSE_ICON_SM}</button>` : ""}`;
      return `<div class="areg-file ${photo.upload}" style="background:${photo.upload==="pending"?photo.color:"white"}">${content}</div>`;
    }
    photoInput.onchange = () => {
      const files = Array.from(photoInput.files);
      photoInput.value = "";
      const fail = registrationReview?.active === "photo-upload-failed";
      if (fail) registrationReview.active = "";
      return uploadBatch(modalEl,photos,files,window.ASSET_PHOTO_MAX_COUNT-photos.length,fail,renderPhotos);
    };
    function closePhotoMenu() {
      const opened=photoRow.querySelector('[data-photo-more][aria-expanded="true"]');
      if (opened) {
        opened.setAttribute("aria-expanded","false");
        opened.nextElementSibling.hidden=true;
      }
    }
    back.addEventListener("pointerdown",e=>{
      if (!e.target.closest("[data-photo-more],.areg-photo-actions")) closePhotoMenu();
    },true);
    photoRow.addEventListener("keydown",e=>{
      const open=photoRow.querySelector('[data-photo-more][aria-expanded="true"]');
      if (e.key==="Escape" && open) {
        e.stopPropagation();
        closePhotoMenu();
        open.focus();
      }
    });
    photoRow.addEventListener("focusout",e=>{
      if (e.relatedTarget && !photoRow.contains(e.relatedTarget)) closePhotoMenu();
    });
    function renderPhotos() {
      const tiles = photos.map((p, i) => {
        if (p.upload) return uploadTile(p,i,"form");
        const primary=i===primaryIdx;
        return `<div class="areg-file${primary ? ' primary' : ''}" data-photo-i="${i}" style="background:${p.color}" role="group" aria-label="사진 ${i+1}${primary?' (대표)':''}">
          ${previewImage(p)}${primary ? coverMark : ""}
          <button type="button" data-photo-more="${i}" aria-label="사진 ${i+1} 더보기" aria-expanded="false"><span></span></button>
          <div class="areg-photo-actions" hidden>
            ${primary?"":`<button type="button" data-photo-cover="${i}">${coverIcon}대표 사진으로 지정</button>`}
            <button type="button" data-photo-del="${i}">${deleteIcon}삭제</button>
          </div>
        </div>`;
      }).join("");
      photoRow.innerHTML = tiles + `<button type="button" class="areg-photo-add" id="areg-photo-add-btn" aria-label="사진 추가" ${photos.length>=window.ASSET_PHOTO_MAX_COUNT?"disabled":""}>+</button>`;
      photoRow.querySelectorAll("[data-photo-more]").forEach(btn => btn.onclick = () => {
        const menu=btn.nextElementSibling, opening=menu.hidden;
        closePhotoMenu();
        if (!opening) return;
        menu.hidden=false;
        btn.setAttribute("aria-expanded","true");
        menu.classList.toggle("shift-left",btn.getBoundingClientRect().right+menu.offsetWidth>modalEl.getBoundingClientRect().right-16);
      });
      photoRow.querySelectorAll("[data-photo-cover]").forEach(btn=>btn.onclick=()=>{
        primaryIdx=Number(btn.dataset.photoCover);
        renderPhotos();
        photoRow.querySelector(`[data-photo-more="${primaryIdx}"]`).focus();
      });
      photoRow.querySelectorAll("[data-photo-del]").forEach(btn=>btn.onclick=()=>{
        const i=Number(btn.dataset.photoDel);
        photos.splice(i,1);
        if (!photos.length || primaryIdx===i) primaryIdx=0;
        else if (primaryIdx>i) primaryIdx--;
        renderPhotos();
      });
      photoRow.querySelectorAll("[data-photo-retry]").forEach(btn=>btn.onclick=()=>{
        const photo=photos[Number(btn.dataset.index)];
        if (photo?.upload==="failed") return uploadBatch(modalEl,photos,[],0,false,renderPhotos,photo);
      });
      photoRow.querySelector("#areg-photo-add-btn").onclick=()=>photoInput.click();
      checkValid();
    }
    renderPhotos();

    function aiPhoto(offset) {
      return {
        id: window.assetPhotoId(),
        color: PHOTO_COLORS[(photos.length + offset) % PHOTO_COLORS.length],
        at: `${todayStr()} 00:00`,
        by: "dana"
      };
    }
    function fieldIsShown(field) {
      return field.style.display !== "none";
    }
    function selectRecognizedProduct(name) {
      const cat = findCat(catValue);
      const matches = name && cat ? window.AssetProducts.list(cat.group, cat.sub).filter(p => p.name === name) : [];
      selectedProductId = matches.length === 1 ? matches[0].id : null;
      nameInput.value = name || "";
    }
    function applyAiExtra(extracted, onlyEmpty = false) {
      const inputs = [...back.querySelectorAll("[data-extra-input]")];
      const definitions = new Map(window.DATA.extraFields.filter(f => !f.deleted).map(f => [f.id, f.name]));
      const names = inputs.map(input => definitions.get(input.dataset.extraInput));
      inputs.forEach((input, i) => {
        if (onlyEmpty && input.value.trim()) return;
        const name = names[i];
        const unique = name && names.indexOf(name) === names.lastIndexOf(name);
        const value = unique && extracted && Object.hasOwn(extracted, name) ? extracted[name] : "";
        input.value = String(value ?? "").slice(0, input.maxLength);
      });
    }
    function applyAiValues(draft) {
      selectRecognizedProduct(draft.name);
      applyAiExtra(draft.extraValues);
      tags.splice(0, tags.length, ...(draft.tags || []).filter(tag => window.DATA.tags.includes(tag)).slice(0, window.ASSET_TAG_MAX_COUNT));
      renderChips();
      assetNoInput.value = draft.assetNo || "";
      if (fieldIsShown(purchasePriceField)) purchasePriceInput.value = draft.price == null ? "" : window.formatPurchasePriceInput(draft.price);
      noteInput.value = draft.note || "";
      window.AssetMemo.syncTextarea(noteInput);
      for (const [field, value] of [[expiryField, draft.expiry], [manufacturedField, draft.manufactured], [purchaseDateField, draft.purchaseDate]]) {
        if (fieldIsShown(field)) setDateInputs(field, value);
      }
      checkValid();
    }
    function appendAiPhotos(newPhotos) {
      const room = Math.max(0, window.ASSET_PHOTO_MAX_COUNT - photos.length);
      newPhotos.slice(0, room).forEach(photo => photos.push({
        ...photo
      })), photos.length && primaryIdx >= photos.length && (primaryIdx = 0), renderPhotos();
    }
    function recommendedCategory() {
      return categories.find(c => c.group === "전자기기류" && c.sub === "노트북") || null;
    }
    function mockAiDraft(partial) {
      return partial ? {
        name: "MacBook Pro 14",
        extraValues: {"S/N": "C02AI2026"},
        manufactured: "2026-01-01"
      } : {
        name: "맥북 프로 14",
        assetNo: "AI-2026-0001",
        extraValues: {"S/N": "C02AI2026"},
        manufactured: "2026-01-01",
        purchaseDate: "2026-02-01",
        price: "2500000",
        tags: (window.DATA.tags || []).slice(0, 2)
      };
    }
    function applyAiResult(draft, newPhotos, category) {
      const previousPhotos = photos.slice();
      const previousPrimary = primaryIdx;
      activeAiDraft = null;
      selectCat(`${category.group}|${category.sub}`);
      applyAiValues(draft);
      photos = previousPhotos;
      primaryIdx = previousPrimary;
      appendAiPhotos(newPhotos);
      categoryDrafts.set(catValue, captureCategoryDraft());
    }
    function continueAiDirectly(draft, newPhotos) {
      appendAiPhotos(newPhotos);
      if (!draft) return;
      applyAiValues(draft);
      activeAiDraft = catValue ? null : {name: draft.name, extraValues: draft.extraValues};
    }
    function openAiInputModal() {
      closeMenu();
      closeProdMenu();
      if (modalEl.inert) return;
      const newPhotos = [];
      const aiBack = document.createElement("div");
      aiBack.className = "modal-back areg-ai-back";
      aiBack.innerHTML = `
        <div class="modal areg-ai-modal" role="dialog" aria-modal="true" aria-label="AI로 입력">
          <div class="areg-ai-head">
            <h3>AI로 입력</h3>
            <button type="button" class="areg-ai-close" data-ai-cancel aria-label="닫기">${CLOSE_ICON_SM}</button>
          </div>
          <div class="body">
            <p class="areg-ai-guide">자산 사진을 첨부하면 AI가 자산 정보를 분석해 입력합니다.</p>
            <input type="file" data-ai-files accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple hidden>
            <div class="areg-ai-photos" data-ai-photos></div>
          </div>
          <div class="areg-ai-foot">
            <div class="areg-ai-state" data-ai-state></div>
            <button type="button" class="btn primary areg-ai-analyze" data-ai-analyze>분석</button>
          </div>
        </div>`;
      modalEl.inert = true;
      document.body.appendChild(aiBack);
      const dialog = aiBack.querySelector(".areg-ai-modal");
      const photosEl = aiBack.querySelector("[data-ai-photos]");
      const stateEl = aiBack.querySelector("[data-ai-state]");
      const analyzeBtn = aiBack.querySelector("[data-ai-analyze]");
      const picker = aiBack.querySelector("[data-ai-files]");
      const closeBtn = aiBack.querySelector("[data-ai-cancel]");
      let state = "ready";
      let requestId = 0;
      let reading = false;
      function closeAi() {
        requestId++;
        aiBack.remove();
        modalEl.inert = false;
        aiInputBtn.focus();
      }
      function requestAiClose() {
        if (!newPhotos.length) {
          closeAi();
          return;
        }
        if (dialog.inert) return;
        dialog.inert = true;
        const confirmBack = document.createElement("div");
        confirmBack.className = "modal-back";
        confirmBack.style.zIndex = 340;
        confirmBack.innerHTML = `<div class="modal sm areg-ai-exit" data-ai-exit role="dialog" aria-modal="true" aria-label="AI 입력을 중단하시겠습니까?">
          <h3>AI 입력을 중단하시겠습니까?</h3>
          <div class="body"><p>새로 첨부한 사진과 분석 결과는 저장되지 않습니다.</p></div>
          <div class="foot"><button type="button" class="btn" data-ai-stay>취소</button><button type="button" class="btn primary" data-ai-leave>확인</button></div>
        </div>`;
        document.body.appendChild(confirmBack);
        const stay = confirmBack.querySelector("[data-ai-stay]");
        stay.onclick = () => {
          confirmBack.remove();
          dialog.inert = false;
          closeBtn.focus();
        };
        confirmBack.querySelector("[data-ai-leave]").onclick = () => {
          confirmBack.remove();
          closeAi();
        };
        stay.focus();
        window.PrototypeCases?.register({id:"dashboard-ai-exit",root:confirmBack,title:"AI 입력 중단 확인",reference:"Web07 · Case 5-2",sections:[],summary:"[취소]를 누르면 현재 AI 입력 상태로 돌아갑니다. [확인]을 누르면 새 사진과 미적용 결과를 버리고 자산 추가로 돌아갑니다."});
      }
      const count = () => photos.length + newPhotos.length;
      const canAnalyze = () => count()>0 && !photos.concat(newPhotos).some(p=>p.upload);
      function renderPhotosArea() {
        const loading = state === "loading";
        photosEl.innerHTML = photos.concat(newPhotos).map((photo, index) => {
          const existing=index<photos.length, i=existing?index:index-photos.length;
          if (photo.upload) return uploadTile(photo,i,existing?"existing":"new");
          return `<div class="areg-file" style="background:${photo.color}" role="group" aria-label="${existing?'기존':'새'} 사진 ${i+1}">
            ${previewImage(photo)}${existing && i===primaryIdx?coverMark:""}
            ${loading || existing ? "" : `<button type="button" class="areg-ai-photo-del" data-ai-photo-del="${i}" aria-label="새 사진 삭제">${CLOSE_ICON_SM}</button>`}
          </div>`;
        }).join("")+'<button type="button" class="areg-photo-add" data-ai-photo-add aria-label="사진 추가">+</button>';
        photosEl.querySelectorAll("[data-ai-photo-del]").forEach(btn=>btn.onclick=()=>{
          if (state==="loading") return;
          newPhotos.splice(Number(btn.dataset.aiPhotoDel),1);
          renderInitial();
        });
        photosEl.querySelectorAll("[data-photo-retry]").forEach(btn=>btn.onclick=()=>{
          const target=btn.dataset.photoRetry==="existing"?photos:newPhotos;
          const photo=target[Number(btn.dataset.index)];
          if (photo?.upload==="failed") return transfer([],target,photo);
        });
        const add=photosEl.querySelector("[data-ai-photo-add]");
        add.disabled=loading || count()>=window.ASSET_PHOTO_MAX_COUNT;
        add.onclick=()=>picker.click();
        analyzeBtn.disabled=loading || !canAnalyze();
        const retry=stateEl.querySelector("[data-ai-retry]");
        if(retry) retry.disabled=!canAnalyze();
        const direct=stateEl.querySelector("[data-ai-direct]");
        if(direct) direct.disabled=photos.concat(newPhotos).some(p=>p.upload==="pending");
      }
      async function transfer(files, target, retryPhoto) {
        if (dialog.inert || state==="loading") return;
        const fail=!retryPhoto && aiCases.active==="ai-upload-failed";
        if (fail) aiCases.active="";
        const beforeCount=count();
        reading=true;
        window.PrototypeCases?.refresh();
        try {
          await uploadBatch(dialog,target,files,window.ASSET_PHOTO_MAX_COUNT-count(),fail,()=>{
            // Only accepted files change the analysis set. Retrying the same file keeps it.
            if (state !== "ready" && count() !== beforeCount) renderInitial();
            else renderPhotosArea();
            if (target===photos) renderPhotos();
          },retryPhoto);
        } finally {
          reading=false;
          window.PrototypeCases?.refresh();
        }
      }
      picker.onchange=()=>{
        const files=Array.from(picker.files);
        picker.value="";
        return transfer(files,newPhotos);
      };

      function renderInitial() {
        requestId++;
        state = "ready";
        aiCases.active = "";
        stateEl.replaceChildren();
        analyzeBtn.hidden = false;
        renderPhotosArea();
      }
      function renderLoading() {
        if (state === "loading" || !canAnalyze() || dialog.inert) return;
        requestId++;
        state = "loading";
        aiCases.active = "";
        analyzeBtn.hidden = true;
        stateEl.innerHTML = `<div class="areg-ai-loading"><span class="areg-ai-spinner" aria-hidden="true"></span>
          <b role="status">AI가 자산 정보를 분석하고 있습니다.</b><button type="button" class="btn" data-ai-stop>취소</button></div>`;
        stateEl.querySelector("[data-ai-stop]").onclick = () => {
          renderInitial();
          analyzeBtn.focus();
        };
        renderPhotosArea();
      }
      function renderFailure(kind) {
        state = kind;
        const insufficient = kind === "insufficient";
        stateEl.innerHTML = `<div class="areg-ai-result">
          <b role="status">${insufficient ? "AI가 자산 정보를 충분히 확인하지 못했습니다." : "AI 분석을 완료하지 못했습니다."}</b>
          <p>${insufficient ? "다시 시도하거나 직접 입력해 주세요.<br>직접 입력을 선택하면 첨부한 사진과 확인된 정보가 반영됩니다." : "잠시 후 다시 시도하거나 직접 입력해 주세요.<br>직접 입력을 선택하면 기존 값은 유지되고 새 사진만 추가됩니다."}</p>
          <div class="areg-ai-result-actions"><button type="button" class="btn" data-ai-retry>다시 시도</button><button type="button" class="btn" data-ai-direct>직접 입력</button></div>
        </div>`;
        stateEl.querySelector("[data-ai-retry]").onclick = renderLoading;
        stateEl.querySelector("[data-ai-direct]").onclick = () => {
          if (state !== kind || dialog.inert) return;
          continueAiDirectly(insufficient ? mockAiDraft(true) : null, newPhotos);
          closeAi();
        };
        renderPhotosArea();
      }
      function finishAnalysis(id, outcome) {
        if (id !== requestId || state !== "loading" || dialog.inert || !aiBack.isConnected) return;
        const category = recommendedCategory();
        if (outcome !== "success" || !category) {
          renderFailure(outcome === "error" ? "error" : "insufficient");
          return;
        }
        applyAiResult(mockAiDraft(false), newPhotos, category);
        closeAi();
      }
      function samplePhotos(number) {
        if (dialog.inert || state === "loading") return;
        newPhotos.splice(0, newPhotos.length, ...Array.from({length: Math.min(number, window.ASSET_PHOTO_MAX_COUNT - photos.length)}, (_, i) => aiPhoto(i)));
        renderInitial();
      }
      const aiCases = {
        id:"dashboard-ai-input", root:aiBack, title:"AI로 입력", reference:"Web07",
        summary:() => aiCases.active === "ai-upload-failed" ? "[+]로 사진을 선택하면 업로드 실패를 재현합니다." : "사진을 준비하고 화면의 [분석]을 누른 뒤 분석 결과를 선택하세요.",
        reset:() => { if (!dialog.inert) { newPhotos.length = 0; renderInitial(); } },
        sections:() => {
          const id = requestId;
          const samples = [["ai-no-photo","새로 첨부한 사진 없음",0],["ai-photo","새 사진 첨부",1],["ai-limit","사진 상한 10장",window.ASSET_PHOTO_MAX_COUNT]];
          const locked = state === "loading" || reading;
          const photoCases = samples.map(([id,label,n]) => ({id,label,reference:"1번",disabled:locked,run:() => samplePhotos(n)}));
          photoCases.push({id:"ai-upload-failed",label:"다음 사진 업로드 실패",reference:"Web07 · 1번 / Web06 · Case 4-4",disabled:locked,run:() => photosEl.querySelector("[data-ai-photo-add]").focus()});
          const sections = [{title:"사진 첨부", items:photoCases}];
          if (state === "loading") {
            const outcomes = [["ai-success","분석 성공","Case 3-1","success"],["ai-insufficient","정보 부족","Case 3-2","insufficient"],["ai-error","분석 오류","Case 3-3","error"]];
            sections.push({title:"분석 결과",items:outcomes.map(([key,label,reference,outcome]) => ({id:key,label,reference,run:() => finishAnalysis(id,outcome)}))});
          }
          return sections;
        }
      };
      window.PrototypeCases?.register(aiCases);
      renderInitial();
      analyzeBtn.onclick = renderLoading;
      closeBtn.onclick = requestAiClose;
      closeBtn.focus();
    }

    function lostFieldAccess(cat) {
      const draft = editValues();
      const fixed = [
        ["expiry", expiryField], ["manufactured", manufacturedField],
        ["purchaseDate", purchaseDateField], ["price", purchasePriceField]
      ];
      // Fields hidden by a deliberate category change are preserved, not submitted.
      return fixed.some(([key, field]) => fieldIsShown(field) && !untouchedFields.has(key === 'price' ? 'purchasePrice' : key) &&
        draft[key] !== initialEditValues[key] && !window.AssetExtra.visible(cat, key)) ||
        Object.entries(draft.extraValues).some(([key, value]) =>
          !untouchedFields.has(key) && value !== (initialEditValues.extraValues[key] ?? opts.asset.extraValues?.[key] ?? "") &&
          !window.AssetExtra.visible(cat, key));
    }

    // Web09 uses the same form as Web06, but rechecks the live asset before committing the draft.
    function currentEditTarget() {
      const asset = window.DATA.assets.find(a => a.id === opts.asset.id);
      const scenario = registrationReview?.active;
      const missing = !asset || asset.deleted_at || scenario === "edit-deleted";
      if (missing || !window.AssetAccess.canView(asset) || scenario === "edit-view-lost") {
        back.remove();
        opts.onUnavailable?.(missing ? "deleted" : "view");
        return null;
      }
      const cat = window.DATA.categories.find(c => !c.deleted && !c.deleted_at && catValue === `${c.group}|${c.sub}`);
      const managerRequired = catValue !== `${asset.group}|${asset.sub}` ||
        nameInput.value.trim() !== asset.product || assetNoInput.value.trim() !== asset.assetNo;
      const lostAccess = !window.AssetAccess.canInfo(asset) ||
        (!hasAssetManagePermission() && managerRequired);
      if (!cat || lostAccess || lostFieldAccess(cat) || scenario === "edit-permission-lost" || scenario === "edit-disposed" ||
          (scenario === "edit-category-removed" && catValue !== initialEditValues.category)) {
        back.remove();
        opts.onRefresh?.(scenario);
        toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
        return null;
      }
      if (scenario === "edit-system-error") {
        registrationReview.active = "";
        window.PrototypeCases?.refresh();
        toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
        return null;
      }
      return { asset, cat };
    }

    let registrationReview;
    if(window.DashboardCases){
      const samplePhoto=i=>({id:'design-photo-'+i,color:['#d8e7ff','#ffe6d5','#def4e5'][i%3],at:'2026-09-01 10:00',by:'dana'});
      const fill=()=>{const product=window.AssetProducts.search('',findCat(catValue)).find(p=>p.id!==rejectedProductId);if(product)pickProduct(product);};
      const ref=opts.asset?'Web09':'Web06';
      const cases = [
        ['product-no-result','품목 검색 결과 없음',opts.asset?'2번':'3번',()=>{nameInput.focus();nameInput.value='검색 결과 없음 999';nameInput.dispatchEvent(new Event('input',{bubbles:true}));}],
        ['form-minimum','분류·품목 선택 완료',opts.asset?'1·2번':'2·3번',fill],
        ['photos-none','사진 미첨부',opts.asset?'3번':'4번',()=>{photos.splice(0);primaryIdx=0;renderPhotos();}],
        ['photos-cover','두 번째 사진이 대표',opts.asset?'3번':'4번',()=>{photos.splice(0,photos.length,samplePhoto(0),samplePhoto(1));primaryIdx=1;renderPhotos();}],
        ['photos-full','사진 10장·추가 비활성',opts.asset?'3번':'4번',()=>{photos.splice(0,photos.length,...Array.from({length:10},(_,i)=>samplePhoto(i)));primaryIdx=0;renderPhotos();}],
        ['tags-full','태그 10개 선택',opts.asset?'5번':'6번',()=>{tags.splice(0,tags.length,...(window.DATA.tags||[]).slice(0,10));renderChips();checkValid();}],
        ['duplicate-on-save','기존 고유관리번호 입력·저장 검증 대기',opts.asset?'Case 13-2':'Case 14-2',()=>{if(!opts.asset)fill();assetNoInput.value=window.DATA.assets.find(a=>a.id!==opts.asset?.id&&!a.deleted_at&&a.assetNo)?.assetNo||'';checkValid();}]
      ];
      cases.push(['photo-upload-failed','다음 사진 업로드 실패',opts.asset?'Web09 · 3번 / Web06 · Case 4-4':'Web06 · Case 4-4',()=>photoRow.querySelector('#areg-photo-add-btn').focus()]);
      if (opts.asset) {
        const prepareEdit = () => {
          if (editDirty()) return;
          if (photos.length > 1) {
            primaryIdx = (primaryIdx + 1) % photos.length;
            renderPhotos();
          } else {
            if (tags.length) tags.pop();
            else if (window.DATA.tags?.length) tags.push(window.DATA.tags[0]);
            renderChips();
          }
          checkValid();
        };
        cases.push(
          ['edit-permission-lost','저장 시 수정 권한 상실','Case 13-3',prepareEdit],
          ['edit-deleted','저장 시 자산 삭제','Case 13-5',prepareEdit],
          ['edit-view-lost','저장 시 조회 권한 상실','Web 공통05 · Case 1-2',prepareEdit],
          ['edit-disposed','저장 시 자산 폐기','Case 13-6',prepareEdit],
          ['edit-system-error','첫 저장 실패 후 재시도','Case 13-7',prepareEdit]
        );
        if (hasAssetManagePermission()) {
          if (window.PrototypeCases.categoryRevealPath(window.AssetExtra.category(opts.asset)).length) {
            cases.push(['edit-category-reveal','소분류 변경 · 새로 켜진 항목 미입력','1번',()=>{
              for (const category of window.PrototypeCases.categoryRevealPath(findCat(catValue))) {
                pickProduct(window.AssetProducts.search('', category)[0]);
              }
            }]);
          }
          cases.push(['product-lost','새로 고른 품목 무효 · 저장 후 재선택','Case 13-8',()=>{
            if (selectedProductId && selectedProductId !== initialEditValues.productId) return;
            const other = window.AssetProducts.search('',findCat(catValue))
              .find(p => p.id !== initialEditValues.productId && p.id !== rejectedProductId);
            if (other) pickProduct(other);
            else nameInput.focus();
          }]);
          cases.push(['edit-category-removed','저장 시 이동할 소분류 삭제','Case 13-4',()=>{
            const product = window.AssetProducts.search('').find(p => `${p.group}|${p.sub}` !== initialEditValues.category);
            if (product) pickProduct(product);
          }]);
        }
      } else {
        cases.push(['product-lost','저장 시 품목 삭제 · 다시 선택','Case 14-7',() => {
          if (!selectedProductId) fill();
        }]);
        for (const manual of [false, true]) {
          cases.push([manual ? 'save-response-lost-manual' : 'save-response-lost',
            '고유관리번호 '+(manual ? '직접 입력' : '미입력')+' · 저장 시 응답 유실','Case 14-6',() => {
              fill();
              assetNoInput.value = manual ? 'QA-' + Date.now() : '';
              checkValid();
            }]);
        }
      }
      const managerOnly = new Set(['product-no-result','form-minimum','duplicate-on-save']);
      window.DashboardCases.attach(back, {
        reference: ref,
        summary:()=>registrationReview?.active==="photo-upload-failed" ? "[+]로 사진을 첨부하면 첫 장의 업로드가 실패합니다. 가운데 버튼으로 다시 올리거나 삭제하세요." : "사진 위의 더보기에서 대표 사진 지정과 삭제를 확인할 수 있습니다. 저장 전에는 초안에만 반영됩니다.",
        cases: hasAssetManagePermission() ? cases : cases.filter(([id]) => !managerOnly.has(id))
      });
      registrationReview = window.DashboardCases.modal(back);
    }
    const aiInputBtn = back.querySelector("[data-ai-input]");
    return aiInputBtn && (aiInputBtn.onclick = openAiInputModal), renderChips(), checkValid(), opts.asset ? prefillFromAsset(opts.asset) : preselectValue && selectCat(preselectValue), opts.asset && (initialEditValues = editValues()), checkValid(), opts.asset && window.AssetAccess.protectForm(back,opts.asset), back.addEventListener("input", checkValid), back.addEventListener("change", checkValid), back.querySelector("#areg-tag-manage").onclick = () => {
      if(!hasAssetManagePermission())return;
      closeMenu(), openTagManageModal(({
        renamed,
        deletedOrigs
      }) => {
        const names = new Map(renamed.map(({from, to}) => [from, to]));
        const remap = values => values.filter(t => !deletedOrigs.includes(t)).map(t => names.get(t) ?? t);
        tags.splice(0, tags.length, ...remap(tags));
        for (const saved of categoryDrafts.values()) saved.tags = remap(saved.tags);
        if (initialEditValues) {
          initialEditValues.tags = [...(opts.asset.labels || [])].sort();
          if (renamed.length || deletedOrigs.length) opts.onRefresh?.();
        }
        renderChips();
        checkValid();
      }, closeAfterManageLoss);
    }, saveBtn.addEventListener("click", () => {
      closeMenu();
      closeProdMenu();
      const target = opts.asset ? currentEditTarget() : null;
      if (opts.asset && !target) return;
      checkValid();
      if (saveBtn.disabled || photos.some(photo=>photo.upload)) return;
      if (registrationReview?.active === 'product-lost' && (!opts.asset || selectedProductId !== initialEditValues.productId)) {
        registrationReview.active = '';
        rejectedProductId = selectedProductId;
        selectedProductId = null;
        checkValid();
        window.PrototypeCases.refresh();
        toast("저장에 실패했습니다. 다시 시도해 주세요.");
        // 저장 클릭의 바깥 영역 처리 후 포커스를 옮겨 최신 후보를 연다.
        requestAnimationFrame(() => { if (nameInput.isConnected) nameInput.focus(); });
        return;
      }
      if (opts.asset) {
        const { asset, cat } = target;
        if(assetNoDup(assetNoInput.value.trim())) {
          savedNumberError = assetNoInput.value.trim();
          checkValid();
          return;
        }
        const pending = [],
          logChange = (script, before, after) => {
            pending.push({
              script: `자산 정보 수정: ${script}`,
              before,
              after
            });
          };
        if (cat && (cat.group !== asset.group || cat.sub !== asset.sub)) {
          const before = `${asset.group} › ${asset.sub}`,
            after = `${cat.group} › ${cat.sub}`;
          asset.group = cat.group, asset.sub = cat.sub, logChange("소분류 변경", before, after);
        }
        const dateFmt = d => d ? window.fmtDate(d) : "",
          setIf = (script, key, val, format) => {
            if (key === "price" ? window.normalizePurchasePrice(asset[key]) === window.normalizePurchasePrice(val) : (asset[key] ?? "") === (val ?? "")) return;
            const setting=key==="price"?"purchasePrice":key;
            if(untouchedFields.has(setting) || !window.AssetAccess.canField(asset,setting) || (window.AssetExtra.fixed.some(f=>f.id===setting) && !window.AssetExtra.enabled(cat,setting)))return;
            const fmt = format || (v => v || "");
            logChange(script, fmt(asset[key]), fmt(val)), asset[key] = val;
          };
        setIf("품목명 수정", "product", nameInput.value.trim()), setIf("고유관리번호 수정", "assetNo", assetNoInput.value.trim());
        const newTags = [...tags];
        window.AssetAccess.canField(asset,"tags") && JSON.stringify([...newTags].sort()) !== JSON.stringify([...(asset.labels || [])].sort()) && (logChange("태그 수정", (asset.labels || []).join(", "), newTags.join(", ")), asset.labels = newTags);
        if (fieldIsShown(expiryField)) setIf("유효기한 변경", "expiry", getExpiry() || undefined, dateFmt);
        for (const [field, key, label, value] of [
          [manufacturedField, "manufactured", "제조연월 변경", getManufactured()],
          [purchaseDateField, "purchaseDate", "구매연월 변경", getPurchaseDate()]
        ]) {
          if (fieldIsShown(field) && (value || "").slice(0, 7) !== (asset[key] || "").slice(0, 7)) {
            setIf(label, key, value || undefined, d => d ? window.fmtMonth(d) : "");
          }
        }
        if (fieldIsShown(purchasePriceField)) {
          const price = window.normalizePurchasePrice(purchasePriceInput.value);
          setIf("구매가격 변경", "price", price || undefined, v => v != null ? window.formatPrice(v, asset.registrationCurrency) : "");
        }
        setIf("메모 수정", "note", noteInput.value.trim() || undefined);
        const customValues = window.AssetExtra.readInputs(back);
        for (const id of untouchedFields) delete customValues[id];
        window.AssetExtra.applyCustom(asset, customValues, e => pending.push(e));
        pending.push(...window.assetPhotoActivities(window.assetPhotos(asset), asset._primary || 0, photos, primaryIdx));
        window.AssetProducts.reconcile();
        if (opts.logActivity) window.logAssetActivities(pending, e => opts.logActivity(e, asset));
        asset._photos = photos;
        asset._primary = primaryIdx;
        back.remove();
        toast("저장되었습니다.");
        opts.onSaved?.();
      } else {
        const cat = findCat(catValue),
          draft = {
            type,
            group: cat.group,
            sub: cat.sub,
            product: nameInput.value.trim(),
            extraValues:window.AssetExtra.readInputs(back),
            assetNo: assetNoInput.value.trim(),
            expiry: getExpiry() || void 0,
            manufactured: getManufactured() || void 0,
            purchaseDate: getPurchaseDate() || void 0,
            serial: serialInput.value.trim() || void 0,
            imei: imeiInput.value.trim() || void 0,
            price: window.normalizePurchasePrice(purchasePriceInput.value) || void 0,
            note: noteInput.value.trim() || void 0,
            labels: [...tags],
            _photos: photos.map(photo => ({
              ...photo
            })),
            _primary: primaryIdx,
            photo: photos[primaryIdx]?.color,
            photoCount: photos.length
          };
        const simulateLostResponse = ['save-response-lost','save-response-lost-manual'].includes(registrationReview?.active);
        try {
          window.AssetRegistration.registerBatch([draft]);
        } catch (error) {
          error.code === "DUPLICATE_ASSET_NO" && (savedNumberError = assetNoInput.value.trim()), error.code === "DUPLICATE_PRODUCT" && (savedNameError = `${catValue}|${nameInput.value.trim()}`), checkValid(), toast(error.code === "CATEGORY_CHANGED" ? "설정이 변경되었습니다. 잠시 후 다시 시도해주세요." : "입력 내용을 확인해주세요.");
          return;
        }
        back.remove();
        window.dispatchEvent(new Event("asset-registered"));
        opts.onSaved?.();
        toast(simulateLostResponse ? "저장 결과를 확인할 수 없습니다. 입력한 내용이 반영되었는지 확인해 주세요." : "자산이 추가되었습니다.");
      }
    }), back;
  };
})();
(function () {
  const params = new URLSearchParams(location.search);
  if (params.get("qa") !== "asset-add") return;
  const scenarios = [["default", "기본 입력"], ["empty-category", "분류 없음"], ["empty-tags", "태그 없음"], ["tag-duplicate", "태그 수정 중복"]],
    scenario = scenarios.some(([key]) => key === params.get("scenario")) ? params.get("scenario") : "default";
  scenario === "empty-category" ? (window.DATA.categories = [], window.DATA.assets = [], window.DATA.emptyGroups = []) : scenario === "empty-tags" && (window.DATA.tags = [], window.DATA.assets.forEach(asset => {
    asset.labels = [];
  }));
  function mount() {
    if(!window.PrototypeQa){
    const panel = document.createElement("aside");
    panel.className = "permission-qa-panel", panel.setAttribute("aria-label", "자산 추가 QA 시나리오"), panel.innerHTML = `<div class="permission-qa-head"><strong>자산 추가 QA</strong><button type="button" data-register-qa-close aria-label="QA 종료">×</button></div>
      <div class="permission-qa-actions">${scenarios.map(([key, label]) => `<button type="button" data-register-scenario="${key}" aria-pressed="${key === scenario}">${label}</button>`).join("")}</div>`, document.body.appendChild(panel), panel.querySelectorAll("[data-register-scenario]").forEach(button => {
      button.onclick = () => {
        const next = new URL(location.href);
        next.searchParams.set("scenario", button.dataset.registerScenario), location.href = next.toString();
      };
    }), panel.querySelector("[data-register-qa-close]").onclick = () => {
      const next = new URL(location.href);
      next.searchParams.delete("qa"), next.searchParams.delete("scenario"), location.href = next.toString();
    };
    }
    const cat = window.DATA.categories[0],
      parent = window.openAssetAddModal(cat ? {
        group: cat.group,
        sub: cat.sub
      } : {});
    if (parent && (scenario === "empty-category" && parent.querySelector("#areg-catwrap").click(), (scenario === "empty-tags" || scenario === "tag-duplicate") && (parent.querySelector("#areg-tag-manage").click(), scenario === "tag-duplicate"))) {
      const inputs = document.querySelectorAll("[data-tm-rename]");
      inputs.length >= 2 && (inputs[1].value = inputs[0].value, inputs[1].dispatchEvent(new Event("input", {
        bubbles: !0
      })));
    }
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount, {
    once: !0
  }) : mount();
})();
