// 자산 그룹 관리(Web_dc_25)와 자산 배정(Web_dc_13). 연결 기준은 Policy_15, 저장소는 window.AssetLinks.
(() => {
  const D = window.DATA;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MAX_ITEMS = window.AssetLinks.MAX;
  const WS_CODE = { 강남점: "GN-01", 판교점: "PG-01", 본사: "HQ-01", 역삼점: "YS-01" };
  const AVATAR_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7"];
  const avatarColor = name => { let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997; return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]; };
  const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  D.templates ||= [
    { id: "T1", name: "노트북 지급 키트", base: { group: "전자기기류", sub: "노트북", product: "그램 16 (2024)" }, items: [{ group: "전자기기류", sub: "케이블·액세서리", product: "무선 마우스", count: 1 }] },
    { id: "T2", name: "매장 업무석 세트", base: { group: "가구류", sub: "책상", product: "데스커 1400" }, items: [{ group: "가구류", sub: "의자", product: "시디즈 T50", count: 2 }] }
  ];
  D.templates.forEach(t => [t.base, ...t.items].forEach(x => { x.group ||= (D.categories.find(c => c.sub === x.sub) || {}).group || ""; }));
  window.AssetProducts.bindTemplates(true);
  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:400", document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  function modal(html, cls = "", z = 320) {
    const back = document.createElement("div");
    back.className = "modal-back", back.style.zIndex = z, back.innerHTML = `<div class="modal ${cls}">${html}</div>`;
    document.body.appendChild(back);
    return back;
  }
  function confirmBox(title, body, onOk, z = 380) {
    const cb = modal(`<h3>${title}</h3>${body ? `<div class="body" style="font-size:13px">${body}</div>` : ""}<div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok>확인</button></div>`, "sm", z);
    cb.querySelector("[data-no]").onclick = () => cb.remove();
    cb.querySelector("[data-ok]").onclick = () => { cb.remove(), onOk(); };
  }
  const totalOf = t => 1 + t.items.reduce((n, x) => n + (+x.count || 0), 0);
  const itemKey = x => x.sub + "\u0000" + x.product;
  // 공통06 단일 분류 · Web25 등록 품목 · 공통09/10 배정 대상
  function categoryFieldHtml(x, attr, placeholder = "소분류 선택") {
    return x.sub ? `<button type="button" class="perm-target-btn tpl-cat" ${attr}><span>${esc(x.group)} › ${esc(x.sub)}</span><span class="chev">›</span></button>` : `<button type="button" class="perm-target-btn tpl-cat" ${attr}><span class="muted">${esc(placeholder)}</span><span class="chev">›</span></button>`;
  }
  function pickCategory(x, onDone, categories = D.categories) {
    window.openAssetCategoryPickModal(categories, x.sub ? `${x.group}|${x.sub}` : null, v => {
      const [group, sub] = String(v).split("|");
      (sub !== x.sub || group !== x.group) && (x.product = "", x.productId = null, x._text = ""), x.group = group, x.sub = sub, onDone();
    });
    const backs = document.querySelectorAll(".modal-back");
    backs.length && (backs[backs.length - 1].style.zIndex = 390);
  }
  function productFieldHtml(x, attr, placeholder) {
    return `<div class="tpl-prod"><input type="text" maxlength="50" placeholder="${esc(placeholder ?? "검색")}" value="${esc(x._text ?? x.product)}" ${attr}${x.sub ? "" : " disabled"}></div>`;
  }
  // Web06과 같은 검색 결과를 사용한다. 입력값은 검색어이고 후보를 선택해야 ID가 생긴다.
  function wireProductInput(input, row, onPick, onType) {
    let menu = null, active = -1;
    const close = () => { menu?.remove(); menu = null; active = -1; };
    const show = () => {
      close();
      if (input.disabled || !row.sub) return;
      const results = window.AssetProducts.search(input.value, row);
      const r = input.getBoundingClientRect();
      menu = document.createElement("div");
      menu.className = "dropdown-menu tpl-prod-menu";
      menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${r.left}px;width:${r.width}px;max-height:240px;overflow-y:auto;z-index:400`;
      if (!results.length) menu.innerHTML = '<p class="muted" style="padding:8px 12px;text-align:center">결과가 없습니다.</p>';
      results.forEach((product, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = product.name;
        btn.dataset.productId = product.id;
        if (!index) { active = 0; btn.classList.add("active"); }
        btn.onmousedown = event => event.preventDefault();
        btn.onclick = () => {
          if (!window.AssetProducts.matches(product.id, product.name, row)) return show();
          Object.assign(row, {product: product.name, productId: product.id, _text: undefined});
          close();
          onPick();
        };
        menu.appendChild(btn);
      });
      document.body.appendChild(menu);
    };
    input.addEventListener("focus", show);
    input.addEventListener("input", () => {
      Object.assign(row, { _text: input.value, product: "", productId: null });
      onType();
      show();
    });
    input.addEventListener("keydown", event => {
      if (!menu || event.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape") { close(); return; }
      const buttons = menu.querySelectorAll("button");
      if (event.key === "Enter") { event.preventDefault(); buttons[active]?.click(); return; }
      if (!buttons.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      buttons[active]?.classList.remove("active");
      active = Math.max(0, Math.min(buttons.length - 1, active + (event.key === "ArrowDown" ? 1 : -1)));
      buttons[active].classList.add("active");
      buttons[active].scrollIntoView({block:"nearest"});
    });
    input.addEventListener("blur", close);
  }

  function previewProductSearch(row, root, selector, redraw, empty = false, allowed = () => true) {
    const catalog = window.AssetProducts.all().filter(allowed);
    const sample = catalog.find(p => p.group === row.group && p.sub === row.sub && p.name === row.product)
      || catalog.find(p => p.group === row.group && p.sub === row.sub) || catalog[0];
    if (!sample) return;
    Object.assign(row, { group: sample.group, sub: sample.sub, product: "", productId: null, _text: "" });
    redraw();
    const input = root.querySelector(selector);
    input.focus();
    input.value = empty ? "검색 결과 없음 99999" : sample.name;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function openTargetPicker(kind, initial, initialId, onApply) {
    window.TargetPicker.open({ kind, initialId, worksites: WS_CODE, initial, onApply });
  }

  // 새25 관리와 새13 선택에서 같은 자산 그룹 구성을 표시한다.
  const templateSummaryHtml = t => `<div class="tpl-card-main"><b>${esc(t.name)}</b><span class="muted">전체 ${totalOf(t)}개</span><div class="tpl-card-items">${[t.base, ...t.items].map((x, i) => `<span class="tpl-chip${i ? "" : " base"}"><span class="tpl-chip-role">${i ? "연결 자산" : "기준"}</span><span class="tpl-chip-divider" aria-hidden="true">│</span><span class="tpl-chip-value">${window.AssetProducts.rowExists(x) ? "" : "[삭제됨] "}${esc(x.product)}${i ? `(${x.count}개)` : ""}</span></span>`).join("")}</div></div>`;
  // 정적 목업의 시드 데이터를 20개씩 표시한다. 운영에서는 같은 경계로 다음 목록을 요청한다.
  function mountTemplatePages(scrollRoot, listEl, templates, cardHtml, onAppend = () => {}, current = "") {
    let shown = 0;
    listEl.innerHTML = "";
    scrollRoot.scrollTop = 0;
    const append = () => {
      const next = templates.slice(shown, shown + 20);
      if (!next.length) return;
      listEl.insertAdjacentHTML("beforeend", next.map(cardHtml).join(""));
      shown += next.length;
      onAppend();
    };
    const onScroll = () => {
      if (shown < templates.length && scrollRoot.scrollHeight - scrollRoot.scrollTop - scrollRoot.clientHeight <= 100) append();
    };
    scrollRoot.addEventListener("scroll", onScroll, { passive: true });
    if (templates.length) {
      append();
      const position = templates.findIndex(t=>t.id===current);
      while (shown <= position) append();
      if (position >= 0) listEl.children[position].scrollIntoView({block:"nearest"});
    }
    else listEl.innerHTML = '<p class="muted tpl-empty">등록된 자산 그룹이 없습니다.</p>';
    return () => scrollRoot.removeEventListener("scroll", onScroll);
  }

  // ── Web_dc_25 자산 그룹 관리 ──
  function openTemplateManager() {
    const back = modal(`<div class="tpl-manager-header"><h3>자산 그룹 관리</h3><button type="button" class="btn icon-only sm" data-close aria-label="닫기">${CLOSE_ICON}</button></div><div class="body tpl-manage-body"><p class="tpl-manage-desc">함께 배정하고 연결할 자산 구성을 미리 만들어 관리합니다.</p><div class="tpl-manage-head"><button class="btn sm primary" data-tpl-add>+ 자산 그룹 추가</button></div><div class="link-list" data-tpl-list></div></div>`, "tpl-modal");
    let dispose = () => {};
    const draw = () => {
      dispose();
      const list = D.templates.slice().sort((p, q) => p.name.localeCompare(q.name, "ko"));
      dispose = mountTemplatePages(back.querySelector(".tpl-manage-body"), back.querySelector("[data-tpl-list]"), list,
        t => `<div class="tpl-card">${templateSummaryHtml(t)}<div class="tpl-card-actions"><button class="btn sm" data-tpl-edit="${t.id}">수정</button><button class="btn sm" data-tpl-del="${t.id}">삭제</button></div></div>`,
        () => {
          back.querySelectorAll("[data-tpl-edit]").forEach(b => b.onclick = () => openTemplateEditor(D.templates.find(t => t.id === b.dataset.tplEdit), draw));
          back.querySelectorAll("[data-tpl-del]").forEach(b => b.onclick = () => confirmBox("삭제하시겠습니까?", "", () => {
            D.templates.splice(D.templates.findIndex(t => t.id === b.dataset.tplDel), 1), toast("삭제되었습니다."), draw();
          }));
        });
    };
    const close = () => { dispose(); back.remove(); };
    back.querySelector("[data-tpl-add]").onclick = () => openTemplateEditor(null, draw);
    back.querySelector("[data-close]").onclick = close;
    back.onclick = e => { if (e.target === back) close(); };

    if(window.DashboardCases){const source=JSON.parse(JSON.stringify(D.templates));const apply=rows=>{D.templates.splice(0,D.templates.length,...rows);draw();};window.DashboardCases.attach(back,{reference:'Web25',reset:()=>apply(JSON.parse(JSON.stringify(source))),cases:[
      ['templates-empty','등록된 자산 그룹 없음','2번',()=>apply([])],
      ['templates-deleted','삭제된 연결·기준 품목 포함','Case 2-2',()=>{
        const rows = JSON.parse(JSON.stringify(source));
        const kit = rows.find(t => t.items.length);
        if (kit) {
          kit.items[0].productId = 'preview-removed-linked';
          kit.items[0].count = 2;
        }
        const other = rows.find(t => t !== kit);
        if (other) other.base.productId = 'preview-removed-base';
        apply(rows);
      }],
      ['templates-many','자산 그룹 45개·20개씩 추가 로드','2번',()=>apply(Array.from({length:45},(_,i)=>({...JSON.parse(JSON.stringify(source[0])),id:'design-template-'+i,name:'디자인 자산 그룹 '+String(i+1).padStart(2,'0')})))]
    ]});}
    draw();
  }

  function openTemplatePicker(initialId, onApply) {
    const templates = usableTemplates().slice().sort((p, q) => p.name.localeCompare(q.name, "ko"));
    let selected = templates.some(t => t.id === initialId) ? initialId : "";
    const back = modal(`<h3>자산 그룹 선택</h3><div class="body tpl-picker-body"><div class="link-list" data-template-list></div></div><div class="foot"><button class="btn" data-template-cancel>취소</button><button class="btn primary" data-template-apply${selected ? "" : " disabled"}>적용</button></div>`, "tpl-modal", 360);
    const list = back.querySelector("[data-template-list]"), apply = back.querySelector("[data-template-apply]");
    let dispose = mountTemplatePages(back.querySelector(".tpl-picker-body"), list, templates,
      t => `<label class="tpl-card tpl-select-card${t.id === selected ? " selected" : ""}"><input type="radio" name="template-pick" data-template-id="${esc(t.id)}"${t.id === selected ? " checked" : ""}>${templateSummaryHtml(t)}</label>`, undefined, selected);
    list.onchange = e => {
      if (!e.target.matches("[data-template-id]")) return;
      selected = e.target.dataset.templateId;
      apply.disabled = false;
      list.querySelectorAll(".tpl-select-card").forEach(card => card.classList.toggle("selected", card.querySelector("input").checked));
    };

    if(window.DashboardCases){const source=templates.slice();const review=rows=>{dispose();templates.splice(0,templates.length,...rows);selected='';apply.disabled=true;dispose=mountTemplatePages(back.querySelector('.tpl-picker-body'),list,templates,t=>`<label class="tpl-card tpl-select-card"><input type="radio" name="template-pick" data-template-id="${esc(t.id)}">${templateSummaryHtml(t)}</label>`);};window.DashboardCases.attach(back,{reference:'Web13',reset:()=>review(source),cases:[
      ['templates-none','선택 가능한 자산 그룹 없음','2번',()=>review([])],
      ['templates-paging','자산 그룹 45개·20개씩 추가 로드','2번',()=>review(Array.from({length:45},(_,i)=>({...source[0],id:'design-template-pick-'+i,name:'디자인 자산 그룹 '+String(i+1).padStart(2,'0')})))]
    ]});}
    const close = () => { dispose(); back.remove(); };
    back.querySelector("[data-template-cancel]").onclick = close;
    apply.onclick = () => { if (!selected) return; close(); onApply(selected); };
  }
  function openTemplateEditor(tpl, onSaved) {
    const pick = x => ({ group: x.group, sub: x.sub, product: x.product, productId: x.productId, ...(x.count ? { count: x.count } : {}) });
    const original = tpl ? JSON.stringify({ name: tpl.name, base: pick(tpl.base), items: tpl.items.map(pick) }) : "";
    const draft = tpl ? JSON.parse(original) : { name: "", base: { group: "", sub: "", product: "" }, items: [{ group: "", sub: "", product: "", count: 1 }] };
    const back = modal(`<h3>${tpl ? "자산 그룹 수정" : "자산 그룹 추가"}</h3><div class="body tpl-editor-body" data-ed><div class="field"><label>자산 그룹명</label><input type="text" maxlength="30" data-name placeholder="입력"><p class="field-err" data-name-err hidden>동일한 명칭이 존재합니다.</p></div><div class="tpl-editor-scroll"></div></div><div class="foot"><button class="btn" data-cancel>취소</button><button class="btn primary" data-save disabled>저장</button></div>`, "tpl-modal wide tpl-editor", 340);
    const body = back.querySelector(".tpl-editor-scroll"), save = back.querySelector("[data-save]");
    const itemCount = () => draft.items.reduce((n, x) => n + (+x.count || 0), 0);
    const errors = () => {
      const name = draft.name.trim(),
        rows = [draft.base, ...draft.items].filter(x => x.product),
        keys = rows.map(itemKey);
      return { dup: !!name && D.templates.some(t => t !== tpl && t.name.trim() === name), dupKeys: new Set(keys.filter((k, i) => keys.indexOf(k) !== i)), over: draft.items.reduce((n, x) => n + (+x.count || 0), 0) > MAX_ITEMS };
    };
    const valid = () => { const e = errors(); return draft.name.trim() && !e.dup && !e.over && !e.dupKeys.size && draft.base.productId && validProduct(draft.base) && draft.items.length && draft.items.every(x => x.productId && validProduct(x) && +x.count >= 1); };
    const changed = () => tpl ? JSON.stringify({ name: draft.name, base: pick(draft.base), items: draft.items.map(pick) }) !== original : !!(draft.name.trim() || draft.base.sub || draft.items.length > 1 || draft.items.some(x => x.sub || x.product || x._text?.trim() || +x.count !== 1));
    const rowErr = x => {
      const e = errors();
      if (x.product && !window.AssetProducts.rowExists(x)) return "삭제된 품목입니다.";
      if (x.product && e.dupKeys.has(itemKey(x))) return "같은 품목이 이미 있습니다.";
      return "";
    };
    const rowHtml = (x, i) => `<div class="tpl-item tpl-editor-asset${i < 0 ? " base" : ""}">
        <div class="tpl-item-fields tpl-editor-fields">
          <div class="tpl-editor-field">${categoryFieldHtml(x, `data-cat="${i}" aria-label="소분류 선택"`, "선택")}</div>
          <div class="tpl-editor-field">${productFieldHtml(x, `data-prod="${i}" aria-label="품목명"`)}<p class="field-err" data-row-err="${i}"${rowErr(x) ? "" : " hidden"}>${rowErr(x)}</p></div>
          ${i < 0 ? "" : `<div class="tpl-editor-field"><div class="tpl-stepper"><button type="button" data-dec="${i}" aria-label="개수 줄이기"${x.count <= 1 ? " disabled" : ""}>−</button><span>${x.count}</span><button type="button" data-inc="${i}" aria-label="개수 늘리기"${itemCount() >= MAX_ITEMS ? " disabled" : ""}>＋</button></div></div>`}
        </div>
        ${i < 0 ? "" : `<button type="button" class="tpl-x" data-del="${i}" aria-label="자산 삭제"${draft.items.length === 1 ? " disabled" : ""}>${CLOSE_ICON}</button>`}
      </div>`;
    const draw = () => {
      const e = errors();
      body.innerHTML = `
        <div class="tpl-section"><div class="tpl-section-head"><b>기준 자산</b><span>1</span><span class="muted">· 연결 자산 ${itemCount()}</span></div>${rowHtml(draft.base, -1)}</div>
        <div class="tpl-section"><div class="tpl-section-head"><b>연결 자산</b><span>${itemCount()}</span></div>
          ${draft.items.map(rowHtml).join("")}
          <p class="field-err" data-over-err${e.over ? "" : " hidden"}>기준 자산을 제외한 필요 개수는 최대 ${MAX_ITEMS}개입니다.</p>
          <button type="button" class="tpl-add-row" data-add${itemCount() >= MAX_ITEMS ? " disabled" : ""}>+ 연결 자산 추가</button></div>`;
      const at = i => i < 0 ? draft.base : draft.items[i];
      back.querySelector("[data-name]").value = draft.name;
      body.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => pickCategory(at(+b.dataset.cat), draw));
      body.querySelectorAll("[data-prod]").forEach(inp => wireProductInput(inp, at(+inp.dataset.prod), draw, refresh));
      body.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => { if (draft.items[+b.dataset.dec].count > 1) { draft.items[+b.dataset.dec].count--; draw(); } });
      body.querySelectorAll("[data-inc]").forEach(b => b.onclick = () => { if (itemCount() < MAX_ITEMS) { draft.items[+b.dataset.inc].count++; draw(); } });
      body.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { if (draft.items.length > 1) { draft.items.splice(+b.dataset.del, 1); draw(); } });
      body.querySelector("[data-add]").onclick = () => { if (itemCount() < MAX_ITEMS) { draft.items.push({ group: "", sub: "", product: "", count: 1 }); draw(); } };
      refresh();
    };
    const refresh = () => {
      save.disabled = !valid() || !changed();
      const e = errors();
      back.querySelector("[data-name-err]").hidden = !e.dup;
      body.querySelector("[data-over-err]").hidden = !e.over;
      body.querySelector("[data-add]").disabled = itemCount() >= MAX_ITEMS;
      body.querySelectorAll("[data-inc]").forEach(b => b.disabled = itemCount() >= MAX_ITEMS);
      body.querySelectorAll("[data-row-err]").forEach(p => { const i = +p.dataset.rowErr, msg = rowErr(i < 0 ? draft.base : draft.items[i]); p.textContent = msg, p.hidden = !msg; });
    };
    back.querySelector("[data-name]").oninput = ev => { draft.name = ev.target.value; refresh(); };
    back.querySelector("[data-cancel]").onclick = () => {
      if (changed()) window.confirmAssetExit(tpl ? "edit" : "create", () => back.remove());
      else back.remove();
    };
    save.onclick = () => {
      if (!valid() || !changed()) return;
      const data = { name: draft.name.trim(), base: pick(draft.base), items: draft.items.map(x => ({ ...pick(x), count: +x.count })) };
      tpl ? Object.assign(tpl, data) : D.templates.push({ id: "T" + Date.now(), ...data });
      back.remove(), toast("저장되었습니다."), onSaved();
    };

    if(window.DashboardCases){const seed=JSON.parse(JSON.stringify(draft));const reset=()=>{Object.assign(draft,JSON.parse(JSON.stringify(seed)));draw();};window.DashboardCases.attach(back,{reference:'Web25',reset,cases:[
      ...(tpl ? [['editor-deleted','삭제된 품목 · 수정 진입 즉시 오류','Case 3-3-3',()=>{
        Object.assign(draft,JSON.parse(JSON.stringify(seed)));
        if ([draft.base,...draft.items].every(x => window.AssetProducts.rowExists(x))) {
          draft.items[0].productId = 'preview-removed-linked';
        }
        draw();
      }]] : []),
      ['editor-base-search','기준 품목 검색 · 선택 전','3-2번',()=>previewProductSearch(draft.base, body, '[data-prod="-1"]', draw)],
      ['editor-linked-search','연결 품목 검색 · 이름 일치, 선택 전','3-3번',()=>previewProductSearch(draft.items[0], body, '[data-prod="0"]', draw)],
      ['editor-search-empty','품목 검색 결과 없음','3-3번',()=>previewProductSearch(draft.items[0], body, '[data-prod="0"]', draw, true)],
      ['editor-first','기본 연결 자산 1개·삭제 비활성','3번',()=>{draft.items=[{group:'',sub:'',product:'',count:1}];draw();}],
      ['editor-max','연결할 자산 합계 50개·추가 비활성','3번',()=>{draft.items=[{...(draft.items[0]||{}),count:50}];draw();}],
      ['editor-duplicate','기준·연결 품목 중복','3번',()=>{const t=D.templates[0];if(t){draft.base={...t.base};draft.items=[{...t.base,count:1}];draw();}}]
    ]});}
    draw();
  }

  // ── Web_dc_13 자산 그룹으로 배정 ──
  const targetKey = t => !t ? null : t.type === "employee"
    ? "e:" + (window.TargetPicker.idFor(t.value, t.employeeId) || t.value) : "w:" + window.TargetPicker.worksiteIdFor(t.value, t.worksiteId);
  const assetTargetKey = a => window.AssetLinks.targetKey(a);
  // 배정 권한은 보유 자산 수와 무관하게 각 소분류에서 판정한다.
  const sameCategory = (a,b) => a.group === b.group && a.sub === b.sub;
  const allowedCategory = c => !!c && !c.deleted && !c.deleted_at &&
    (window.AssetAccess.managed() || (window.AssetAccess.scope(c,'view') && window.AssetAccess.scope(c,'assign')));
  const categoryOf = row => D.categories.find(c=>sameCategory(c,row));
  const validProduct = row => {
    if (!window.AssetProducts.rowExists(row)) return false;
    const product = row.productId && window.AssetProducts.byId(row.productId);
    return !row.productId || (product && sameCategory(product,row) && product.name===row.product);
  };
  function usableTemplates() {
    return D.templates.filter(t=>[t.base,...t.items].every(r=>validProduct(r) && allowedCategory(categoryOf(r))));
  }
  function openTemplateAssign(onDone, qaDemo = false) {
    const {TODAY:today,validDate,dateField,bindDate} = window.AssetAssignment;
    let trial = "";
    const emptyDraft = () => ({
      kind: "", target: { employee: null, employeeId: null, worksite: null, worksiteId: null },
      tplId: "", date: "", rows: [], dateError:false
    });
    const st = emptyDraft();
    const back = modal(`<h3>자산 그룹으로 배정</h3><div class="body tpl-edit-body" data-ta></div><div class="foot"><button class="btn" data-cancel>취소</button><button class="btn primary" data-save disabled>저장</button></div>`, "tpl-modal wide tpl-assignment scroll-body");
    back.classList.add("asset-assign","assignment-action");
    const dialog=back.querySelector('.modal');
    dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-modal','true');
    dialog.setAttribute('aria-label','자산 그룹으로 배정');
    const body = back.querySelector("[data-ta]"), save = back.querySelector("[data-save]");
    const curTarget = () => st.kind && st.target[st.kind] ? { type: st.kind, value: st.target[st.kind], employeeId: st.target.employeeId, worksiteId: st.target.worksiteId } : null;
    const assetById = id => D.assets.find(a => a.id === id);
    const allPicked = () => st.rows.flatMap(r => r.picked);
    const isNew = a => !assetTargetKey(a);
    const candidates = row => D.assets.filter(a => !a.deleted_at && a.status !== "disposed" && a.group === row.group && a.sub === row.sub && (a.product === row.product && (!row.productId || a.productId === row.productId)) && window.AssetAccess.canView(a) && window.AssetAccess.canState(a) && (isNew(a) ? a.status === "stock" : assetTargetKey(a) === targetKey(curTarget())) && !st.rows.some(other => other !== row && other.picked.includes(a.id))).sort((p, q) => String(p.assetNo).localeCompare(String(q.assetNo)));
    const totalNeeded = () => st.rows.slice(1).reduce((n,r)=>n+r.count,0);
    const chosenAssets = () => allPicked().map(assetById);
    const anyNew = () => chosenAssets().some(a=>a && isNew(a));
    const complete = () => st.rows.length > 1 && totalNeeded() <= MAX_ITEMS &&
      st.rows.every(r=>!r.invalid && r.count>=1 && r.picked.length===r.count);
    const hasChanges = () => anyNew() || allPicked().slice(1).some(id=>!window.AssetLinks.linked(st.rows[0].picked[0],id));
    const ready = () => !!(curTarget() && st.tplId && complete() && hasChanges() && (!anyNew() || validDate(st.date)));
    function applyRow(r,ids) {
      r.picked=ids;
      r.invalid=false;
    }
    const loadTemplate = () => {
      const t = D.templates.find(x => x.id === st.tplId);
      st.rows = t ? [{ ...t.base, count: 1, base: true, picked: [] }, ...t.items.map(x => ({ ...x, picked: [] }))] : [];
    };
    const clearPicked = () => st.rows.forEach(r=>applyRow(r,[]));
    const targetField = k => {
      const v = st.target[k], label = k === 'employee' ? '구성원' : '근무지';
      let value='<span class="muted">선택</span>';
      if (v && k === 'employee') {
        const team=window.TargetPicker.getMember(window.TargetPicker.idFor(v,st.target.employeeId))?.team;
        value=`<span class="picker-avatar" aria-hidden="true" style="background:${avatarColor(v)}">${esc(v[0])}</span><span>${esc(v)}${team ? ' · '+esc(team) : ''}</span>`;
      } else if (v) {
        const code=st.target.worksiteCode ?? WS_CODE[v];
        value=`<span>${esc(v)}${code ? ' ('+esc(code)+')' : ''}</span>`;
      }
      return `<div class="move-target"><button type="button" data-target-open aria-haspopup="dialog">${value}</button>
        <span class="move-open" aria-hidden="true">›</span>
        ${v ? `<button type="button" data-target-clear aria-label="${label} 선택 해제">×</button>` : ''}</div>`;
    };
    const slotHtml = (r, i) => {
      const first = assetById(r.picked[0]), n = r.picked.length;
      const invalid = r.invalid || n>r.count;
      const check = !invalid && n===r.count ? '<span class="tpl-selection-complete" role="img" aria-label="선택 완료">✓</span>' : '';
      const value = first ? esc(first.product+' · '+first.assetNo) : n ? esc(r.product) : '';
      const stepper = `<div class="tpl-stepper"><button type="button" data-dec="${i}" aria-label="필요 개수 줄이기" ${r.count<=1?'disabled':''}>−</button><span>${r.count}</span><button type="button" data-inc="${i}" aria-label="필요 개수 늘리기" ${totalNeeded()>=MAX_ITEMS?'disabled':''}>＋</button></div>`;
      return `<div class="tpl-assignment-slot ${r.base?'tpl-base':'tpl-linked'}">
        ${r.base ? `<div class="tpl-count-header"><span>기준 자산</span> 1 ${check} · 연결 자산 ${totalNeeded()}</div>` : ''}
        <div class="tpl-assignment-slot-head">
          <div><div class="tpl-slot-category">${esc(r.group)} › ${esc(r.sub)}</div><b class="tpl-slot-product">${esc(r.product)}</b></div>
          ${r.base ? "" : `<button type="button" class="tpl-x" data-row-del="${i}" aria-label="연결 자산 제외">${CLOSE_ICON}</button>`}
        </div>
        <div class="tpl-row-controls">
          <div class="tpl-asset-select-wrap"${curTarget() ? "" : ' data-tip="배정 대상을 먼저 선택해주세요." tabindex="0"'}>
            <div class="link-search-field"><input type="text" class="picker-search${invalid ? " tpl-selection-error" : ""}" aria-invalid="${!!invalid}" readonly placeholder="선택" title="${value}" aria-label="${esc(r.product)} 자산 선택" aria-haspopup="dialog" data-row-pick="${i}" value="${value}"${curTarget() ? "" : " disabled"}>
              ${n>1 ? `<span class="link-search-count tpl-selection-count">+${n-1}</span>` : ""}
              <span class="tpl-arrow" aria-hidden="true">›</span>
              ${n ? `<button type="button" class="tpl-field-clear" data-clear-picked="${i}" aria-label="${esc(r.product)} 선택 해제">${CLOSE_ICON}</button>` : ""}
            </div>
          </div>
          ${r.base ? '' : stepper+check}
        </div></div>`;
    };
    const draw = () => {
      const template = D.templates.find(t => t.id === st.tplId);
      const scroll = body.querySelector('.tpl-assignment-assets')?.scrollTop || 0;
      back.querySelector(".modal").classList.toggle("expanded", !!st.tplId);
      body.innerHTML = `<div class="tpl-assignment-columns"><div class="tpl-assignment-form">
        <div class="tpl-group"><strong>자산 그룹</strong><div class="link-search-field"><input type="text" class="picker-search" readonly placeholder="선택" aria-label="자산 그룹 선택" aria-haspopup="dialog" data-template-open value="${esc(template?.name || "")}"><span class="tpl-arrow" aria-hidden="true">›</span>${template ? `<button type="button" class="tpl-field-clear" data-template-clear aria-label="자산 그룹 선택 해제">${CLOSE_ICON}</button>` : ""}</div></div>
        <fieldset class="move-kind"><legend>배정 대상</legend>
          <label><input type="radio" name="ta-kind" value="employee"${st.kind === "employee" ? " checked" : ""}>구성원</label>
          ${st.kind === "employee" ? targetField("employee") : ""}
          <label><input type="radio" name="ta-kind" value="worksite"${st.kind === "worksite" ? " checked" : ""}>근무지</label>
          ${st.kind === "worksite" ? targetField("worksite") : ""}</fieldset>
        ${dateField()}
        </div>${st.rows.length ? `<section class="tpl-assignment-assets" aria-label="자산 그룹 자산 선택">
          ${slotHtml(st.rows[0],0)}
          <div class="tpl-linked-body">
            ${st.rows.length>1?`<div class="tpl-count-header"><span>연결 자산</span> ${totalNeeded()}</div>`:''}
            ${st.rows.slice(1).map((r,i)=>slotHtml(r,i+1)).join("")}
            <button type="button" class="tpl-add-row" data-row-add ${totalNeeded()>=MAX_ITEMS?'disabled':''}>+ 연결 자산 추가</button>
          </div></section>` : ""}</div>`;
      if (st.rows.length) body.querySelector('.tpl-assignment-assets').scrollTop=scroll;
      const date=body.querySelector('[data-assignment-date]');
      date.setAttribute('data-date','');
      date.value=st.date;
      body.querySelector('[data-assignment-calendar]').value=validDate(st.date)||'';
      body.querySelector('.move-date').insertAdjacentHTML('beforeend','<p class="field-help">새로 배정하는 자산에만 적용됩니다.</p>');
      bindDate(body,()=>{ st.date=date.value; st.dateError=false; refresh(); });
      const error=body.querySelector('[data-date-err]');
      const syncError=()=>{
        const invalid=!!st.dateError && (!complete() || anyNew());
        error.hidden=!invalid;
        date.classList.toggle('has-err',invalid);
        date.setAttribute('aria-invalid',String(invalid));
      };
      date.addEventListener('blur',()=>{st.dateError=!!st.date && !validDate(st.date);syncError();});
      syncError();
      body.querySelectorAll('[name="ta-kind"]').forEach(r => r.onchange = () => { st.kind = r.value, clearPicked(), draw(); });
      body.querySelectorAll("[data-target-open]").forEach(el => el.onclick = e => {
        if (e.target.closest("[data-target-clear]")) return;
        openTargetPicker(st.kind, st.target[st.kind], st.target[st.kind + "Id"], (v, id, code) => {
          if (st.kind === "worksite") st.target.worksiteCode = code;
          const before = targetKey(curTarget());
          st.target[st.kind] = v;
          st.target[st.kind + "Id"] = id;
          if (targetKey(curTarget()) !== before) clearPicked();
          draw();
        });
      });
      body.querySelector("[data-target-clear]")?.addEventListener("click", () => { st.target[st.kind] = null; st.target[st.kind + "Id"] = null; clearPicked(); draw(); });
      const openTemplates = () => openTemplatePicker(st.tplId, id => { if (id !== st.tplId) { st.tplId = id; loadTemplate(); } draw(); });
      const templateField = body.querySelector("[data-template-open]");
      templateField.onclick = openTemplates;
      templateField.onkeydown = e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); openTemplates(); } };
      body.querySelector("[data-template-clear]")?.addEventListener("click", () => { st.tplId = ""; loadTemplate(); draw(); });

      body.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => { const r = st.rows[+b.dataset.dec]; r.count--, draw(); });
      body.querySelectorAll("[data-inc]").forEach(b => b.onclick = () => { const others = st.rows.filter(x => !x.base).reduce((n, x) => n + x.count, 0); others < MAX_ITEMS && st.rows[+b.dataset.inc].count++, draw(); });
      body.querySelectorAll("[data-row-del]").forEach(b => b.onclick = () => { st.rows.splice(+b.dataset.rowDel, 1), draw(); });
      body.querySelectorAll("[data-clear-picked]").forEach(b => b.onclick = () => { applyRow(st.rows[+b.dataset.clearPicked],[]); draw(); });
      body.querySelectorAll("[data-row-pick]").forEach(field => {
        const open = () => { if (curTarget()) openPicker(st.rows[+field.dataset.rowPick]); };
        field.onclick = open;
        field.onkeydown = e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); open(); } };
      });
      body.querySelector("[data-row-add]")?.addEventListener("click", openRowAdd);
      refresh();
    };
    const refresh = () => { save.disabled = !ready(); };
    function openPicker(row) {
      if (!curTarget()) return;
      if (row.count >= 2 || row.picked.length > row.count) {
        const allowed = new Set(candidates(row).map(a => a.id));
        const picker = window.AssetPicker.open({
          initial: row.picked.filter(id=>allowed.has(id)).map(assetById),
          maxSelection: row.count,
          candidateFilter: a => allowed.has(a.id),
          showCategory: false,
          assignmentBadge: a => ({label: isNew(a) ? "새로 배정" : "배정 중", className: isNew(a) ? "stock" : "assigned"}),
          onApply: assets => { applyRow(row,assets.map(a => a.id)); draw(); }
        });
        picker.style.zIndex = 360;
        return;
      }
      let picked = row.picked[0] || "", q = "";
      const pb = modal(`<h3>자산 선택</h3><div class="body" style="display:flex;flex-direction:column;max-height:60vh"><p class="link-target">${esc(row.group)} › ${esc(row.sub)} · <b>${esc(row.product)}</b></p><input type="text" class="picker-search" placeholder="고유관리번호" data-q><div class="link-list" data-pl style="flex:1;min-height:0;overflow-y:auto;margin-top:8px"></div></div><div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok disabled>적용</button></div>`, "", 360);
      pb.classList.add("assignment-action");
      pb.querySelector(".modal").classList.add("tpl-single");
      pb.querySelector('[data-pl]').addEventListener('error',e=>{if(e.target.matches('.thumb img')) e.target.remove();},true);
      const drawP = () => {
        const all = candidates(row), list = all.filter(a => !q || String(a.assetNo).toLowerCase().includes(q));
        pb.querySelector("[data-pl]").innerHTML = !all.length ? '<p class="muted">선택할 수 있는 자산이 없습니다.</p>' : !list.length ? '<p class="muted">결과가 없습니다.</p>' : list.map(a => `<label class="link-cand"><input type="radio" name="template-single-asset" data-p="${a.id}"${picked === a.id ? " checked" : ""}>${window.AssetPicker.thumb(a)}<span class="link-row-main"><span class="link-row-name">${esc(a.product)}</span><span class="link-row-no">${esc(a.assetNo)}</span></span><span class="badge ${isNew(a) ? "stock" : "assigned"}">${isNew(a) ? "새로 배정" : "배정 중"}</span></label>`).join("");
        pb.querySelectorAll("[data-p]").forEach(r => r.onchange = () => { picked = r.dataset.p; pb.querySelector("[data-ok]").disabled = false; });
        pb.querySelector("[data-ok]").disabled = !all.some(a => a.id === picked);
      };
      pb.querySelector("[data-q]").oninput = e => { q = e.target.value.trim().toLowerCase(); drawP(); };
      pb.querySelector("[data-no]").onclick = () => pb.remove();
      pb.querySelector("[data-ok]").onclick = () => { if (!picked) return; applyRow(row,[picked]); pb.remove(); draw(); };
      drawP();
      window.DashboardCases?.attach(pb,{reference:'Web13 · 1-4-4번',handlesSearch:true,cases:[
        ['group-single-all','전체 후보','1-4-4번',()=>{q="";pb.querySelector("[data-q]").value="";drawP();}],
        ['group-single-empty','검색 결과 없음','1-4-4번',()=>{q="no-result";pb.querySelector("[data-q]").value=q;drawP();}]
      ]});
    }
    function openRowAdd() {
      if (totalNeeded() >= MAX_ITEMS) return;
      const nr = { group: "", sub: "", product: "", count: 1, picked: [] };
      const pb = modal(`<h3>연결 자산 추가</h3><div class="body" data-ra></div><div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok disabled>추가</button></div>`, "tpl-modal tpl-row-add", 360);
      const dup = () => !!nr.product && st.rows.some(r => itemKey(r) === itemKey(nr));
      const canAdd = () => totalNeeded()<MAX_ITEMS && nr.productId && validProduct(nr) && allowedCategory(categoryOf(nr)) && !dup();
      const drawR = () => {
        pb.querySelector("[data-ra]").innerHTML = `<div class="tpl-editor-fields">
          <div class="tpl-editor-field"><label>소분류</label>${categoryFieldHtml(nr, 'data-c aria-label="소분류 선택"', "선택")}</div>
          <div class="tpl-editor-field"><label for="tpl-row-product">품목명</label>${productFieldHtml(nr, 'data-p id="tpl-row-product" aria-label="품목명"')}<p class="field-err" data-err hidden></p></div>
        </div>`;
        pb.querySelector("[data-c]").onclick = () => pickCategory(nr, drawR, D.categories.filter(allowedCategory));
        wireProductInput(pb.querySelector("[data-p]"), nr, drawR, refreshR);
        refreshR();
      };
      const refreshR = () => {
        const err = pb.querySelector("[data-err]"), msg = dup() ? "같은 품목이 이미 있습니다." : "";
        err.textContent = msg, err.hidden = !msg, pb.querySelector("[data-ok]").disabled = !canAdd();
      };
      pb.querySelector("[data-no]").onclick = () => pb.remove();
      pb.querySelector("[data-ok]").onclick = () => {
        if (!canAdd()) return refreshR();
        delete nr._text;
        st.rows.push(nr);
        pb.remove();
        draw();
        body.querySelector('[data-row-pick="'+(st.rows.length-1)+'"]').scrollIntoView({block:'nearest'}); };
      drawR();
      window.DashboardCases?.attach(pb,{reference:'Web13 · 1-5번',cases:[
        ['extra-search','품목 검색 · 이름 일치, 선택 전','1-5번',()=>previewProductSearch(nr, pb, '[data-p]', drawR, false, p=>allowedCategory(categoryOf(p)))],
        ['extra-search-empty','품목 검색 결과 없음','1-5번',()=>previewProductSearch(nr, pb, '[data-p]', drawR, true, p=>allowedCategory(categoryOf(p)))],
        ['extra-duplicate','기존 품목 중복','1-5번',()=>{Object.assign(nr,{group:st.rows[0].group,sub:st.rows[0].sub,product:st.rows[0].product,productId:st.rows[0].productId,_text:undefined});drawR();}],
        ['extra-reset','연결 자산 추가 초기 상태','1-5번',()=>{Object.assign(nr,{group:"",sub:"",product:"",productId:null,_text:undefined});drawR();}]
      ]});
    }
    back.querySelector("[data-cancel]").onclick = () => {
      // Web13 1-6. 그룹이나 대상을 고르기 전에도 배정일을 작성할 수 있다.
      const date = body.querySelector("[data-date]");
      const hasDraft = st.tplId || st.kind || st.target.employee || st.target.worksite ||
        allPicked().length || date.value || date.validity.badInput;
      if (hasDraft) window.confirmAssetExit("create", () => back.remove());
      else back.remove();
    };
    // 검증·변경·복구를 분리한다. 자산 한 건이라도 실패하면 이번에 추가한 연결만 되돌린다.
    function commitGroup(target, assets, additions, simulateError) {
      const record = target.type === 'employee'
        ? {employee:target.value,employeeId:window.TargetPicker.idFor(target.value,target.employeeId),worksite:null}
        : {worksite:target.value,worksiteId:window.TargetPicker.worksiteIdFor(target.value,target.worksiteId),employee:null};
      record.since = validDate(st.date);
      const base = assets[0], fresh = assets.filter(isNew);
      const snapshot = assets.map(a=>[a,a.status,a.assignments,a._activityLog,a.updatedAt]);
      const stamp = today+' '+new Date().toTimeString().slice(0,8);
      const linkLog = (a,other) => {
        const previous = a._activityLog || [
          ...(a.assignments||[]).map(t=>({d:t.since+' 09:00',script:'배정 관리: 신규 배정',target:{...t},after:window.fmtDate(t.since)})),
          {d:(a.createdAt||a.purchaseDate||'2024-01-01')+' 09:00',script:'자산 등록'}
        ];
        a._activityLog = [{d:stamp,who:'dana',script:'자산 연결: 연결',before:'',after:other.product+' · '+other.assetNo},...previous];
        a.updatedAt = stamp;
      };
      try {
        if (fresh.length) window.AssetAssignment.assignBatch(fresh,record);
        for (const a of additions) {
          if (!window.AssetLinks.add(base,a)) throw Error('ASSET_CHANGED');
          linkLog(base,a);
          linkLog(a,base);
        }
        if (simulateError) throw Error('SYSTEM');
      } catch (err) {
        additions.forEach(a=>window.AssetLinks.remove(base,a));
        for (const [a,status,assignments,log,updated] of snapshot) {
          a.status=status;
          for(const [k,v] of Object.entries({assignments,_activityLog:log,updatedAt:updated}))
            if (v===undefined) delete a[k]; else a[k]=v;
        }
        throw err;
      }
    }
    save.onclick = () => {
      const target = curTarget();
      if (!target || !complete()) return;
      const planned = trial;
      trial = '';
      const changed = "설정이 변경되었습니다. 잠시 후 다시 시도해주세요.";
      const picked = chosenAssets(), tpl=D.templates.find(t=>t.id===st.tplId);
      const validTarget = target.type === 'employee'
        ? window.TargetPicker.available(target.value,target.employeeId) && window.TargetPicker.getMember(window.TargetPicker.idFor(target.value,target.employeeId))?.name===target.value
        : window.TargetPicker.worksiteAvailable(target.value,target.worksiteId,WS_CODE);
      const denied = r => categoryOf(r) && !allowedCategory(categoryOf(r));
      const permissionLost = st.rows.some(denied) || (tpl && [tpl.base,...tpl.items].some(denied)) ||
        picked.some(a=>a && !a.deleted_at && a.status!=='disposed' && (!window.AssetAccess.canView(a)||!window.AssetAccess.canState(a)));
      if (planned==='permission' || !validTarget || permissionLost) {
        back.remove();
        onDone?.();
        return toast(changed);
      }
      function showInvalid(rows) {
        rows.forEach(r=>r.invalid=true);
        draw();
        body.querySelector('.tpl-selection-error')?.scrollIntoView({block:'nearest'});
        toast(changed);
      }
      const invalid = st.rows.filter(r=>!validProduct(r) || r.picked.some(id=>{
        const a=assetById(id);
        return !a || a.deleted_at || a.status==='disposed' || !sameCategory(a,r) || a.product!==r.product ||
          (r.productId && a.productId!==r.productId) ||
          (isNew(a) ? !window.AssetPicker.eligible(a) : assetTargetKey(a)!==targetKey(target));
      }));
      if (planned==='changed') invalid.push(st.rows[0]);
      if (invalid.length) return showInvalid(invalid);
      if (new Set(allPicked()).size!==picked.length || totalNeeded()>MAX_ITEMS) return showInvalid(st.rows);
      const [base,...peers] = picked, links=window.AssetLinks;
      const additions=peers.filter(a=>!links.linked(base.id,a.id));
      if (links.count(base.id)+additions.length>links.MAX) return showInvalid([st.rows[0]]);
      const full=additions.filter(a=>links.count(a.id)>=links.MAX);
      if (full.length) return showInvalid(st.rows.filter(r=>full.some(a=>r.picked.includes(a.id))));
      if (!ready()) { draw(); return toast(changed); }
      try {
        commitGroup(target,picked,additions,planned==='system');
      } catch (err) {
        if (err.message==='ASSET_CHANGED') return showInvalid(st.rows);
        return toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
      }
      back.remove();
      toast("저장되었습니다.");
      onDone?.();
    };
    if (qaDemo) {
      const t=usableTemplates().slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'))[0];
      if(t){st.kind='employee';st.target.employee='김민수';st.tplId=t.id;loadTemplate();st.rows.forEach(row=>row.picked=candidates(row).slice(0,row.count).map(a=>a.id));}
    }

    if(window.DashboardCases){
      const initial=emptyDraft();
      const fixture=key=>{
        trial="";
        Object.assign(st,JSON.parse(JSON.stringify(initial)),{dateError:false});
        if(key!=='initial'){
          const tpl=usableTemplates().slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'))[0];
          if(tpl){st.tplId=tpl.id;loadTemplate();}
          if(key!=='template'){st.kind='employee';st.target.employee='김민수';}
          if(['selected','over','changed','system','permission','ready'].includes(key)){st.rows.forEach(row=>row.picked=candidates(row).slice(0,row.count).map(a=>a.id));}
          if (['changed','system','permission','ready'].includes(key)) {
            st.date=today.replace(/-/g,'.');
            trial=key;
          }
          if (key==='unchanged') {
            // 이미 연결된 한 쌍으로 이번 구성만 바꾼다. 저장 데이터는 건드리지 않는다.
            const base=candidates(st.rows[0]).find(a=>!isNew(a) && window.AssetLinks.view(a).visible.some(b=>window.AssetAccess.canState(b)));
            const peer=base && window.AssetLinks.view(base).visible.find(b=>window.AssetAccess.canState(b) && assetTargetKey(b)===assetTargetKey(base));
            if (peer) st.rows=[base,peer].map((a,i)=>({base:i===0,group:a.group,sub:a.sub,product:a.product,productId:a.productId,count:1,picked:[a.id]}));
          }
          if(key==='over'&&st.rows[1]){
            const row=st.rows[1],original=D.assets.find(a=>row.productId?a.productId===row.productId:a.product===row.product);
            if(original){const a={...JSON.parse(JSON.stringify(original)),id:'DESIGN-COUNT-OVER',assetNo:'DESIGN-COUNT-OVER',assignments:[],status:'stock'};D.assets.splice(D.assets.findIndex(a=>a.id==='DESIGN-COUNT-OVER')<0?D.assets.length:D.assets.findIndex(a=>a.id==='DESIGN-COUNT-OVER'),1,a);row.picked=[original.id,a.id];row.count=1;}
          }
        }
        draw();
      };
      window.DashboardCases.attach(back,{reference:'Web13',reset:()=>fixture('initial'),cases:[
        ['initial','자산 그룹 미선택','1번',()=>fixture('initial')],
        ['date-only','배정일만 입력 · 취소 시 이탈 확인','1-6번 / Case 1-6-2',()=>{
          trial=''; Object.assign(st, emptyDraft(), {date:today.replace(/-/g,'.')});
          draw();
        }],
        ['kind-only','대상 종류만 선택 · 취소 시 이탈 확인','1-6번 / Case 1-6-2',()=>{
          trial=''; Object.assign(st, emptyDraft(), {kind:'worksite'});
          draw();
        }],
        ['template','자산 그룹 선택·대상 미선택','1번',()=>fixture('template')],['target','대상 선택·자산 선택 활성','1번',()=>fixture('target')],['selected','자산 선택·배정일 미입력','1번',()=>fixture('selected')],['over','선택 자산이 필요 개수 초과·필드 오류','1-4-2번',()=>fixture('over')],
        ['unchanged','기존 배정·연결만 선택 · 저장 불가','1-7번',()=>fixture('unchanged')],
        ['ready','입력 완료 · 저장 가능','1-7-1번',()=>fixture('ready')],
        ['changed','저장 시 자산 변경 · 행 오류','1-7-2번',()=>fixture('changed')],
        ['permission','저장 시 권한 상실','1-7-3번',()=>fixture('permission')],
        ['system','저장 실패 · 재시도','1-7-4번',()=>fixture('system')]
      ]});
    }
    draw();
  }
  window.AssetTemplates = { openTemplateManager, openTemplateAssign, usableTemplates };
})();
