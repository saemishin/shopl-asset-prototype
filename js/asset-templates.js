// 자산 그룹 관리(Web_dc_25)와 자산 배정(Web_dc_13). 연결 기준은 Policy_15, 저장소는 window.AssetLinks.
(() => {
  const D = window.DATA;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MAX_ITEMS = 50;
  const WS_CODE = { 강남점: "GN-01", 판교점: "PG-01", 본사: "HQ-01", 역삼점: "YS-01" };
  const AVATAR_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7"];
  const MEMBERS = [{
      name: "김민수",
      team: "개발팀",
      empNo: "2021001",
      phone: "010-2001-1234",
      grade: "Lv.3"
    }, {
      name: "이서연",
      team: "디자인팀",
      empNo: "2021015",
      phone: "010-3412-5678",
      grade: "Lv.2"
    }, {
      name: "박지훈",
      team: "영업팀",
      empNo: "2020032",
      phone: "010-8823-9910",
      grade: "Lv.4"
    }, {
      name: "정우성",
      team: "CS팀",
      empNo: "2022041",
      phone: "010-5567-2231",
      grade: "Lv.1"
    }, {
      name: "김철수",
      team: "운영팀",
      empNo: "2019008",
      phone: "010-9012-4456",
      grade: "Lv.5"
    }, {
      name: "최유진",
      team: "개발팀",
      empNo: "2023019",
      phone: "010-6634-8821",
      grade: "Lv.1"
    }, {
      name: "한소희",
      team: "디자인팀",
      empNo: "2022055",
      phone: "010-4478-2093",
      grade: "Lv.2"
    }, {
      name: "장민호",
      team: "국내영업",
      empNo: "2020018",
      phone: "010-2345-6712",
      grade: "Lv.3"
    }, {
      name: "오세훈",
      team: "운영팀",
      empNo: "2018014",
      phone: "010-7712-3345",
      grade: "Lv.4"
    }, {
      name: "배수지",
      team: "CS팀",
      empNo: "2021028",
      phone: "010-3356-7789",
      grade: "Lv.2"
    }, {
      name: "윤재현",
      team: "해외영업",
      empNo: "2019033",
      phone: "010-4467-8890",
      grade: "Lv.5"
    }, {
      name: "임하늘",
      team: "개발팀",
      empNo: "2022009",
      phone: "010-5578-9901",
      grade: "Lv.1"
    }];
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
  const productsOf = (sub,group) => window.AssetProducts.all().filter(p=>p.sub===sub&&(!group||p.group===group)).map(p=>p.name).sort((p,q)=>p.localeCompare(q,"ko"));
  const totalOf = t => 1 + t.items.reduce((n, x) => n + (+x.count || 0), 0);
  const itemKey = x => x.sub + "\u0000" + x.product;
  const thumbOf = a => {
    const ph = window.assetPhotos(a);
    return ph.length ? `<span class="thumb" style="background:${ph[a._primary || 0].color}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg></span>` : '<span class="thumb empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-4 4 3 4-4 5 4"/></svg></span>';
  };

  // ── 공통 입력: 분류 선택 Modal(Web_dc_13 15번) · 품목명 제안 Input · 대상 선택 Modal(Web_dc_23 5번) ──
  function categoryFieldHtml(x, attr, placeholder = "소분류 선택") {
    return x.sub ? `<button type="button" class="perm-target-btn tpl-cat" ${attr}><span>${esc(x.group)} › ${esc(x.sub)}</span><span class="chev">›</span></button>` : `<button type="button" class="perm-target-btn tpl-cat" ${attr}><span class="muted">${esc(placeholder)}</span><span class="chev">›</span></button>`;
  }
  function pickCategory(x, onDone) {
    window.openAssetCategoryPickModal(D.categories, x.sub ? `${x.group}|${x.sub}` : null, v => {
      const [group, sub] = String(v).split("|");
      (sub !== x.sub || group !== x.group) && (x.product = "", x.productId = null, x._text = ""), x.group = group, x.sub = sub, onDone();
    });
    const backs = document.querySelectorAll(".modal-back");
    backs.length && (backs[backs.length - 1].style.zIndex = 390);
  }
  function productFieldHtml(x, attr, placeholder) {
    return `<div class="tpl-prod"><input type="text" maxlength="50" placeholder="${esc(placeholder ?? (x.sub ? "품목명 입력" : "소분류를 먼저 선택"))}" value="${esc(x._text ?? x.product)}" ${attr}${x.sub ? "" : " disabled"}></div>`;
  }
  function wireProductInput(input, x, onPick, onType) {
    let menu = null;
    const close = () => { menu && (menu.remove(), menu = null); };
    const open = () => {
      close();
      const q = input.value.trim().toLowerCase(), list = productsOf(x.sub,x.group).filter(p => !q || p.toLowerCase().includes(q));
      menu = document.createElement("div");
      menu.className = "dropdown-menu tpl-prod-menu";
      menu.innerHTML = list.length ? list.map(p => `<button type="button" data-prod="${esc(p)}">${esc(p)}</button>`).join("") : '<p class="muted" style="padding:8px 12px;margin:0">등록된 품목이 없습니다.</p>';
      const r = input.getBoundingClientRect();
      menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${r.left}px;width:${r.width}px;max-height:220px;overflow-y:auto;z-index:400`;
      document.body.appendChild(menu);
      menu.querySelectorAll("[data-prod]").forEach(b => b.onmousedown = e => { e.preventDefault(), x.product = b.dataset.prod, x.productId = window.AssetProducts.all().find(p=>p.group===x.group&&p.sub===x.sub&&p.name===x.product)?.id, x._text = undefined, close(), onPick(); });
    };
    input.addEventListener("focus", open);
    input.addEventListener("input", () => { x._text = input.value, x.product = productsOf(x.sub,x.group).includes(input.value.trim()) ? input.value.trim() : "", x.productId = window.AssetProducts.all().find(p=>p.group===x.group&&p.sub===x.sub&&p.name===x.product)?.id || null, open(), onType(); });
    input.addEventListener("blur", () => setTimeout(close, 120));
  }
  function openTargetPicker(kind, initial, onApply) {
    window.TargetPicker.open({ kind, members: MEMBERS.map(m => ({ ...m, color: avatarColor(m.name) })), worksites: WS_CODE, initial, onApply });
  }

  // 새25 관리와 새13 선택에서 같은 자산 그룹 구성을 표시한다.
  const templateSummaryHtml = t => `<div class="tpl-card-main"><b>${esc(t.name)}</b><span class="muted">전체 ${totalOf(t)}개</span><div class="tpl-card-items">${[t.base, ...t.items].map((x, i) => `<span class="tpl-chip${i ? "" : " base"}"><span class="tpl-chip-role">${i ? "연결 자산" : "기준"}</span><span class="tpl-chip-divider" aria-hidden="true">│</span><span class="tpl-chip-value">${esc(x.product)}${i ? `(${x.count}개)` : ""}</span></span>`).join("")}</div></div>`;
  // 정적 목업의 시드 데이터를 20개씩 표시한다. 운영에서는 같은 경계로 다음 목록을 요청한다.
  function mountTemplatePages(scrollRoot, listEl, templates, cardHtml, onAppend = () => {}) {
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
    if (templates.length) append();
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
      t => `<label class="tpl-card tpl-select-card${t.id === selected ? " selected" : ""}"><input type="radio" name="template-pick" data-template-id="${esc(t.id)}"${t.id === selected ? " checked" : ""}>${templateSummaryHtml(t)}</label>`);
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
    const valid = () => { const e = errors(); return draft.name.trim() && !e.dup && !e.over && !e.dupKeys.size && window.AssetProducts.rowExists(draft.base) && draft.items.length && draft.items.every(x => window.AssetProducts.rowExists(x) && +x.count >= 1); };
    const changed = () => tpl ? JSON.stringify({ name: draft.name, base: pick(draft.base), items: draft.items.map(pick) }) !== original : !!(draft.name.trim() || draft.base.sub || draft.items.length > 1 || draft.items.some(x => x.sub || x.product || x._text?.trim() || +x.count !== 1));
    const rowErr = x => {
      const e = errors();
      if (x._text && !x.product || x.product && !window.AssetProducts.rowExists(x)) return "등록된 품목에서 선택해주세요.";
      if (x.product && e.dupKeys.has(itemKey(x))) return "같은 품목이 이미 있습니다.";
      return "";
    };
    const rowHtml = (x, i) => `<div class="tpl-item tpl-editor-asset${i < 0 ? " base" : ""}">
        <div class="tpl-item-fields tpl-editor-fields">
          <div class="tpl-editor-field">${categoryFieldHtml(x, `data-cat="${i}" aria-label="소분류 선택"`, "선택")}</div>
          <div class="tpl-editor-field">${productFieldHtml(x, `data-prod="${i}" aria-label="품목명"`, "입력")}<p class="field-err" data-row-err="${i}"${rowErr(x) ? "" : " hidden"}>${rowErr(x)}</p></div>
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
    back.querySelector("[data-cancel]").onclick = () => changed() ? (tpl ? confirmBox("수정을 취소하시겠습니까?", "취소할 경우 수정한 내용이 저장되지 않습니다.", () => back.remove()) : confirmBox("취소하시겠습니까?", "취소 시 편집한 내용이 저장되지 않습니다.", () => back.remove())) : back.remove();
    save.onclick = () => {
      if (!valid()) return;
      const data = { name: draft.name.trim(), base: pick(draft.base), items: draft.items.map(x => ({ ...pick(x), count: +x.count })) };
      tpl ? Object.assign(tpl, data) : D.templates.push({ id: "T" + Date.now(), ...data });
      back.remove(), toast("저장되었습니다."), onSaved();
    };

    if(window.DashboardCases){const seed=JSON.parse(JSON.stringify(draft));const reset=()=>{Object.assign(draft,JSON.parse(JSON.stringify(seed)));draw();};window.DashboardCases.attach(back,{reference:'Web25',reset,cases:[
      ['editor-first','기본 연결 자산 1개·삭제 비활성','3번',()=>{draft.items=[{group:'',sub:'',product:'',count:1}];draw();}],
      ['editor-max','연결할 자산 합계 50개·추가 비활성','3번',()=>{draft.items=[{...(draft.items[0]||{}),count:50}];draw();}],
      ['editor-duplicate','기준·연결 품목 중복','3번',()=>{const t=D.templates[0];if(t){draft.base={...t.base};draft.items=[{...t.base,count:1}];draw();}}]
    ]});}
    draw();
  }

  // ── Web_dc_13 자산 그룹으로 배정 ──
  const targetKey = t => t ? (t.type === "employee" ? "e:" : "w:") + t.value : null;
  const assetTargetKey = a => { const r = (a.assignments || [])[0]; return r ? (r.employee ? "e:" + r.employee : "w:" + r.worksite) : null; };
  function usableTemplates() {
    const available=D.templates.filter(t=>[t.base,...t.items].every(row=>window.AssetProducts.rowExists(row)));
    if (window.hasPrototypeAssetManagePermission()) return available;
    const ok = sub => D.assets.some(a => a.sub === sub && window.AssetAccess.canState(a));
    return available.filter(t => [t.base, ...t.items].every(x => ok(x.sub)));
  }
  function openTemplateAssign(onDone, qaDemo = false) {
    const today = "2026-09-04"; // 프로토타입 기준일(다른 화면의 TODAY와 같음)
    const st = { kind: "", target: { employee: null, worksite: null }, tplId: "", date: "", rows: [] };
    const back = modal(`<h3>자산 그룹으로 배정</h3><div class="body tpl-edit-body" data-ta></div><div class="foot"><button class="btn" data-cancel>취소</button><button class="btn primary" data-save disabled>저장</button></div>`, "tpl-modal wide tpl-assignment");
    const body = back.querySelector("[data-ta]"), save = back.querySelector("[data-save]");
    const curTarget = () => st.kind && st.target[st.kind] ? { type: st.kind, value: st.target[st.kind] } : null;
    const assetById = id => D.assets.find(a => a.id === id);
    const allPicked = () => st.rows.flatMap(r => r.picked);
    const isNew = a => !assetTargetKey(a);
    const candidates = row => D.assets.filter(a => !a.deleted_at && a.status !== "disposed" && a.group === row.group && a.sub === row.sub && (row.productId ? a.productId === row.productId : a.product === row.product) && window.AssetAccess.canView(a) && window.AssetAccess.canState(a) && (isNew(a) ? a.status === "stock" : assetTargetKey(a) === targetKey(curTarget())) && !st.rows.some(other => other !== row && other.picked.includes(a.id))).sort((p, q) => String(p.assetNo).localeCompare(String(q.assetNo)));
    const anyNew = () => allPicked().some(id => isNew(assetById(id)));
    const ready = () => curTarget() && st.tplId && st.rows.length > 1 && st.rows.every(r => r.picked.length === r.count) && (!anyNew() || st.date);
    const loadTemplate = () => {
      const t = D.templates.find(x => x.id === st.tplId);
      st.rows = t ? [{ ...t.base, count: 1, base: true, picked: [] }, ...t.items.map(x => ({ ...x, picked: [] }))] : [];
    };
    const clearPicked = () => st.rows.forEach(x => x.picked = []);
    const targetField = k => {
      const v = st.target[k];
      return v ? `<div class="aa-target-selected" data-target-open>${k === "employee" ? `<span class="picker-avatar sm" style="background:${avatarColor(v)}">${v[0]}</span>` : ""}<span class="perm-chip">${esc(v)}</span><button type="button" class="aa-target-x" data-target-clear aria-label="선택 해제">${CLOSE_ICON}</button></div>` : '<button type="button" class="perm-target-btn" data-target-open><span class="muted">선택</span><span class="chev">›</span></button>';
    };
    const slotHtml = (r, i) => {
      const selected = r.picked.map(assetById).filter(Boolean), first = selected[0];
      return `<div class="tpl-slot tpl-assignment-slot${selected.length === r.count ? " full" : ""}">
        <div class="tpl-assignment-slot-head"><span class="tpl-chip${r.base ? " base" : ""}">${r.base ? "기준 자산" : "연결 자산"}</span>
          <div class="tpl-slot-actions tpl-count-actions">${r.base ? '<span class="tpl-count-unit">1개</span>' : `<div class="tpl-stepper"><button type="button" data-dec="${i}" aria-label="필요 개수 줄이기"${r.count <= 1 ? " disabled" : ""}>−</button><span>${r.count}</span><button type="button" data-inc="${i}" aria-label="필요 개수 늘리기"${st.rows.filter(x => !x.base).reduce((n,x) => n+x.count,0) >= MAX_ITEMS ? " disabled" : ""}>＋</button></div><span class="tpl-count-unit">개</span>`}${selected.length === r.count ? '<span class="tpl-selection-complete" role="img" aria-label="선택 완료">✓</span>' : ""}${r.base ? "" : `<button type="button" class="tpl-x" data-row-del="${i}" aria-label="연결 자산 제외">${CLOSE_ICON}</button>`}</div>
        </div>
        <div class="tpl-slot-category">${esc(r.group)} › ${esc(r.sub)}</div><b class="tpl-slot-product">${esc(r.product)}</b>
        <div class="tpl-asset-select-wrap"${curTarget() ? "" : ' data-tip="배정 대상을 먼저 선택해주세요." tabindex="0"'}>
          <div class="link-search-field"><input type="text" class="picker-search${selected.length > r.count ? " tpl-selection-error" : ""}" aria-invalid="${selected.length > r.count}" readonly placeholder="선택" aria-label="${esc(r.product)} 자산 선택" aria-haspopup="dialog" data-row-pick="${i}" value="${first ? esc(first.product + " · " + first.assetNo) : ""}"${curTarget() ? "" : " disabled"}>
          ${selected.length > 1 ? `<span class="link-search-count tpl-selection-count">+${selected.length - 1}</span>` : ""}${selected.length ? `<button type="button" class="tpl-field-clear" data-clear-picked="${i}" aria-label="${esc(r.product)} 선택 해제">${CLOSE_ICON}</button>` : ""}</div>
        </div>
      </div>`;
    };
    const draw = () => {
      const template = D.templates.find(t => t.id === st.tplId);
      back.querySelector(".modal").classList.toggle("expanded", !!st.tplId);
      body.innerHTML = `<div class="tpl-assignment-columns"><div class="tpl-assignment-form">
        <div class="field"><label>자산 그룹</label><div class="link-search-field"><input type="text" class="picker-search" readonly placeholder="선택" aria-label="자산 그룹 선택" aria-haspopup="dialog" data-template-open value="${esc(template?.name || "")}">${template ? `<button type="button" class="tpl-field-clear" data-template-clear aria-label="자산 그룹 선택 해제">${CLOSE_ICON}</button>` : ""}</div></div>
        <div class="field"><label>배정 대상</label>
          <label class="radio-row"><input type="radio" name="ta-kind" value="employee"${st.kind === "employee" ? " checked" : ""}><span>구성원</span></label>
          ${st.kind === "employee" ? `<div class="perm-target-wrap">${targetField("employee")}</div>` : ""}
          <label class="radio-row"><input type="radio" name="ta-kind" value="worksite"${st.kind === "worksite" ? " checked" : ""}><span>근무지</span></label>
          ${st.kind === "worksite" ? `<div class="perm-target-wrap">${targetField("worksite")}</div>` : ""}</div>
        <div class="field"><label>배정일</label><input type="date" data-date value="${st.date}" max="${today}"><p class="field-help">새로 배정하는 자산에만 적용됩니다.</p></div>
        </div>${st.rows.length ? `<section class="tpl-assignment-assets" aria-label="자산 그룹 자산 선택"><p class="tpl-assignment-help">자산 그룹에서 필요한 개수만큼 자산을 선택해주세요.</p>${st.rows.map(slotHtml).join("")}<button type="button" class="tpl-add-row" data-row-add>+ 연결 자산 추가</button></section>` : ""}</div>`;
      body.querySelectorAll('[name="ta-kind"]').forEach(r => r.onchange = () => { st.kind = r.value, clearPicked(), draw(); });
      body.querySelectorAll("[data-target-open]").forEach(el => el.onclick = e => {
        if (e.target.closest("[data-target-clear]")) return;
        openTargetPicker(st.kind, st.target[st.kind], v => { v !== st.target[st.kind] && clearPicked(), st.target[st.kind] = v, draw(); });
      });
      body.querySelector("[data-target-clear]")?.addEventListener("click", () => { st.target[st.kind] = null, clearPicked(), draw(); });
      const openTemplates = () => openTemplatePicker(st.tplId, id => { if (id !== st.tplId) { st.tplId = id; loadTemplate(); } draw(); });
      const templateField = body.querySelector("[data-template-open]");
      templateField.onclick = openTemplates;
      templateField.onkeydown = e => { if (["Enter", " "].includes(e.key)) { e.preventDefault(); openTemplates(); } };
      body.querySelector("[data-template-clear]")?.addEventListener("click", () => { st.tplId = ""; loadTemplate(); draw(); });
      body.querySelector("[data-date]").onchange = e => { st.date = e.target.value, refresh(); };
      body.querySelectorAll("[data-dec]").forEach(b => b.onclick = () => { const r = st.rows[+b.dataset.dec]; r.count--, draw(); });
      body.querySelectorAll("[data-inc]").forEach(b => b.onclick = () => { const others = st.rows.filter(x => !x.base).reduce((n, x) => n + x.count, 0); others < MAX_ITEMS && st.rows[+b.dataset.inc].count++, draw(); });
      body.querySelectorAll("[data-row-del]").forEach(b => b.onclick = () => { st.rows.splice(+b.dataset.rowDel, 1), draw(); });
      body.querySelectorAll("[data-clear-picked]").forEach(b => b.onclick = () => { st.rows[+b.dataset.clearPicked].picked = []; draw(); });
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
          initial: row.picked.map(assetById).filter(Boolean),
          maxSelection: row.count,
          candidateFilter: a => allowed.has(a.id),
          categoryFilter: c => c.group === row.group && c.sub === row.sub,
          assignmentBadge: a => ({label: isNew(a) ? "새로 배정" : "배정 중", className: isNew(a) ? "stock" : "assigned"}),
          onApply: assets => { row.picked = assets.map(a => a.id); draw(); }
        });
        picker.style.zIndex = 360;
        return;
      }
      let picked = row.picked[0] || "", q = "";
      const pb = modal(`<h3>자산 선택</h3><div class="body" style="display:flex;flex-direction:column;max-height:60vh"><p class="link-target">${esc(row.group)} › ${esc(row.sub)} · <b>${esc(row.product)}</b></p><input type="text" class="picker-search" placeholder="고유관리번호" data-q><div class="link-list" data-pl style="flex:1;min-height:0;overflow-y:auto;margin-top:8px"></div></div><div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok disabled>적용</button></div>`, "", 360);
      pb.querySelector(".modal").style.width = "460px";
      const drawP = () => {
        const all = candidates(row), list = all.filter(a => !q || String(a.assetNo).toLowerCase().includes(q));
        pb.querySelector("[data-pl]").innerHTML = !all.length ? '<p class="muted">선택할 수 있는 자산이 없습니다.</p>' : !list.length ? '<p class="muted">결과가 없습니다.</p>' : list.map(a => `<label class="link-cand"><input type="radio" name="template-single-asset" data-p="${a.id}"${picked === a.id ? " checked" : ""}>${thumbOf(a)}<span class="link-row-main"><span class="link-row-name">${esc(a.product)}</span><span class="link-row-no">${esc(a.assetNo)}</span></span><span class="badge ${isNew(a) ? "stock" : "assigned"}">${isNew(a) ? "새로 배정" : "배정 중"}</span></label>`).join("");
        pb.querySelectorAll("[data-p]").forEach(r => r.onchange = () => { picked = r.dataset.p; pb.querySelector("[data-ok]").disabled = false; });
        pb.querySelector("[data-ok]").disabled = !all.some(a => a.id === picked);
      };
      pb.querySelector("[data-q]").oninput = e => { q = e.target.value.trim().toLowerCase(); drawP(); };
      pb.querySelector("[data-no]").onclick = () => pb.remove();
      pb.querySelector("[data-ok]").onclick = () => { if (!picked) return; row.picked = [picked]; pb.remove(); draw(); };
      drawP();
    }
    function openRowAdd() {
      const nr = { group: "", sub: "", product: "", count: 1, picked: [] };
      const pb = modal(`<h3>연결 자산 추가</h3><div class="body" data-ra></div><div class="foot"><button class="btn" data-no>취소</button><button class="btn primary" data-ok disabled>추가</button></div>`, "tpl-modal tpl-row-add", 360);
      const dup = () => !!nr.product && st.rows.some(r => itemKey(r) === itemKey(nr));
      const drawR = () => {
        pb.querySelector("[data-ra]").innerHTML = `<div class="tpl-editor-fields">
          <div class="tpl-editor-field"><label>소분류</label>${categoryFieldHtml(nr, 'data-c aria-label="소분류 선택"', "선택")}</div>
          <div class="tpl-editor-field"><label for="tpl-row-product">품목명</label>${productFieldHtml(nr, 'data-p id="tpl-row-product" aria-label="품목명"', "입력")}<p class="field-err" data-err hidden></p></div>
        </div>`;
        pb.querySelector("[data-c]").onclick = () => pickCategory(nr, drawR);
        wireProductInput(pb.querySelector("[data-p]"), nr, drawR, refreshR);
        refreshR();
      };
      const refreshR = () => {
        const err = pb.querySelector("[data-err]"), msg = nr._text && !nr.product ? "등록된 품목에서 선택해주세요." : dup() ? "같은 품목이 이미 있습니다." : "";
        err.textContent = msg, err.hidden = !msg, pb.querySelector("[data-ok]").disabled = !nr.product || dup();
      };
      pb.querySelector("[data-no]").onclick = () => pb.remove();
      pb.querySelector("[data-ok]").onclick = () => { delete nr._text, st.rows.push(nr), pb.remove(), draw(); };
      drawR();
    }
    back.querySelector("[data-cancel]").onclick = () => st.kind || st.tplId ? confirmBox("취소하시겠습니까?", "취소 시 편집한 내용이 저장되지 않습니다.", () => back.remove()) : back.remove();
    save.onclick = () => {
      if (!ready()) return;
      const target = curTarget(), picked = st.rows.map(r => r.picked.map(assetById));
      // 저장 시점 재검증: 다른 대상 배정·폐기·삭제·연결 상한(Case 7-2)
      const stale = picked.flat().filter(a => a.deleted_at || a.status === "disposed" || (!isNew(a) && assetTargetKey(a) !== targetKey(target)));
      if (stale.length) return toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
      const base = picked[0][0], others = picked.slice(1).flat();
      if (window.AssetLinks.count(base.id) + others.filter(a => !window.AssetLinks.linked(base.id, a.id)).length > window.AssetLinks.MAX) return toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
      const record = target.type === "employee" ? { employee: target.value, worksite: null, since: st.date } : { employee: null, worksite: target.value, since: st.date };
      const log = (a, entry) => a._activityLog && a._activityLog.unshift({ d: new Date().toISOString().slice(0, 16).replace("T", " "), who: "dana", ...entry });
      [base, ...others].forEach(a => {
        if (isNew(a)) a.assignments = [{ ...record }], a.status === "stock" && (a.status = "assigned"), log(a, { script: "배정 관리: 신규 배정", target: record, before: "", after: window.fmtDate(st.date) });
      });
      others.forEach(a => {
        if (window.AssetLinks.add(base, a)) {
          log(base, { script: "자산 연결: 연결", before: "", after: `${a.product} · ${a.assetNo}` });
          log(a, { script: "자산 연결: 연결", before: "", after: `${base.product} · ${base.assetNo}` });
        }
      });
      back.remove(), toast("저장되었습니다."), onDone && onDone();
    };
    if (qaDemo) {
      const t=usableTemplates().slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'))[0];
      if(t){st.kind='employee';st.target.employee='김민수';st.tplId=t.id;loadTemplate();st.rows.forEach(row=>row.picked=candidates(row).slice(0,row.count).map(a=>a.id));}
    }

    if(window.DashboardCases){
      const initial=JSON.parse(JSON.stringify(st));
      const fixture=key=>{
        Object.assign(st,JSON.parse(JSON.stringify(initial)));
        if(key!=='initial'){
          const tpl=usableTemplates().slice().sort((a,b)=>a.name.localeCompare(b.name,'ko'))[0];
          if(tpl){st.tplId=tpl.id;loadTemplate();}
          if(key!=='template'){st.kind='employee';st.target.employee='김민수';}
          if(['selected','over'].includes(key)){st.rows.forEach(row=>row.picked=candidates(row).slice(0,row.count).map(a=>a.id));}
          if(key==='over'&&st.rows[1]){
            const row=st.rows[1],original=D.assets.find(a=>row.productId?a.productId===row.productId:a.product===row.product);
            if(original){const a={...JSON.parse(JSON.stringify(original)),id:'DESIGN-COUNT-OVER',assetNo:'DESIGN-COUNT-OVER',assignments:[],status:'stock'};D.assets.splice(D.assets.findIndex(a=>a.id==='DESIGN-COUNT-OVER')<0?D.assets.length:D.assets.findIndex(a=>a.id==='DESIGN-COUNT-OVER'),1,a);row.picked=[original.id,a.id];row.count=1;}
          }
        }
        draw();
      };
      window.DashboardCases.attach(back,{reference:'Web13',reset:()=>fixture('initial'),cases:[
        ['initial','자산 그룹 미선택','1번',()=>fixture('initial')],['template','자산 그룹 선택·대상 미선택','1번',()=>fixture('template')],['target','대상 선택·자산 선택 활성','1번',()=>fixture('target')],['selected','자산 선택·배정일 미입력','1번',()=>fixture('selected')],['over','선택 자산이 필요 개수 초과·필드 오류','1번',()=>fixture('over')]
      ]});
    }
    draw();
  }
  window.AssetTemplates = { openTemplateManager, openTemplateAssign, usableTemplates };
})();
