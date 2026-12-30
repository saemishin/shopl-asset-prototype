(function () {
  const TODAY = /* @__PURE__ */new Date("2026-09-04"),
    {
      assets
    } = window.DATA,
    STATUS_LABEL = {
      stock: ["배정 가능", "stock"],
      assigned: ["배정 중", "assigned"],
      repair: ["수리/점검 중", "repair"],
      lost: ["분실", "lost"],
      disposed: ["폐기", "disposed"]
    };
  function expiryBadge(d) {
    if (!d) return '<span class="muted">—</span>';
    const days = Math.ceil((new Date(d) - TODAY) / 864e5),
      [t, c] = days < 0 ? ["만료", "exp-over"] : days <= 7 ? ["만료 예정", "exp-soon"] : ["유효", "exp-valid"];
    return `${window.fmtDate(d)} <span class="badge ${c}">${t}</span>`;
  }
  const chips = arr => arr && arr.length ? arr.map(l => `<span class="tag">${l}</span>`).join("") : '<span class="muted">—</span>';
  // 대시보드는 진입 위치와 관계없이 같은 자산 상세를 제공한다.
  function canManageAssets() { return window.hasPrototypeAssetManagePermission(); }
  let historyDir = "desc", detailTab = "current", historyAssetId = null;
  const IC_WS = '<svg class="hi" viewBox="0 0 24 24"><path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9.5 20v-5h5v5"/></svg>',
    IC_EDIT = '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19l-4 1z"/><path d="M13.5 6.5l4 4"/></svg>',
    INFO_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8v.01"/></svg>',
    EMP_GROUP = {
      김민수: "개발팀",
      이서연: "디자인팀",
      박지훈: "영업팀",
      정우성: "CS팀",
      김철수: "운영팀",
      최유진: "개발팀",
      한소희: "디자인팀",
      오세훈: "운영팀"
    },
    WS_CODE = {
      강남점: "GN-01",
      판교점: "PG-01",
      본사: "HQ-01",
      역삼점: "YS-01"
    },
    WS_PHOTO = { 본사: "images/worksite-hq.png" },
    WS_ADDRESS = {
      강남점: "서울특별시 강남구 테헤란로 129",
      판교점: "경기도 성남시 분당구 판교역로 235",
      본사: "서울특별시 중구 을지로 100",
      역삼점: "서울특별시 강남구 역삼로 180"
    },
    CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    AVATAR_COLORS = ["#5b8def", "#8f6ef0", "#eb7f8b", "#3fb37f", "#e0a63c", "#4dabf7"];
  function avatarColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
  }
  const AVATAR_WS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9.5 20v-5h5v5"/></svg>';
  function assignIdentity(x, worksiteVisual = "icon") {
    let worksiteIcon = "";
    if (worksiteVisual === "icon") worksiteIcon = `<span class="acard-avatar ws">${AVATAR_WS_ICON}</span>`;
    if (worksiteVisual === "photo" && Object.hasOwn(WS_PHOTO, x.worksite)) {
      worksiteIcon = `<img class="acard-avatar" src="${window.AssetExtra.esc(WS_PHOTO[x.worksite])}" alt="">`;
    }
    const esc = window.AssetExtra.esc;
    const active = assignmentTargetActive(x);
    if (x.employee) {
      const label = active ? x.employee : "[퇴사] " + window.assetHistoryMaskedName(x.employee);
      const team = window.TargetPicker.getMember(x.employeeId)?.team || EMP_GROUP[x.employee] || "—";
      return `<span class="acard-avatar" aria-hidden="true" style="background:${active ? avatarColor(x.employee) : "#999"}">${esc(x.employee[0])}</span>
        <div><div class="acard-name">${esc(label)}</div><div class="acard-sub">${esc(team)}</div></div>`;
    }
    const code = x.worksiteCode ?? WS_CODE[x.worksite];
    return `${worksiteIcon}<div><div class="acard-name">${active ? "" : "[비활성] "}${esc(x.worksite)}</div><div class="acard-sub">${esc(code || "—")}</div></div>`;
  }
  const photosOf = window.assetPhotos;
  function tsNow() {
    const d = /* @__PURE__ */new Date(),
      p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
  const zipName = a => window.assetDownloadFileName(`${a.assetNo || a.product}_Photos_${tsNow()}.zip`);
  function toast(msg, aboveModal = false) {
    const t = document.createElement("div");
    t.setAttribute("role", "status");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:" + (aboveModal ? 350 : 300), document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  function openStatusConfirmModal(asset, title, note, onConfirm) {
    let simulatedReason;
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <h3>${title}</h3>
        <div class="body"><div class="perm-info-note">${INFO_ICON}<span>${note}</span></div></div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn primary" data-cok>확인</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove(), cb.querySelector("[data-cok]").onclick = () => {
      cb.remove();
      if (canCommit(asset, "state", null, simulatedReason)) onConfirm();
    }, document.body.appendChild(cb);
    window.DashboardCases?.attach(cb, {
      reference: "Web08 · 4번",
      summary: "케이스를 선택한 후 확인을 누르면 저장 직전의 조회 가능 여부를 확인합니다.",
      cases: [
        ["status-deleted", "확인 시 자산 삭제", "Web 공통05 · Case 1-1", () => simulatedReason = "deleted"],
        ["status-view-lost", "확인 시 조회 권한 상실", "Web 공통05 · Case 1-2", () => simulatedReason = "view"]
      ],
      reset: () => simulatedReason = null
    });
  }
  function applyStatusChange(a, script, newStatus, successMessage) {
    const before = STATUS_LABEL[a.status][0];
    a.status = newStatus, logActivity(a, {
      script,
      before,
      after: STATUS_LABEL[a.status][0]
    }), toast(successMessage || `${script.split(": ").pop()}되었습니다.`), render();
  }
  const deriveReturnStatus = a => (a.assignments || []).length > 0 ? "assigned" : "stock";
  function handleRepairStart(a) {
    openStatusConfirmModal(a, "수리/점검을 접수하시겠습니까?", "수리/점검을 접수하면 기존 배정은 유지되고 자산 상태가 수리/점검 중으로 변경됩니다.", () => applyStatusChange(a, "상태 변경: 수리/점검 접수", "repair", "수리/점검이 접수되었습니다."));
  }
  function handleLostReport(a) {
    openStatusConfirmModal(a, "분실 신고하시겠습니까?", "분실 신고 시 기존 배정은 유지된 채 상태만 분실로 변경됩니다.", () => applyStatusChange(a, "상태 변경: 분실 신고", "lost"));
  }
  function handleRepairDone(a) {
    openStatusConfirmModal(a, "수리/점검을 완료하시겠습니까?", "배정 여부에 따라 배정 중 또는 배정 가능 상태로 돌아갑니다.", () => applyStatusChange(a, "상태 변경: 수리/점검 완료", deriveReturnStatus(a), "수리/점검이 완료되었습니다."));
  }
  function handleLostRecover(a) {
    openStatusConfirmModal(a, "분실 회수 처리하시겠습니까?", "배정 여부에 따라 배정 중 또는 배정 가능 상태로 돌아갑니다.", () => applyStatusChange(a, "상태 변경: 분실 회수", deriveReturnStatus(a)));
  }
  function openDisposeModal(a, after = render) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <h3>폐기 처리하시겠습니까?</h3>
        <div class="body">
          <div class="danger-note">${WARN_ICON}<span>기존 배정이 자동으로 종료되고 다른 자산과의 연결도 모두 해제됩니다.</span></div>
          <div class="field" style="margin-top:14px;margin-bottom:0">
            <input type="text" data-del-input placeholder="입력">
          </div>
          <p class="muted" style="margin-top:6px">박스에 DELETE를 입력하면 [확인] 버튼이 활성화됩니다.</p>
        </div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn danger" data-cok disabled>확인</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove();
    const input = cb.querySelector("[data-del-input]"),
      okBtn = cb.querySelector("[data-cok]"),
      confirmed = () => input.value.trim().toUpperCase() === "DELETE";
    input.addEventListener("input", () => {
      okBtn.disabled = !confirmed();
    }), okBtn.onclick = () => {
      if (!confirmed() || !canCommit(a, "manage", () => cb.remove())) return;
      if(!window.hasPrototypeAssetManagePermission()){cb.remove();toast("자산 관리 권한이 없습니다.");return;}
      const before = STATUS_LABEL[a.status][0];
      const recordActivity = window.assetSaveHistory(logActivity);
      a.status = "disposed", a.assignments = [], recordActivity(a, {
        script: "상태 변경: 폐기 처리",
        before,
        after: STATUS_LABEL[a.status][0]
      }), pruneLinks("폐기", recordActivity), cb.remove(), toast("폐기 처리되었습니다."), after();
    }, document.body.appendChild(cb), input.focus();
  }
  const STATUS_ACTION_HANDLERS = {
    // 배정 가능 상태의 상태 변경 메뉴에서 배정 현황의 [배정]과 같은 Modal을 바로 연다.
    "배정": a => openAssignAddModal(a),
    "수리/점검 접수": handleRepairStart,
    "분실 신고": handleLostReport,
    "수리/점검 완료": handleRepairDone,
    "분실 회수": handleLostRecover,
    "폐기 처리": openDisposeModal,
    "폐기 복구": a => window.openAssetRestoreConfirm(a, message => {
      render(), toast(message);
    }, undefined, () => canCommit(a, "manage"))
  };
  function statusDropdown(anchor, items, a) {
    document.querySelectorAll(".dropdown-menu").forEach(m => m.remove());
    const menu = document.createElement("div");
    menu.className = "dropdown-menu", menu.innerHTML = items.map((x, i) => `<button data-i="${i}"${x === "폐기 처리" ? ' class="danger"' : ""}>${x}</button>`).join("");
    const r = anchor.getBoundingClientRect();
    menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${Math.max(8, r.right - 180)}px;min-width:180px`, document.body.appendChild(menu), menu.querySelectorAll("button").forEach(b => b.onclick = () => {
      menu.remove();
      const label = items[+b.dataset.i];
      (STATUS_ACTION_HANDLERS[label] || (() => toast(`"${label}" — 이후 단계에서 정의`)))(a);
    }), setTimeout(() => {
      const close = e => {
        menu.contains(e.target) || (menu.remove(), document.removeEventListener("click", close));
      };
      document.addEventListener("click", close);
    });
  }
  function confirmModal(msg, onOk) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <div class="body" style="padding-top:20px;font-size:13px">${msg}</div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn primary" data-cok>확인</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove(), cb.querySelector("[data-cok]").onclick = () => {
      cb.remove(), onOk();
    }, document.body.appendChild(cb);
  }
  function openMemoQuickEditModal(a) {
    const before = window.AssetMemo.normalize(a.note || "");
    let failOnce = false;
    const overlay = window.AssetMemo.open({
      value: before,
      onSaveError: () => toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.", true),
      onSave: after => {
        if (!canCommit(a, "memo")) return;
        if (failOnce) { failOnce = false; return false; }
        a.note = after, a._noteFormat = "html", logActivity(a, {
          script: "자산 정보 수정: 메모 수정",
          before: before || "",
          after: after || ""
        }), toast("저장되었습니다."), render();
      }
    });
    window.DashboardCases?.attach(overlay, {
      cases: [["memo-save-failure", "다음 저장 1회 실패 · 재시도", "Web 공통08 · 4번 / Web08 · 9번", () => { failOnce = true; }]],
      reset: () => { failOnce = false; }
    });
  }
  const WARN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 9v4M12 16.5h.01M10.3 3.9 2.5 17.5a1.7 1.7 0 0 0 1.47 2.55h16.06a1.7 1.7 0 0 0 1.47-2.55L13.7 3.9a1.7 1.7 0 0 0-2.94 0z"/></svg>';
  function openDeleteAssetModal(a, after) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <h3>자산을 삭제하시겠습니까?</h3>
        <div class="body">
          <div class="danger-note">${WARN_ICON}<span>삭제한 자산은 복구할 수 없으며, 다른 자산과의 연결도 모두 해제됩니다.</span></div>
          <div class="field" style="margin-top:14px;margin-bottom:0">
            <input type="text" data-del-input placeholder="입력">
          </div>
          <p class="muted" style="margin-top:6px">박스에 DELETE를 입력하면 [삭제] 버튼이 활성화됩니다.</p>
        </div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn danger" data-cok disabled>삭제</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove();
    const input = cb.querySelector("[data-del-input]"),
      okBtn = cb.querySelector("[data-cok]"),
      confirmed = () => input.value.trim().toUpperCase() === "DELETE";
    input.addEventListener("input", () => {
      okBtn.disabled = !confirmed();
    }), okBtn.onclick = () => {
      if (!confirmed() || !canCommit(a, "manage", () => cb.remove())) return;
      if (!canManageAssets()) { cb.remove(); toast("자산 관리 권한이 없습니다."); after?.(); return; }
      const deleted = window.archiveDeletedAsset(a, "dana");
      if (after) { cb.remove(); toast("삭제되었습니다."); after(); } else { sessionStorage.setItem("justDeletedAssetRecord", JSON.stringify(deleted)), sessionStorage.setItem("justDeletedAssetId", a.id), sessionStorage.setItem("pendingToast", "삭제되었습니다."), location.href = "assets.html"; }
    }, document.body.appendChild(cb), input.focus();
  }
  const isDetailPage = location.pathname.endsWith("asset-detail.html");
  const currentId = () => new URLSearchParams(location.search).get("id");
  const findAsset = id => assets.find(asset => asset.id === id);
  // Consume the list handoff once. Pasted links and new tabs have no overview entry.
  if (isDetailPage) {
    const pending = sessionStorage.getItem("asset-detail-entry");
    if (pending) {
      sessionStorage.removeItem("asset-detail-entry");
      const entry = JSON.parse(pending);
      if (entry.id === currentId() && entry.from.split("#")[0] === document.referrer && history.length > 1) {
        history.replaceState({...history.state, overviewOrder: entry.order}, "");
      }
    }
  }
  function returnToOverview() {
    if (history.state?.overviewOrder && history.length > 1) history.back();
    else location.replace("assets.html");
  }
  // 검토 패널의 본인 구성원 상세에서 연 예시 한 건에만 적용한다.
  let selfPreview = null;
  function unavailableReason(asset) {
    if (!asset || asset.deleted_at) return "deleted";
    if (window.AssetAccess.canView(asset)) return null;
    if (asset === selfPreview && asset.assignments?.some(r => r.employee === "김민수")) return null;
    // Only the original asset opened from one's own member page has the personal view exception.
    const ref = document.referrer && new URL(document.referrer);
    if (ref && ref.origin === location.origin && ref.pathname.endsWith("/member-detail.html")) {
      const me = ref.searchParams.get("me") || "김민수";
      if (ref.searchParams.get("name") === me && asset.id === initialId &&
          asset.assignments?.some(r => r.employee === me)) return null;
    }
    return "view";
  }
  const initialId = currentId();
  let defaultOrder;
  function navigationOrder(current) {
    // 본인 배정 예외는 상세에만 적용하고 현황 순서에는 포함하지 않는다.
    if (!window.AssetAccess.canView(current)) return [];
    if (history.state?.overviewOrder) return history.state.overviewOrder;
    // Snapshot the visible order once. Access to each destination is checked again before rendering.
    return defaultOrder ??= assets.filter(a => window.AssetAccess.canView(a))
      .sort((a,b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""), "ko") ||
                     String(a.id).localeCompare(String(b.id))).map(a => a.id);
  }
  function visitDetail(id, simulatedReason) {
    document.querySelectorAll(".qty-popover, .qr-popover, .dropdown-menu").forEach(el => el.remove());
    const url = new URL(location.href);
    url.searchParams.set("id", id);
    url.hash = "";
    // Keep one detail entry so both the back arrow and [확인] return to the original list.
    history.replaceState(history.state, "", url);
    render(simulatedReason);
  }
  function showUnavailable(reason, onRefresh) {
    if (document.querySelector("[data-confirm-unavailable]")) return;
    if (!onRefresh) {
      historyObserver?.disconnect();
      document.getElementById("content").replaceChildren();
    }
    const deleted = reason === "deleted";
    const back = document.createElement("div");
    back.className = "modal-back";
    back.innerHTML = `<div class="modal sm" role="dialog" aria-modal="true" aria-describedby="edit-unavailable">
      <div class="body" id="edit-unavailable">${deleted ? "자산을 조회할 수 없습니다." : "설정이 변경되었습니다. 잠시 후 다시 시도해주세요."}</div>
      <div class="foot"><button type="button" class="btn primary" data-confirm-unavailable>확인</button></div>
    </div>`;
    document.body.appendChild(back);
    window.DashboardCases?.attach(back, {title:"조회 불가 안내", reference: "Web 공통05 · Case " + (deleted ? "1-1" : "1-2")});
    const confirm = back.querySelector("[data-confirm-unavailable]");
    back.addEventListener("keydown", event => {
      if (event.key === "Tab" || event.key === "Escape") {
        event.preventDefault();
        confirm.focus();
      }
    });
    confirm.onclick = () => {
      if (onRefresh) { back.remove(); onRefresh(); return; }
      if (currentId()) sessionStorage.setItem("asset-unavailable-return", currentId());
      returnToOverview();
    };
    confirm.focus();
  }
  // A failed lookup takes precedence over action permissions. Never show a second failure toast.
  function canCommit(asset, action, close, simulatedReason) {
    if (!isDetailPage) return true; // Member/worksite row actions use their own refresh rules.
    const latest = findAsset(asset.id);
    const reason = unavailableReason(latest) || simulatedReason;
    if (reason) {
      close?.();
      showUnavailable(reason);
      return false;
    }
    const allowed = action === "state" ? window.AssetAccess.canState(latest)
      : action === "photo" ? window.AssetAccess.canInfo(latest)
      : action === "memo" ? window.AssetAccess.canField(latest, "memo") : true;
    if (latest !== asset || !allowed) {
      close?.();
      toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
      render();
      return false;
    }
    return true;
  }
  function moreDropdown(anchor, items, a) {
    document.querySelectorAll(".dropdown-menu").forEach(m => m.remove());
    const menu = document.createElement("div");
    menu.className = "dropdown-menu", menu.innerHTML = items.map((x, i) => `<button data-i="${i}"${x === "자산 삭제" ? ' class="danger"' : ""}>${x}</button>`).join("");
    const r = anchor.getBoundingClientRect();
    menu.style.cssText = `position:fixed;top:${r.bottom + 4}px;left:${Math.max(8, r.right - 180)}px;min-width:180px`, document.body.appendChild(menu), menu.querySelectorAll("button").forEach(b => b.onclick = () => {
      menu.remove();
      const label = items[+b.dataset.i];
      label === "자산 삭제" ? openDeleteAssetModal(a) : label === "자산 수정" ? window.openAssetAddModal({
        asset: a,
        logActivity: (entry, asset) => logActivity(asset, entry),
        onUnavailable: showUnavailable,
        onRefresh: scenario => {
          // Only the review panel simulates a server-side change in the page's sample data.
          if (scenario === "edit-permission-lost") window.DashboardCases.access("view");
          if (scenario === "edit-disposed") a.status = "disposed";
          render();
        },
        onSaved: () => render()
      }) : toast(`"${label}" — 이후 단계에서 정의`);
    }), setTimeout(() => {
      const close = e => {
        menu.contains(e.target) || (menu.remove(), document.removeEventListener("click", close));
      };
      document.addEventListener("click", close);
    });
  }
  const btn = (label, cls = "btn sm") => `<button class="${cls}" data-act="${label}">${label}</button>`,
    bindActs = scope => scope.querySelectorAll("[data-act]").forEach(b => b.onclick = () => toast(`"${b.dataset.act}" — 이후 단계에서 정의`));
  function qrSampleSvg() {
    const mods = [],
      finder = (ox, oy) => {
        for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) (x === 0 || x === 6 || y === 0 || y === 6 || x >= 2 && x <= 4 && y >= 2 && y <= 4) && mods.push([ox + x, oy + y]);
      };
    finder(0, 0), finder(14, 0), finder(0, 14);
    let seed = 42;
    const rand = () => (seed = seed * 1103515245 + 12345 & 2147483647, seed / 2147483647);
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) !(x < 8 && y < 8 || x >= 13 && y < 8 || x < 8 && y >= 13) && rand() > 0.55 && mods.push([x, y]);
    return `<svg viewBox="0 0 84 84" fill="#1b1d1f"><rect width="84" height="84" fill="#fff"/>${mods.map(([x, y]) => `<rect x="${x * 4}" y="${y * 4}" width="4" height="4"/>`).join("")}</svg>`;
  }
  function labelSheetHtml(a) {
    return `
      <div class="label-sheet">
        <div class="label-qr">${qrSampleSvg()}</div>
        <div class="label-text">
          <div class="label-product">${a.product}</div>
          ${a.assetNo ? `<div class="label-no">${a.assetNo}</div>` : ""}
          <div class="label-cat">${a.group} › ${a.sub}</div>
        </div>
      </div>`;
  }
  function downloadQrLabel(a) {
    const date = new Date();
    const pad = n => String(n).padStart(2, "0");
    const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
    const name = window.assetDownloadFileName(`QR_${a.assetNo || a.id}_${stamp}.png`);
    toast(`"${name}" 다운로드 (프로토타입 — 반영 없음)`);
  }
  function openLabelPreview(a) {
    const back = document.createElement("div");
    back.className = "modal-back qr-preview-back", back.style.zIndex = 350, back.innerHTML = `
      <div class="label-pop" role="dialog" aria-label="라벨 미리보기">
        <h3>라벨 미리보기</h3>
        <button class="label-pop-close" data-close aria-label="닫기">✕</button>
        ${labelSheetHtml(a)}
        <button class="btn sm" data-dl>다운로드</button>
      </div>`, back.addEventListener("click", e => {
      e.target === back && back.remove();
    });
    back.querySelector("[data-close]").onclick = () => back.remove();
    back.querySelector("[data-dl]").onclick = () => downloadQrLabel(a);
    document.body.appendChild(back);
  }
  function openQrPopover(a, anchor) {
    document.querySelectorAll(".qty-popover, .qr-popover").forEach(m => m.remove());
    const pop = document.createElement("div");
    pop.className = "qr-popover", pop.innerHTML = `
      <div class="qr-popover-body">
        <button class="qr-thumb" data-preview aria-label="라벨 미리보기">
          ${qrSampleSvg()}
          <span class="qr-thumb-hover" role="tooltip">클릭하면 라벨을 크게 볼 수 있어요</span>
        </button>
        <div>
          <p style="font-size:13px;font-weight:600">${a.product}${a.assetNo ? ` / ${a.assetNo}` : ""}</p>
          <p class="muted" style="margin-top:4px">QR 라벨을 스캔하여 앱에서 자산의 배정 현황 및 이력을 조회할 수 있습니다.</p>
        </div>
      </div>
      <div class="qr-popover-acts">
        <button class="btn primary" data-dl>다운로드</button>
        <button class="btn" data-close>닫기</button>
      </div>`;
    const r = anchor.getBoundingClientRect();
    pop.style.cssText = `position:fixed;top:${r.bottom + 8}px;left:${Math.max(8, r.right - 320)}px`, document.body.appendChild(pop), pop.querySelector("[data-close]").onclick = () => pop.remove(), pop.querySelector("[data-preview]").onclick = () => openLabelPreview(a), pop.querySelector("[data-dl]").onclick = () => {
      downloadQrLabel(a);
      pop.remove();
    }, setTimeout(() => {
      const close = e => {
        !e.target.closest(".qr-preview-back") && !pop.contains(e.target) && e.target !== anchor && (pop.remove(), document.removeEventListener("click", close));
      };
      document.addEventListener("click", close);
    });
  }
  function activityOf(a) {
    const ev = [{
      d: `${a.createdAt || a.purchaseDate || "2024-01-01"} 09:00`,
      script: "자산 등록",
      who: "dana"
    }];
    return (a.assignments || []).forEach(x => ev.push({
      d: `${x.since} 09:00`,
      script: "배정 관리: 신규 배정",
      target: x,
      before: "",
      after: window.fmtDate(x.since),
      who: "dana"
    })), a.status === "repair" && ev.push({
      d: "2026-08-14 09:00",
      script: "상태 변경: 수리/점검 접수",
      before: "배정 중",
      after: "수리/점검 중",
      who: "dana"
    }), a.status === "lost" && ev.push({
      d: "2026-07-21 09:00",
      script: "상태 변경: 분실 신고",
      before: "배정 중",
      after: "분실",
      who: "정우성"
    }), a.status === "disposed" && ev.push({
      d: "2025-12-30 09:00",
      script: "상태 변경: 폐기 처리",
      before: "배정 중",
      after: "폐기",
      who: "dana"
    }), a.note && ev.push({
      d: "2026-06-02 09:00",
      script: "자산 정보 수정: 메모 수정",
      before: "",
      after: a.note,
      who: "dana"
    }), ev.sort((x, y) => x.d < y.d ? 1 : -1);
  }
  function activityLog(a) {
    return a._activityLog || (a._activityLog = activityOf(a)), a._activityLog;
  }
  function todayStr() {
    const p = n => String(n).padStart(2, "0");
    return `${TODAY.getFullYear()}-${p(TODAY.getMonth() + 1)}-${p(TODAY.getDate())}`;
  }
  function nowStr() {
    const p = n => String(n).padStart(2, "0"),
      real = /* @__PURE__ */new Date();
    return `${todayStr()} ${p(real.getHours())}:${p(real.getMinutes())}`;
  }
  function logActivity(a, entry) {
    if (!window.MemoHistory.includesChange(entry)) return;
    activityLog(a).unshift({
      d: nowStr(),
      who: "dana",
      ...entry
    });
  }
  function historyPerson(name) {
    const profile = window.DATA.historyProfiles?.[name] || {};
    const retired = ["retired", "resigned"].includes(window.DATA.targetStatuses?.employee?.[name]);
    const masked = retired && profile.masked !== false;
    const displayName = masked ? window.assetHistoryMaskedName(name) : name || "—";
    const id = !retired && window.TargetPicker?.idFor(name);
    // 이력 자체의 표시와 프로필 정보 조회 범위를 별도로 처리한다.
    const inScope = !window.DATA.memberScopeIds || window.DATA.memberScopeIds.includes(id);
    const member = id && inScope && profile.canViewDetail !== false && window.TargetPicker.getMember(id);
    return {
      label: retired ? `[퇴사] ${displayName}` : displayName,
      team: member ? member.team : "",
      detail: member ? member.name : "",
      photo: !masked && inScope && profile.canViewPhoto !== false ? profile.photo : null
    };
  }
  function historyAvatar(person, className) {
    const photo = person.photo ? `<img src="${window.AssetExtra.esc(person.photo)}" alt="" onerror="this.remove()">` : "";
    const esc = window.AssetExtra.esc;
    const icon = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M3 23a9 9 0 0 1 18 0Z"/></svg>${photo}`;
    if (person.label === "—") return `<span class="${className} history-avatar" aria-hidden="true">${icon}</span>`;
    return `<button type="button" class="${className} history-avatar member-profile-trigger"
      aria-label="${esc(person.label)} 프로필" aria-controls="history-profile" aria-haspopup="dialog" aria-expanded="false"
      data-history-name="${esc(person.label)}" data-team="${esc(person.team)}" data-detail-name="${esc(person.detail)}">${icon}</button>`;
  }
  function historyTargetHtml(target, value) {
    if (!target || !value) return window.AssetExtra.esc(value || "없음");
    const person = target.employee && historyPerson(target.employee), inactive = target.worksite && window.DATA.targetStatuses?.worksite?.[target.worksite] === "inactive";
    const icon = person ? historyAvatar(person, "hval-avatar") : IC_WS;
    return `${icon}${window.AssetExtra.esc(person ? person.label : `${inactive ? "[비활성] " : ""}${target.worksite}`)} · ${window.AssetExtra.esc(value)}`;
  }
  function historyCardHtml(e) {
    const esc = window.AssetExtra.esc, who = historyPerson(e.who);
    const isLink = (e.script || "").startsWith("자산 연결:");
    const hiddenRelated = isLink && !window.assetHistoryCanView(e.relatedAssetId, e.before || e.after);
    const joint = /^(배정 관리: (?:반납|이동)) \((.+?)(?:과|와) 함께\)$/.exec(e.script);
    const title = joint && !window.assetHistoryCanView(e.originAssetId, joint[2])
      ? `${joint[1]} (조회 불가 자산과 함께)` : e.script;
    const valueHtml = (value, side) => {
      if (e.photoValue) return window.assetPhotoThumbsHtml(value);
      if (e.script === "자산 정보 수정: 메모 수정") return window.MemoHistory.render(value);
      if (isLink && value && hiddenRelated) return "조회 불가 자산";
      if (e.assignmentMove) {
        const target = side === "before" ? e.previousTarget : e.nextTarget;
        return target ? historyTargetHtml(target, window.fmtDate(target.since)) : esc(value || "없음");
      }
      return e.target ? historyTargetHtml(e.target, value) : esc(value || "없음");
    };
    return `
      <div class="hcard" data-history-time="${esc(e.d)}">
        <div class="hcard-script">${esc(title)}</div>
        ${"before" in e ? `
          <div class="hcard-diff">
            <div class="hcard-row"><span class="hcard-tag old">기존</span><span class="hcard-val">${valueHtml(e.before,"before")}</span></div>
            <div class="hcard-row"><span class="hcard-tag new">변경</span><span class="hcard-val">${valueHtml(e.after,"after")}</span></div>
          </div>` : ""}
        <div class="hcard-head">
          <span class="hcard-time">${window.fmtDateTime(e.d)}</span>
          ${historyAvatar(who, "hcard-avatar")}
          <span class="hcard-who">${esc(who.label)}</span>
        </div>
      </div>`;
  }
  let historyObserver;
  function drawHistory(body, a) {
    // Equal timestamps retain the field order of the original save in either direction.
    const entries = activityLog(a).filter(e => window.AssetExtra.historyVisible(a, e))
      .slice().sort((x, y) => (historyDir === "asc" ? 1 : -1) * String(x.d).localeCompare(String(y.d)));
    body.innerHTML = '<div class="dtimeline"></div><div class="history-more" aria-hidden="true"></div>';
    const list = body.firstElementChild, sentinel = body.lastElementChild;
    const profile = document.createElement("div");
    profile.id = "history-profile";
    profile.className = "member-profile-card";
    profile.setAttribute("role", "dialog");
    profile.tabIndex = -1;
    profile.hidden = true;
    body.appendChild(profile);
    let dismiss;
    list.addEventListener("click", event => {
      const button = event.target.closest("[data-history-name]");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      const wasOpen = button.getAttribute("aria-expanded") === "true";
      dismiss?.();
      if (wasOpen) return;
      const {historyName, team, detailName} = button.dataset;
      profile.setAttribute("aria-label", historyName + " 프로필");
      const header = document.createElement("div");
      header.className = "history-profile-heading";
      const avatar = document.createElement("span");
      avatar.className = "history-profile-photo";
      avatar.append(button.querySelector("svg").cloneNode(true));
      const photo = button.querySelector("img");
      if (photo) {
        const copy = photo.cloneNode(true);
        copy.onerror = () => copy.remove();
        avatar.append(copy);
      }
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = historyName;
      info.appendChild(title);
      if (team) {
        const group = document.createElement("div");
        group.textContent = team;
        info.appendChild(group);
      }
      header.append(avatar, info);
      profile.replaceChildren(header);
      if (detailName) {
        const link = document.createElement("a");
        link.href = "member-detail.html?name=" + encodeURIComponent(detailName);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.setAttribute("aria-label", detailName + " 구성원 정보");
        link.append(button.querySelector("svg").cloneNode(true), document.createTextNode("정보"));
        profile.appendChild(link);
      }
      profile.hidden = false;
      if (!event.detail) profile.focus({preventScroll:true});
      const box = button.getBoundingClientRect();
      const w = profile.offsetWidth, h = profile.offsetHeight;
      const x = Math.min(box.left + (box.width - w) / 2, innerWidth - w - 8);
      const y = box.bottom + 4 + h <= innerHeight - 8 ? box.bottom + 4 : box.top - h - 4;
      profile.style.left = Math.max(8, x) + "px";
      profile.style.top = Math.max(8, y) + "px";
      button.setAttribute("aria-expanded", "true");
      const controller = new AbortController();
      const opts = {signal:controller.signal, capture:true};
      dismiss = () => {
        controller.abort();
        profile.hidden = true;
        profile.replaceChildren();
        profile.removeAttribute("aria-label");
        button.setAttribute("aria-expanded", "false");
        dismiss = null;
      };
      document.addEventListener("click", e => {
        if (!button.contains(e.target) && !profile.contains(e.target)) dismiss?.();
      }, opts);
      document.addEventListener("keydown", e => {
        if (e.key === "Escape") { dismiss?.(); button.focus(); }
      }, opts);
      document.addEventListener("focusin", e => {
        if (!button.contains(e.target) && !profile.contains(e.target)) dismiss?.();
      }, opts);
      window.addEventListener("resize", dismiss, opts);
      window.addEventListener("scroll", e => {
        if (!profile.contains(e.target instanceof Node ? e.target : null)) dismiss?.();
      }, opts);
    });
    let offset = 0, lastDay;
    function appendPage() {
      const page = entries.slice(offset, offset + 20);
      list.insertAdjacentHTML("beforeend", page.map(e => {
        const day = e.d.slice(0, 10);
        const heading = day === lastDay ? "" : `<h3 class="history-day">${window.fmtDate(day + "T00:00:00")}</h3>`;
        lastDay = day;
        return heading + historyCardHtml(e);
      }).join(""));
      offset += page.length;
      if (offset >= entries.length) {
        historyObserver?.disconnect();
        sentinel.remove();
      }
    }
    appendPage();
    if (sentinel.isConnected) {
      historyObserver = new IntersectionObserver(changes => {
        if (sentinel.isConnected && changes.some(change => change.isIntersecting)) appendPage();
      });
      historyObserver.observe(sentinel);
    }
  }
  const STOCK_PAGE_SIZE = 20;
  let stockPage = 1;
  function assignCurrentHtml(a) {
    const asg = a.assignments || [];
    // 자산 한 건은 한 대상에게만 배정한다(D-20261030-14·15). 배정이 없으면 빈 상태 안에 [배정]을 둔다.
    return asg.length ? `<div class="acard-list">${asg.slice(0, 1).map((x, idx) => ({
      x,
      idx
    })).sort((p, q) => p.x.since === q.x.since ? 0 : p.x.since < q.x.since ? 1 : -1).map(({
      x,
      idx
    }) => `
      <div class="acard" data-idx="${idx}">
        <div class="acard-id">${assignIdentity(x, "none")}</div>
        <div class="acard-foot">
          <span class="acard-date">배정일 <b>${window.fmtDate(x.since)}</b><button class="icon-edit" data-dateedit aria-label="배정일 수정" title="배정일 수정">${IC_EDIT}</button></span>
          <div class="acard-actions">
            <button class="btn sm" data-act="반납">반납</button>
            <button class="btn sm" data-act="이동">이동</button>
          </div>
        </div>
      </div>`).join("")}</div>${linksHtml(a)}` : `<div class="assign-empty"><p class="muted">배정 대상이 없습니다.</p>${a.status === "disposed" ? "" : '<button class="btn sm" data-assign-new>배정</button>'}</div>`;
  }
  function applyDetailPermissions(scope,a){
    if(!window.AssetAccess.canState(a)){scope.querySelectorAll('[data-dateedit],.acard-actions,#assign-actions,[data-assign-new]').forEach(el=>el.remove());}
  }
  const IC_CAL = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  function dateFieldHtml(initialIso) {
    return `
      <div class="dfield">
        <input type="text" inputmode="numeric" data-dtext placeholder="YYYY.MM.DD" maxlength="10" value="${initialIso ? initialIso.replace(/-/g, ".") : ""}">
        <span class="dfield-pick">${IC_CAL}<input type="date" data-dnative tabindex="-1"></span>
      </div>
      <p class="field-err" data-date-err hidden>유효한 날짜가 아닙니다.</p>`;
  }
  function wireDateField(scope, maxIso, onChange) {
    const text = scope.querySelector("[data-dtext]"),
      native = scope.querySelector("[data-dnative]");
    native.max = maxIso;
    native.min = (Number(maxIso.slice(0, 4)) - 100) + "-01-01";
    const digitsOf = v => v.replace(/\D/g, "").slice(0, 8),
      format = d => d.length > 6 ? `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}` : d.length > 4 ? `${d.slice(0, 4)}.${d.slice(4)}` : d,
      getValue = () => {
        const d = digitsOf(text.value);
        if (d.length !== 8) return null;
        const y = d.slice(0, 4),
          m = d.slice(4, 6),
          dd = d.slice(6, 8),
          curYear = Number(maxIso.slice(0, 4));
        if (+y < curYear - 100 || +y > curYear || +m < 1 || +m > 12 || +dd < 1 || +dd > 31) return null;
        const dt = new Date(+y, +m - 1, +dd);
        if (dt.getMonth() !== +m - 1 || dt.getDate() !== +dd) return null;
        const iso = `${y}-${m}-${dd}`;
        return iso > maxIso ? null : iso;
      },
      errEl = scope.querySelector("[data-date-err]"),
      showError = on => {
        text.classList.toggle("has-err", on), errEl && (errEl.hidden = !on);
      },
      checkError = () => showError(!!text.value && !getValue());
    return text.addEventListener("input", () => {
      text.value = format(digitsOf(text.value)), showError(!1), onChange();
    }), text.addEventListener("blur", checkError), native.addEventListener("change", () => {
      native.value && (text.value = native.value.replace(/-/g, ".")), checkError(), onChange();
    }), getValue;
  }
  function openDatePopover(anchor, a, idx) {
    document.querySelectorAll(".qty-popover").forEach(m => m.remove());
    const cur = a.assignments[idx].since,
      max = todayStr(),
      pop = document.createElement("div");
    pop.className = "qty-popover", pop.innerHTML = `
      ${dateFieldHtml(cur)}
      <div class="qty-pop-acts">
        <button class="btn sm" data-dcancel>취소</button>
        <button class="btn sm primary" data-dsave>저장</button>
      </div>`;
    const r = anchor.getBoundingClientRect();
    pop.style.cssText = `position:fixed;top:${r.bottom + 6}px;left:${Math.max(8, r.right - 220)}px`, document.body.appendChild(pop);
    const save = pop.querySelector("[data-dsave]"),
      getValue = wireDateField(pop, max, () => {
        save.disabled = !getValue() || getValue() === cur;
      });
    save.onclick = () => {
      const v = getValue();
      if (!v) return;
      const x = a.assignments[idx];
      pop.remove(), confirmModal("배정일을 수정하시겠습니까?", () => {
        if (!canCommit(a, "state")) return;
        x.since = v, logActivity(a, {
          script: "배정 관리: 배정일 변경",
          target: x,
          before: window.fmtDate(cur),
          after: window.fmtDate(v)
        }), toast("배정일이 수정되었습니다."), render();
      });
    }, pop.querySelector("[data-dcancel]").onclick = () => pop.remove(), save.disabled = !getValue() || getValue() === cur, pop.querySelector("[data-dtext]").focus();
  }
  function wireAssignCards(scope, a) {
    scope.querySelector("[data-assign-new]")?.addEventListener("click", () => openAssignAddModal(a));
    wireLinks(scope, a);
    scope.querySelectorAll("[data-dateedit]").forEach(b => b.onclick = () => {
      const row = b.closest(".acard");
      openDatePopover(b, a, +row.dataset.idx);
    }), scope.querySelectorAll('[data-act="이동"]').forEach(b => b.onclick = () => {
      const row = b.closest(".acard");
      openReassignModal(a, +row.dataset.idx);
    }), scope.querySelectorAll('[data-act="반납"]').forEach(b => b.onclick = () => {
      const row = b.closest(".acard");
      returnAssignment(a, +row.dataset.idx);
    });
  }
  // ── 자산 연결(Web_dc_23 4번, Policy_15) ──
  const linkLabel = b => `${b.product} · ${b.assetNo}`;
  // Use only the permitted count; do not put hidden asset identities or statuses into markup.
  const maskedLinkRows = count => Array.from({length: count}, () => `<div class="link-row static link-unavailable-card"><span class="link-unavailable-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></span><div class="link-row-main"><span class="link-row-name">조회 불가 자산</span><span class="link-row-no link-unavailable-mask" aria-hidden="true">••••••••</span></div></div>`).join("");
  const linkThumb = b => {
    const ph = window.assetPhotos(b);
    return ph.length ? `<span class="thumb" style="background:${ph[b._primary || 0].color}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg></span>` : '<span class="thumb empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-4 4 3 4-4 5 4"/></svg></span>';
  };
  function assetSummaryHtml(a) {
    return `<div class="aa-asset-summary" data-current-asset>${linkThumb(a)}<div class="aa-asset-summary-main"><strong>${window.AssetExtra.esc(a.product)}</strong><span>${window.AssetExtra.esc(a.assetNo)}</span></div></div>`;
  }
  function assignmentTargetActive(r) {
    const type = r.employee ? "employee" : "worksite", name = r.employee || r.worksite;
    const statuses = window.DATA.targetStatuses?.[type] || {};
    const id = r.employee ? window.TargetPicker.idFor(name, r.employeeId) : window.TargetPicker.worksiteIdFor(name, r.worksiteId);
    return !["retired", "resigned", "inactive"].includes(statuses[id] ?? statuses[name]);
  }
  // 자산 연결·이동·반납에서 같은 읽기 전용 현재 자산/배정 카드를 사용한다.
  function assetAssignmentSummaryHtml(a, r = a.assignments[0], worksiteVisual = "icon") {
    return `<div class="asset-assignment-summary" data-current-asset-assignment>
      ${assetSummaryHtml(a)}
      <div class="asset-assignment-current">
        <div class="acard-id">${assignIdentity(r, worksiteVisual)}</div>
        <span class="acard-date">배정일 <b>${window.fmtDate(r.since)}</b></span>
      </div>
    </div>`;
  }
  function linkRowHtml(a, b) {
    const canCut = window.AssetAccess.canState(a) && window.AssetAccess.canState(b);
    return `<div class="link-row" data-link-open="${b.id}">
      ${linkThumb(b)}<div class="link-row-main"><span class="link-row-name">${b.product}</span><span class="link-row-no">${b.assetNo}</span></div>
      <span class="badge ${STATUS_LABEL[b.status][1]}">${STATUS_LABEL[b.status][0]}</span>
      ${canCut ? `<button class="btn sm" data-link-cut="${b.id}">연결 해제</button>` : ""}
    </div>`;
  }
  function linksHtml(a) {
    const v = window.AssetLinks.view(a),
      full = window.AssetLinks.count(a.id) >= window.AssetLinks.MAX,
      addBtn = window.AssetAccess.canState(a) ? `<button class="btn sm" data-link-add${full ? " disabled" : ""}>자산 연결</button>` : "";
    return `<div class="link-sec">
      <div class="link-head"><h3>연결된 자산 <span class="muted">${v.visible.length}</span></h3>${addBtn}</div>
      ${v.visible.length ? `<div class="link-list">${v.visible.map(b => linkRowHtml(a, b)).join("")}</div>` : v.hidden ? "" : '<p class="muted link-empty">연결된 자산이 없습니다.</p>'}
      ${v.hidden ? `<p class="link-hidden">조회 불가 자산 ${v.hidden}건</p><div class="link-list link-unavailable-list">${maskedLinkRows(v.hidden)}</div>` : ""}
    </div>`;
  }
  // 대상이 달라지거나 배정이 없어진 연결을 해제하고 양쪽 이력에 원인과 함께 남긴다.
  function pruneLinks(cause, recordActivity) {
    window.AssetLinks.prune().forEach(([x, y]) => {
      recordActivity(x, { script: `자산 연결: 연결 해제(${cause})`, relatedAssetId:y.id, before: linkLabel(y), after: "" });
      recordActivity(y, { script: `자산 연결: 연결 해제(${cause})`, relatedAssetId:x.id, before: linkLabel(x), after: "" });
    });
  }
  function wireLinks(scope, a) {
    scope.querySelector("[data-link-add]")?.addEventListener("click", () => openLinkAddModal(a));
    wireLinkRows(scope, a, () => render());
  }
  function wireLinkRows(scope, a, after) {
    scope.querySelectorAll("[data-link-open]").forEach(row => row.onclick = e => {
      if (!e.target.closest("[data-link-cut]")) visitDetail(row.dataset.linkOpen);
    });
    scope.querySelectorAll("[data-link-cut]").forEach(b => b.onclick = e => {
      e.stopPropagation();
      openLinkCutConfirm(a, window.DATA.assets.find(x => x.id === b.dataset.linkCut), after);
    });
  }
  function openLinkCutConfirm(a, b, after) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 360, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <h3>연결을 해제하시겠습니까?</h3>
        <div class="body"><div class="link-cut-pair">${assetSummaryHtml(a)}${assetSummaryHtml(b)}</div><p class="muted">배정은 바뀌지 않습니다.</p></div>
        <div class="foot"><button class="btn" data-cclose>취소</button><button class="btn primary" data-cok>확인</button></div>
      </div>`, document.body.appendChild(cb);
    let cutExample = '';
    window.DashboardCases?.attach(cb,{
      title:'연결 해제 확인', reference:'Web11 · 6-3번',
      summary:'결과를 선택하고 [확인]을 누르세요. 응답 유실 예시는 재조회 후에도 결과를 확인할 수 없는 경우입니다.',
      cases:[
        ['unlink-success','연결 해제 성공','Web11 · Case 6-3-1',()=>{cutExample='';}],
        ['unlink-system','실패 확인 · 확인 창 유지 후 재시도','Web11 · Case 6-3-3',()=>{cutExample='system';}],
        ['unlink-unknown','응답 유실 · 재조회 후에도 결과 불명','Web11 · Case 6-3-4',()=>{cutExample='unknown';}]
      ]
    });
    cb.querySelector("[data-cclose]").onclick = () => cb.remove();
    cb.querySelector("[data-cok]").onclick = () => {
      if (!canCommit(a, "state", () => cb.remove())) return;
      const result = cutExample;
      cutExample = '';
      if (result === 'system') return toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
      cb.remove();
      if (result === 'unknown') {
        // Render the current snapshot without inventing a removal or an activity.
        after();
        toast("연결 해제 결과를 확인할 수 없습니다. 잠시 후 다시 확인해 주세요.");
        return;
      }
      if (!window.AssetAccess.canState(b) || !window.AssetLinks.remove(a, b)) return toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요."), after();
      logActivity(a, { script: "자산 연결: 연결 해제", relatedAssetId:b.id, before: linkLabel(b), after: "" });
      logActivity(b, { script: "자산 연결: 연결 해제", relatedAssetId:a.id, before: linkLabel(a), after: "" });
      toast("연결이 해제되었습니다."), after();
    };
  }
  // 현재 자산/배정 → 기존 배정 자산 연결 → 새 배정 및 연결
  function openLinkAddModal(a) {
    const links = window.AssetLinks;
    let originalTarget = links.targetKey(a), r = a.assignments[0];
    const selected = { same: [], fresh: [] };
    const availableSlots = () => links.MAX - links.count(a.id);
    const canAssign = b => b.id !== a.id && !b.assignments?.length &&
      ["stock", "repair", "lost"].includes(b.status) && !b.deleted_at &&
      window.AssetAccess.canView(b) && window.AssetAccess.canState(b);
    let previewEmpty = false;
    const fieldHtml = label => `<div class="link-search-field"><input type="text" class="picker-search" placeholder="선택" data-link-q readonly aria-label="${label} 선택" aria-haspopup="dialog"><span class="link-search-count tpl-selection-count" data-link-picked-count hidden></span><button type="button" class="tpl-field-clear" data-link-clear hidden aria-label="${label} 선택 해제"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    const back = document.createElement("div");
    back.className = "modal-back", back.innerHTML = `
      <div class="modal link-add-modal">
        <h3>자산 연결</h3>
        <div class="body">
          ${assetAssignmentSummaryHtml(a, r, "photo")}
          <section class="link-add-sec" data-link-section="same">
            <h4>연결 가능 자산</h4>
            <p class="link-section-help" data-link-same-help></p>
            ${fieldHtml("연결 가능 자산")}
          </section>
          <section class="link-add-sec" data-link-section="fresh"${assignmentTargetActive(r) ? "" : " hidden"}>
            <h4>자산 추가 연결</h4>
            <p class="link-section-help">현재 배정 대상에게 새로 배정하며 자산을 연결합니다.</p>
            ${fieldHtml("자산 추가 연결")}
            <div class="field link-date" data-link-date><label>배정일</label>${dateFieldHtml("")}</div>
          </section>
        </div>
        <div class="foot"><button class="btn" data-close>취소</button><button class="btn primary" data-save disabled>저장</button></div>
      </div>`, document.body.appendChild(back);
    const save = back.querySelector("[data-save]"), dateBox = back.querySelector("[data-link-date]");
    const section = kind => back.querySelector(`[data-link-section="${kind}"]`);
    const getDate = wireDateField(dateBox, todayStr(), () => refresh());
    function refresh() {
      const count = selected.same.length + selected.fresh.length;
      save.disabled = !count || count > availableSlots() || (selected.fresh.length > 0 && !getDate());
    }
    function draw() {
      const hasSame = !previewEmpty && links.candidates(a).length > 0;
      section("same").querySelector(".link-search-field").hidden = !hasSame;
      back.querySelector("[data-link-same-help]").textContent = hasSame
        ? "현재 배정 대상에게 배정되어 있는 자산입니다."
        : "현재 배정 대상에게 이미 배정된 자산 중 연결할 수 있는 자산이 없습니다.";
      section("fresh").hidden = !assignmentTargetActive(r);
      for (const [kind, items] of Object.entries(selected)) {
        const root = section(kind), count = root.querySelector("[data-link-picked-count]");
        root.querySelector("[data-link-q]").value = items[0]?.product || "";
        count.hidden = items.length < 2;
        count.textContent = items.length > 1 ? `+${items.length - 1}` : "";
        root.querySelector("[data-link-clear]").hidden = !items.length;
      }
      refresh();
    }
    for (const kind of Object.keys(selected)) {
      const root = section(kind), input = root.querySelector("[data-link-q]");
      function openSelector() {
        const same = kind === "same";
        const candidates = same ? new Set(links.candidates(a)) : null;
        window.AssetPicker.open({
          assignedOnly: same,
          initial: selected[kind],
          candidateFilter: same ? b => candidates.has(b) : canAssign,
          maxSelection: Math.max(0, availableSlots() - selected[same ? "fresh" : "same"].length),
          assignmentBadge: b => ({label: STATUS_LABEL[b.status][0], className: STATUS_LABEL[b.status][1]}),
          onApply: items => { selected[kind] = items; draw(); }
        });
      }
      input.onclick = openSelector;
      input.onkeydown = e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSelector(); }
      };
      root.querySelector("[data-link-clear]").onclick = () => { selected[kind] = []; draw(); };
    }
    const demo = window.PrototypeCases?.linkChanges(a, sample => {
      previewEmpty = false;
      if (sample) { selected.same = [sample.same]; selected.fresh = [sample.fresh]; }
      if (!selected.same.length && !selected.fresh.length) {
        const stock = assets.find(canAssign);
        if (stock && assignmentTargetActive(r)) selected.fresh = [stock];
        else selected.same = links.candidates(a).slice(0, 1);
      }
      if (selected.fresh.length && !getDate()) dateBox.querySelector("[data-dtext]").value = "2026.09.01";
      draw();
    }, "Web11 · Case 5-7", false, assignmentTargetActive(r));
    window.DashboardCases?.attach(back, {
      reference: "Web11",
      cases: [["same-empty", "연결 가능 자산 없음", "5-2번", () => {
        previewEmpty = true; selected.same = []; draw();
      }], ...(demo?.cases || [])],
      reset: () => { demo?.reset(); previewEmpty = false; draw(); }
    });
    back.querySelector("[data-close]").onclick = () => selected.same.length || selected.fresh.length || back.querySelector("[data-dtext]").value.trim() ? window.confirmAssetExit("create", () => back.remove()) : back.remove();
    save.onclick = () => {
      if (save.disabled) return;
      demo?.beforeSave();
      a = findAsset(a.id) || a;
      if (!canCommit(a, "state", () => back.remove())) return;
      const target = links.targetKey(a);
      const changed = "설정이 변경되었습니다. 잠시 후 다시 시도해주세요.";
      if (!target) {
        back.remove();
        render();
        toast(changed);
        return;
      }
      const moved = target !== originalTarget;
      const changedRecord = moved || r !== a.assignments[0];
      const previousCount = selected.same.length + selected.fresh.length;
      originalTarget = target;
      r = a.assignments[0];
      const eligible = new Map(links.candidates(a).map(b => [b.id, b]));
      selected.same = selected.same.map(b => eligible.get(b.id)).filter(b => b && links.count(b.id) < links.MAX);
      selected.fresh = moved || !assignmentTargetActive(r) ? [] :
        selected.fresh.map(b => findAsset(b.id)).filter(b => b && canAssign(b) && links.count(b.id) < links.MAX);
      const targets = [...selected.same, ...selected.fresh];
      if (changedRecord || previousCount !== targets.length || targets.length > availableSlots()) {
        if (changedRecord) {
          render();
          back.querySelector("[data-current-asset-assignment]").outerHTML = assetAssignmentSummaryHtml(a, r, "photo");
        }
        draw();
        toast(changed);
        return;
      }
      const recordActivity = window.assetSaveHistory(logActivity);
      const fresh = new Set(selected.fresh), d = getDate();
      const record = r.employee ? { employee: r.employee, employeeId: r.employeeId, worksite: null, since: d } : { employee: null, worksite: r.worksite, worksiteId: window.TargetPicker.worksiteIdFor(r.worksite, r.worksiteId), since: d };
      targets.forEach(b => {
        if (fresh.has(b)) {
          b.assignments = [{ ...record }];
          if (b.status === "stock") b.status = "assigned";
          recordActivity(b, { script: "배정 관리: 신규 배정", target: record, before: "", after: window.fmtDate(d) });
        }
        window.AssetLinks.add(a, b);
        recordActivity(a, { script: "자산 연결: 연결", relatedAssetId:b.id, before: "", after: linkLabel(b) });
        recordActivity(b, { script: "자산 연결: 연결", relatedAssetId:a.id, before: "", after: linkLabel(a) });
      });
      back.remove(), toast("저장되었습니다."), render();
    };
    draw();
  }
  // The first step owns selection; the final confirmation never repeats asset details.
  // 공통12·13. 열린 시점의 배정 기록과 연결을 보관한다. 개별 자산의 배열은 확인 전에 수정하지 않는다.
  function assignmentScope(a, together) {
    const links = window.AssetLinks;
    const plan = together ? links.togetherPlan(a) : { move: [a], cutVisible: [], cutHidden: 0 };
    const assigned = plan.move.map(asset => ({
      id: asset.id, asset, record: asset.assignments?.[0], target: links.targetKey(asset),
      recordId: asset.assignments?.[0]?.id, date: asset.assignments?.[0]?.since, status: asset.status
    }));
    // 처리할 자산에 닿은 연결만 검증한다. 제외 자산 뒤에 이어지는 다른 연결은 보존한다.
    const ids = new Set(plan.move.map(asset => asset.id));
    const edges = window.DATA.links.filter(([x,y]) => ids.has(x) || ids.has(y));
    const signature = JSON.stringify([
      edges.map(pair => [...pair].sort()).sort(),
      plan.cutVisible.map(asset => asset.id), plan.cutHidden
    ]);
    return { assigned, edges, signature, plan };
  }

  function sameAssignmentScope(initial, current) {
    if (initial.signature !== current.signature || initial.assigned.length !== current.assigned.length) return false;
    const previous = new Map(initial.assigned.map(item => [item.id, item]));
    const target = current.assigned[0].target;
    return !!target && current.assigned.every(({asset, record, target: key, date, status}) => {
      const saved = previous.get(asset.id);
      return saved && saved.asset === asset && findAsset(asset.id) === asset &&
        window.AssetAccess.canState(asset) && key === target && saved.target === key &&
        asset.assignments?.length === 1 && record && (record.employee || record.worksite) && saved.record === record && saved.recordId === record.id &&
        date && saved.date === date && saved.status === status;
    });
  }

  function applyAssignment(scope, origin, destination) {
    const recordActivity = window.assetSaveHistory(logActivity);
    // 이력이 모두 준비된 뒤에만 배정·상태·이력·연결을 한 번에 교체한다.
    const drafts = new Map();
    function draft(asset) {
      if (!drafts.has(asset)) drafts.set(asset, { ...asset, _activityLog: [...(asset._activityLog || activityOf(asset))] });
      return drafts.get(asset);
    }
    if (destination) {
      const targets = scope.assigned.map(({asset}) => draft(asset));
      window.AssetMoves.moveBatch(targets, destination, todayStr(), undefined, recordActivity, draft(origin));
    } else for (const {asset, record} of scope.assigned) {
      const next = draft(asset);
      next.assignments = [];
      if (next.status === "assigned") next.status = "stock";
      recordActivity(next, {
        script: "배정 관리: 반납" + (asset === origin ? "" : ` (${origin.product} · ${origin.assetNo}과 함께)`),
        ...(asset === origin ? {} : { originAssetId: origin.id }),
        target: { ...record }, before: window.fmtDate(record.since), after: ""
      });
    }
    // 반납은 모든 연결, 이동은 처리하는 자산과 처리하지 않는 자산 사이의 연결만 해제한다.
    const moving = new Set(scope.assigned.map(item => item.id));
    const remove = new Set(scope.edges.filter(([x,y]) => !destination || !moving.has(x) || !moving.has(y)));
    for (const [left, right] of remove) {
      const x = findAsset(left), y = findAsset(right);
      if (!x || !y) throw new Error("연결된 자산을 찾을 수 없습니다.");
      for (const [asset, partner] of [[x,y],[y,x]]) {
        recordActivity(draft(asset), { script: `자산 연결: 연결 해제(${destination ? "이동" : "반납"})`, relatedAssetId: partner.id, before: linkLabel(partner), after: "" });
      }
    }
    const links = window.DATA.links;
    const keep = links.filter(pair => !remove.has(pair));
    for (const [asset, next] of drafts) {
      asset._activityLog = next._activityLog;
      asset.status = next.status;
      asset.assignments = next.assignments;
      if (destination && moving.has(asset.id)) asset._assignmentHistory = next._assignmentHistory;
    }
    links.splice(0, links.length, ...keep);
  }

  function assignmentChoiceHtml(plan, moving) {
    const others = plan.move.slice(1);
    const excluded = plan.cutVisible.length + plan.cutHidden;
    if (!others.length && !excluded) return "";
    const rows = list => list.map(asset => `<div class="link-row static">
      ${linkThumb(asset)}
      <div class="link-row-main"><span class="link-row-name">${window.AssetExtra.esc(asset.product)}</span>
      <span class="link-row-no">${window.AssetExtra.esc(asset.assetNo)}</span></div>
      <span class="badge ${STATUS_LABEL[asset.status][1]}">${STATUS_LABEL[asset.status][0]}</span></div>`).join("");
    return `<section data-linked-choice>
      <fieldset><legend>연결 자산 처리</legend>
        <div class="return-options">
          <label><input type="radio" name="tg-mode" value="all" checked><span>연결된 자산과 함께</span></label>
          <label><input type="radio" name="tg-mode" value="one"><span>이 자산만</span></label>
        </div>
      </fieldset>
      <div data-tg-body>
        ${others.length ? `<section class="tg-sec">
          <h4>함께 ${moving ? "이동" : "반납"}할 자산 <b>${window.formatAssetCount(others.length)}</b></h4>
          <div class="link-list">${rows(others)}</div></section>` : ""}
        ${excluded ? `<section class="tg-sec" data-return-excluded>
          <h4>연결이 끊어질 자산 <b>${window.formatAssetCount(excluded)}</b></h4>
          <p>배정 및 상태 관리 권한이 없습니다.</p>
          <div class="link-list">${rows(plan.cutVisible)}${maskedLinkRows(plan.cutHidden)}</div></section>` : ""}
      </div>
    </section><div class="return-warning"${moving ? " hidden" : ""}><p>${moving ? "이동" : "반납"} 시 연결은 모두 해제됩니다.</p></div>`;
  }


  function moveFieldsHtml() {
    return `<fieldset class="move-kind"><legend>이동시킬 대상</legend>
      <label><input type="radio" name="ra-kind" value="employee">구성원</label>
      <label><input type="radio" name="ra-kind" value="worksite">근무지</label>
    </fieldset>
    <section class="move-date">
      <label for="move-date">새 배정일</label>
      ${dateFieldHtml("")}
    </section>`;
  }

  // 종류별 선택은 별도로 보존한다. 선택이 바뀌어도 날짜 입력과 오류 표시는 다시 그리지 않는다.
  function wireMoveFields(back, old, save) {
    const draft = { employee:null, employeeId:null, worksite:null, worksiteId:null };
    const picker = window.TargetPicker;
    const esc = window.AssetExtra.esc;
    const date = back.querySelector("[data-dtext]");
    const native = back.querySelector("[data-dnative]");
    const err = back.querySelector("[data-date-err]");
    date.id = "move-date";
    date.placeholder = "입력";
    date.setAttribute("aria-describedby", err.id = "move-date-error");
    native.setAttribute("aria-label", "새 배정일 달력");
    let kind = null;
    const field = document.createElement("div");
    field.className = "move-target";
    const getDate = wireDateField(back, todayStr(), refresh);
    function record() {
      const since = getDate();
      if (!kind || !draft[kind] || !since) return null;
      return kind === "employee"
        ? {employee:draft.employee, employeeId:draft.employeeId, worksite:null, since}
        : {worksite:draft.worksite, worksiteId:draft.worksiteId, worksiteCode:draft.worksiteCode, employee:null, since};
    }
    function refresh() {
      save.disabled = !record();
      native.value = getDate() || "";
      date.setAttribute("aria-invalid", String(!err.hidden));
    }
    date.addEventListener("blur", refresh);
    function drawTarget() {
      const member = kind === "employee";
      const value = draft[kind];
      const title = member ? "구성원" : "근무지";
      const sub = member ? picker.getMember(draft.employeeId)?.team : draft.worksiteCode ?? WS_CODE[value];
      const avatar = member && value ? `<span class="picker-avatar sm" aria-hidden="true" style="background:${avatarColor(value)}">${esc(value[0])}</span>` : "";
      const label = value ? `${avatar}<span>${esc(value)}${member ? " · " + esc(sub || "—") : sub ? " (" + esc(sub) + ")" : ""}</span>` : '<span class="muted">선택</span>';
      field.innerHTML = `<button type="button" data-target-open aria-label="${title} 선택${value ? ' ' + esc(value) + ' ' + esc(sub || '—') : ''}">${label}</button>
        ${value ? `<button type="button" data-target-clear aria-label="${title} 선택 해제">${CLOSE_ICON}</button>` : ""}
        ${value ? "" : `<button type="button" class="move-open" aria-label="${title} 목록 열기">›</button>`}`;
      const open = () => {
        const apply = (name,id,code) => {
          draft[kind] = name;
          if (!member) draft.worksiteCode = code;
          draft[kind+"Id"] = id;
          drawTarget();
          field.querySelector("[data-target-open]").focus({preventScroll:true});
        };
        if (member) openAssignMemberPicker(draft,apply,old);
        else openAssignWorksitePicker(draft,apply,old);
      };
      field.querySelector("[data-target-open]").onclick = open;
      if (!value) field.querySelector(".move-open").onclick = open;
      const clear = field.querySelector("[data-target-clear]");
      if (clear) clear.onclick = () => {
        draft[kind] = draft[kind+"Id"] = null;
        drawTarget();
        field.querySelector("[data-target-open]").focus({preventScroll:true});
      };
      refresh();
    }
    back.querySelectorAll('[name="ra-kind"]').forEach(radio => radio.onchange = () => {
      kind = radio.value;
      radio.parentElement.after(field);
      drawTarget();
    });
    refresh();
    return { record, dirty: () => !!kind || !!date.value };
  }

  function moveTargetAvailable(record) {
    if (!record) return false;
    return record.employee
      ? window.TargetPicker.available(record.employee, record.employeeId)
      : window.TargetPicker.worksiteAvailable(record.worksite, record.worksiteId, WS_CODE);
  }

  function openReassignModal(a, idx, after) {
    openAssignmentAction(a, idx, "move", after);
  }
  function returnAssignment(a, idx, after) {
    openAssignmentAction(a, idx, "return", after);
  }

  function openAssignmentAction(a, idx, kind, after = render) {
    const moving = kind === "move";
    const action = moving ? "이동" : "반납";
    const reference = moving ? "Web 공통13" : "Web 공통12";
    const trigger = document.activeElement;
    const getReason = asset => {
      if (isDetailPage) return unavailableReason(asset);
      if (!asset || asset.deleted_at) return "deleted";
      if (window.AssetAccess.canView(asset)) return null;
      // Web27 본인 배정은 계속 조회할 수 있다. 배정 및 상태 관리 권한은 별도로 확인한다.
      if (location.pathname.endsWith("member-detail.html")) {
        const params = new URLSearchParams(location.search);
        const me = params.get("me") || "김민수";
        if ((params.get("name") || "김민수") === me && asset.assignments?.some(r => r.employee === me)) return null;
      }
      return "view";
    };
    const unavailable = reason => showUnavailable(reason, isDetailPage ? null : after);
    const stale = () => {
      toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요.");
      after();
    };
    const current = findAsset(a.id);
    const reason = getReason(current);
    if (reason) return unavailable(reason);
    if (a !== current || !a.assignments?.[idx] || !window.AssetAccess.canState(a)) return stale();

    const all = assignmentScope(a, true), one = assignmentScope(a, false);
    const back = document.createElement("div");
    back.className = `modal-back assignment-action asset-${kind}`;
    back.innerHTML = `<div class="modal scroll-body" role="dialog" aria-modal="true" aria-labelledby="assignment-title">
      <h3 id="assignment-title">${action}</h3>
      <div class="body" data-body>
        <div class="return-intro">
          <div class="perm-info-note">${INFO_ICON}<span>${moving ? "기존 배정을 반납하고 새 대상에게 배정합니다." : "현재 배정을 종료합니다."}</span></div>
          ${assetAssignmentSummaryHtml(a, a.assignments[idx])}
        </div>
        ${moving ? moveFieldsHtml() : ""}
        ${assignmentChoiceHtml(all.plan, moving)}
      </div>
      <div class="foot"><button type="button" class="btn" data-close>취소</button><button type="button" class="btn primary" data-save>저장</button></div>
    </div>`;
    const list = back.querySelector("[data-tg-body]");
    const save = back.querySelector("[data-save]");
    const cancel = back.querySelector("[data-close]");
    const fields = moving ? wireMoveFields(back, a.assignments[idx], save) : null;
    const single = () => !!back.querySelector('[name="tg-mode"][value="one"]:checked');
    back.querySelectorAll('[name="tg-mode"]').forEach(radio => radio.onchange = () => {
      list.hidden = single();
      if (moving) back.querySelector(".return-warning").hidden = !single();
    });
    const firstField = () => back.querySelector('[name="ra-kind"]:checked') || back.querySelector('[name="ra-kind"]') || back.querySelector('[name="tg-mode"]:checked') || cancel;
    back.onkeydown = event => {
      if (event.key !== "Tab") return;
      const first = firstField(), last = save.disabled ? cancel : save;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    };
    const dismiss = () => {
      back.remove();
      if (trigger?.isConnected) trigger.focus({preventScroll:true});
    };
    cancel.onclick = () => {
      if (back.inert) return;
      if (moving && (fields.dirty() || single())) window.confirmAssetExit("create", dismiss);
      else dismiss();
    };
    save.onclick = () => {
      if (back.inert || !back.isConnected || save.disabled) return;
      const destination = fields?.record();
      if (moving && !destination) return;
      const together = !single(), initial = together ? all : one;
      back.inert = true;
      const cb = document.createElement("div");
      cb.className = `modal-back assignment-action-confirm asset-${kind}-confirm`;
      cb.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="assignment-confirm-title">
        <h3 id="assignment-confirm-title">${action}하시겠습니까?</h3>
        <div class="foot"><button type="button" class="btn" data-cclose>취소</button><button type="button" class="btn primary" data-cok>확인</button></div>
      </div>`;
      const stay = cb.querySelector("[data-cclose]"), ok = cb.querySelector("[data-cok]");
      const resume = () => {
        cb.remove();
        back.inert = false;
        save.focus({preventScroll:true});
      };
      const finish = () => { cb.remove(); back.remove(); };
      let example = "";
      stay.onclick = resume;
      cb.onkeydown = event => {
        if (event.key !== "Tab") return;
        event.preventDefault();
        (document.activeElement === stay ? ok : stay).focus();
      };
      ok.onclick = async () => {
        if (ok.disabled || !cb.isConnected) return;
        ok.disabled = stay.disabled = true;
        const outcome = example;
        await new Promise(resolve => setTimeout(resolve, 120));
        if (!cb.isConnected || !back.isConnected) return;
        const latest = findAsset(a.id);
        const reason = getReason(latest) || (["deleted", "view"].includes(outcome) ? outcome : null);
        if (reason) { finish(); unavailable(reason); return; }
        try {
          const now = assignmentScope(latest, together);
          if (outcome === "changed" || !sameAssignmentScope(initial, now) ||
              (moving && !moveTargetAvailable(destination))) {
            finish(); stale(); return;
          }
          if (outcome === "error") throw new Error(action + " 실패 예시");
          applyAssignment(now, latest, destination);
        } catch (error) {
          if (outcome !== "error") console.error(error);
          resume();
          toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.", true);
          return;
        }
        finish();
        toast(action + "되었습니다.");
        after();
      };
      document.body.appendChild(cb);
      window.DashboardCases?.attach(cb, {
        title:action + " 확인", reference:reference + " · 2번",
        summary:"결과를 선택하고 [확인]을 누르세요. 시스템 오류는 한 번만 발생합니다.",
        cases:[
          [kind + "-success",action + " 성공",reference + " · Case 2-2-1",()=>{example="";}],
          [kind + "-changed","배정·권한·연결 변경",reference + " · Case 2-2-2",()=>{example="changed";}],
          [kind + "-error","시스템 오류 후 재시도",reference + " · Case 2-2-3",()=>{example="error";}],
          [kind + "-deleted","자산 삭제","Web 공통05 · Case 1-1",()=>{example="deleted";}],
          [kind + "-view","조회 권한 상실","Web 공통05 · Case 1-2",()=>{example="view";}]
        ]
      });
      stay.focus({preventScroll:true});
    };
    document.body.appendChild(back);
    firstField().focus({preventScroll:true});
  }

  function openAssignAddModal(a) {
    window.AssetAssignment.open({
      fixedAsset:a, worksites:WS_CODE, initialHistory:activityOf,
      checkAccess:(close,reason) => canCommit(a,"state",close,reason),
      onSaved:render, onChanged:render, toast
    });
  }
  function openAssignMemberPicker(draft, onApply, old) {
    window.TargetPicker.open({ kind: "employee", initial: draft.employee, initialId: draft.employeeId,
      exclude: old?.employee, excludeId: old?.employeeId, onApply, z: 340 });
  }
  function openAssignWorksitePicker(draft, onApply, old) {
    window.TargetPicker.open({ kind: "worksite", worksites: WS_CODE, initial: draft.worksite, initialId: draft.worksiteId,
      exclude: old?.worksite, excludeId: old?.worksiteId, onApply, z: 340 });
  }
  function openViewer(a, start) {
    const items = photosOf(a);
    if (!items.length) return;
    let cur = start || 0,
      zoom = 1,
      infoOn = !1,
      idleTimer;
    const back = document.createElement("div");
    back.className = "modal-back viewer-back", back.innerHTML = `
      <div class="viewer bar-hidden">
        <div class="v-bar">
          <div class="v-bar-l">
            <span class="v-count"></span>
            <button data-vprev class="v-ib" data-tip="이전" aria-label="이전">‹</button>
            <button data-vnext class="v-ib" data-tip="다음" aria-label="다음">›</button>
          </div>
          <div class="v-bar-c">
            <button data-vfs class="v-ib" data-tip="전체 스크린">⛶</button>
            <button data-vzin class="v-ib" data-tip="확대">＋</button>
            <button data-vzout class="v-ib" data-tip="축소">－</button>
            <button data-vinfo class="v-ib" data-tip="정보">ⓘ</button>
          </div>
          <div class="v-bar-r">
            <button data-vmore class="v-ib" aria-label="더보기">⋮</button>
            <button data-vclose class="v-ib" aria-label="닫기">✕</button>
          </div>
        </div>
        <div class="v-info" hidden>
          <span class="v-info-badge">자산</span>
          <div class="v-info-t">${a.product}${a.assetNo ? ` / ${a.assetNo}` : ""}</div>
          <div class="v-info-date"></div>
          <div class="v-info-by"><span class="avatar-sm"></span><span class="v-info-name"></span></div>
        </div>
        <div class="v-stage">
          <div class="v-img-wrap"><div class="v-img"></div></div>
        </div>
      </div>`;
    const V = back.querySelector(".viewer");
    function draw() {
      const p = items[cur],
        img = V.querySelector(".v-img");
      img.style.background = p.color, img.style.transform = `scale(${zoom})`, V.querySelector(".v-count").textContent = `${cur + 1} / ${items.length}`, V.querySelector(".v-info-date").textContent = window.fmtDateTime(p.at), V.querySelector(".v-info-name").textContent = p.by, V.querySelector(".avatar-sm").textContent = p.by[0].toUpperCase(), V.querySelector("[data-vprev]").disabled = cur === 0, V.querySelector("[data-vnext]").disabled = cur === items.length - 1;
    }
    const go = d => {
      cur = Math.max(0, Math.min(items.length - 1, cur + d)), zoom = 1, draw();
    };
    function showBar() {
      V.classList.remove("bar-hidden"), clearTimeout(idleTimer), infoOn || (idleTimer = setTimeout(() => V.classList.add("bar-hidden"), 2500));
    }
    V.addEventListener("mousemove", showBar);
    function toggleInfo() {
      infoOn = !infoOn, V.querySelector(".v-info").hidden = !infoOn, V.querySelector("[data-vinfo]").classList.toggle("on", infoOn), showBar();
    }
    function zoomBy(d) {
      zoom = Math.min(3, Math.max(1, +(zoom + d).toFixed(2))), draw();
    }
    function moreMenu(anchor) {
      document.querySelectorAll(".dropdown-menu").forEach(m => m.remove());
      const list = [];
      cur !== (a._primary || 0) && list.push({
        t: "대표 사진으로 지정",
        fn: () => confirmModal("자산 대표 사진으로 지정하시겠습니까?", () => {
          if (!canCommit(a, "photo", dismissViewer)) return;
          window.logAssetActivities(window.assetPhotoActivities(items, a._primary || 0, items, cur), e => logActivity(a, e)), a._primary = cur, toast("자산 대표 사진으로 지정되었습니다."), draw();
        })
      }), list.push({
        t: "다운로드",
        fn: () => toast("다운로드 — 원본 파일명 그대로 (프로토타입)")
      }), list.push({
        t: "삭제",
        fn: () => confirmModal("자산 사진을 삭제하시겠습니까?", delCur),
        danger: !0
      }), list.push({
        t: "전체 사진 다운로드",
        fn: () => toast(`${zipName(a)} 다운로드 (프로토타입)`),
        sep: !0
      });
      if(!window.AssetAccess.canInfo(a))for(let i=list.length-1;i>=0;i--)if(['대표 사진으로 지정','삭제'].includes(list[i].t))list.splice(i,1);
      const menu = document.createElement("div");
      menu.className = "dropdown-menu", menu.innerHTML = list.map((x, i) => (x.sep ? '<div class="dropdown-sep"></div>' : "") + `<button data-i="${i}" class="${x.danger ? "danger" : ""}">${x.t}</button>`).join("");
      const r = anchor.getBoundingClientRect();
      menu.style.cssText = `position:fixed;top:${r.bottom + 6}px;left:${Math.max(8, r.right - 190)}px;min-width:190px;z-index:320`, document.body.appendChild(menu), menu.querySelectorAll("button").forEach(b => b.onclick = () => {
        menu.remove(), list[+b.dataset.i].fn();
      }), setTimeout(() => {
        const close2 = e => {
          menu.contains(e.target) || (menu.remove(), document.removeEventListener("click", close2));
        };
        document.addEventListener("click", close2);
      });
    }
    function delCur() {
      if (!canCommit(a, "photo", dismissViewer)) return;
      const wasPrimary = cur === a._primary,
        beforeItems = items.map(p => ({
          ...p
        })),
        beforePrimary = a._primary || 0;
      if (items.splice(cur, 1), wasPrimary ? a._primary = 0 : a._primary > cur && (a._primary -= 1), window.logAssetActivities(window.assetPhotoActivities(beforeItems, beforePrimary, items, a._primary || 0), e => logActivity(a, e)), !items.length) {
        close(), toast("자산 사진이 삭제되었습니다."), DetailScreen.render();
        return;
      }
      cur >= items.length && (cur = items.length - 1), zoom = 1, draw(), toast("자산 사진이 삭제되었습니다.");
    }
    function dismissViewer() {
      clearTimeout(idleTimer);
      back.remove();
      document.removeEventListener("keydown", key);
    }
    function close() {
      dismissViewer();
      DetailScreen.render();
    }
    const key = e => {
      e.key === "Escape" ? close() : e.key === "ArrowLeft" ? go(-1) : e.key === "ArrowRight" ? go(1) : e.key === "+" || e.key === "=" ? zoomBy(0.25) : e.key === "-" ? zoomBy(-0.25) : e.key.toLowerCase() === "i" && toggleInfo();
    };
    back.addEventListener("click", e => {
      e.target === back && close();
    }), V.querySelectorAll("[data-vprev]").forEach(b => b.onclick = () => go(-1)), V.querySelectorAll("[data-vnext]").forEach(b => b.onclick = () => go(1)), V.querySelector("[data-vclose]").onclick = close, V.querySelector("[data-vinfo]").onclick = toggleInfo, V.querySelector("[data-vzin]").onclick = () => zoomBy(0.25), V.querySelector("[data-vzout]").onclick = () => zoomBy(-0.25), V.querySelector("[data-vfs]").onclick = () => V.classList.toggle("fs"), V.querySelector("[data-vmore]").onclick = e => moreMenu(e.currentTarget), document.addEventListener("keydown", key), document.body.appendChild(back), draw(), showBar();
  }
  function render(simulatedReason) {
    const id = currentId(), a = findAsset(id);
    const reason = unavailableReason(a) || simulatedReason;
    if (reason) return showUnavailable(reason);
    if (document.querySelector("[data-confirm-unavailable]")) return;
    const order = navigationOrder(a), idx = order.indexOf(id),
      c = document.getElementById("content"),
      isIndiv = !0,
      prevId = idx > 0 ? order[idx - 1] : null,
      nextId = idx >= 0 ? order[idx + 1] : null,
      navLink = (target, label, icon) => {
        if (!target) return `<a role="link" aria-label="${label}" aria-disabled="true">${icon}</a>`;
        const asset = findAsset(target);
        const tip = !window.AssetAccess.canView(asset) || !asset.product ? "" : `data-tip="${esc(asset.product)}"`;
        const url = new URL(location.href);
        url.searchParams.set("id", target);
        return `<a href="${esc(url.pathname + url.search)}" data-detail-id="${esc(target)}" aria-label="${label}" ${tip}>${icon}</a>`;
      },
      photos = photosOf(a),
      primColor = photos.length ? photos[a._primary || 0].color : null,
      thumb = photos.length ? `<button class="dthumb" style="background:${primColor}" data-viewer aria-label="사진 보기">
           ${photos.length > 1 ? `<span class="tcount">+${photos.length - 1}</span>` : ""}</button>` : '<span class="dthumb empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 15 5-4 4 3 4-4 5 4"/></svg></span>',
      statusItems = {
        stock: ["배정", "수리/점검 접수", "분실 신고", "폐기 처리"],
        assigned: ["수리/점검 접수", "분실 신고", "폐기 처리"],
        repair: ["수리/점검 완료", "분실 신고", "폐기 처리"],
        lost: ["분실 회수", "폐기 처리"],
        disposed: window.canRestoreDisposedAsset(a) ? ["폐기 복구"] : []
      }[a.status].filter(label => label === "폐기 복구" ? window.canRestoreDisposedAsset(a) : label === "폐기 처리" ? canManageAssets() : window.AssetAccess.canState(a)),
      statusBadge = statusItems.length ? `<button class="badge ${STATUS_LABEL[a.status][1]} clickable" data-statuschange>${STATUS_LABEL[a.status][0]} <span class="bchev">▾</span></button>` : `<span class="badge ${STATUS_LABEL[a.status][1]}">${STATUS_LABEL[a.status][0]}</span>`,
      qrBtn = '<button class="btn sm icon-only" data-qr aria-label="QR 라벨" title="QR 라벨"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM19 14h2v2h-2zM14 19h2v2h-2zM19 19h2v2h-2z"/></svg></button>',
      mgrBtn = '<button class="btn sm icon-only corner" data-more aria-label="자산관리" title="자산관리"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg></button>',
      moreItems = [...(window.AssetAccess.canInfo(a)?["자산 수정"]:[]),...(canManageAssets()?["자산 삭제"]:[])],
      esc = window.AssetExtra.esc,
      manage = canManageAssets(),
      infoRow = (label, value) => `<div><div class="k">${label}</div><div class="v">${value}</div></div>`,
      editMemo = window.AssetAccess.canField(a, 'memo') ? `<button class="icon-edit" data-memoedit aria-label="메모 수정">${IC_EDIT}</button>` : '',
      memoValue = window.AssetMemo.has(a.note)
        ? window.AssetMemo.render(a.note) + editMemo
        : editMemo || '<span class="muted">-</span>',
      kv = [
        infoRow('태그', chips(a.labels)),
        window.AssetExtra.detailRows(a, manage, expiryBadge),
        infoRow('자산 등록일', window.fmtDate(a.createdAt)),
        infoRow('메모', memoValue),
        window.AssetExtra.detailRows(a, manage, expiryBadge, 'custom')
      ].join('');
    activityLog(a);
    if (historyAssetId !== a.id) { historyAssetId=a.id; detailTab="current"; historyDir="desc"; }
    let holdCard;
    {
      holdCard = `
        <section class="dcard" id="assign-card">
          <div class="dsection-head">
            <div class="dtabs">
              <button data-atab="current" class="active">배정 현황</button>
              <button data-atab="history">이력</button>
            </div>
            <div class="hactions" id="assign-actions"></div>
            <div class="history-actions" data-history-actions hidden>
              <select data-history-dir aria-label="이력 정렬 방향">
                <option value="desc">최신순</option>
                <option value="asc">오래된 순</option>
              </select>
            </div>
          </div>
          <div id="assign-body">${assignCurrentHtml(a)}</div>
        </section>`;
    }
    c.innerHTML = `
      <div class="detail-topbar">
        <a href="assets.html" class="backbtn" aria-label="목록으로">←</a>
      </div>

      <div class="dgrid">
        <section class="dcard">
          <span class="navbtns">
            ${navLink(prevId, "이전 자산", "‹")}
            ${navLink(nextId, "다음 자산", "›")}
          </span>
          <div class="dhead-top" style="position:relative">
            ${moreItems.length?mgrBtn:""}
            <div class="dhead-id">
              ${thumb}
              <div>
                <div class="muted">${esc(a.group)} › ${esc(a.sub)}</div>
                <h1>${esc(a.product)}</h1>
                <div class="dhead-sub">${statusBadge}</div>
                <div class="dhead-sub">${qrBtn} 고유관리번호 <b>${esc(a.assetNo || '—')}</b></div>
              </div>
            </div>
          </div>

          <div class="dsection">
            <div class="kv2">${kv}</div>
          </div>
        </section>

        ${holdCard}
      </div>
    `, c.classList.add("detail-split"), bindActs(c), c.querySelector("[data-qr]").onclick = e => openQrPopover(a, e.currentTarget), c.querySelector("[data-more]")?.addEventListener("click",e => moreDropdown(e.currentTarget, moreItems, a));
    c.querySelectorAll(".backbtn, [data-detail-id]").forEach(link => link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (link.dataset.detailId) visitDetail(link.dataset.detailId);
      else returnToOverview();
    });
    const sc = c.querySelector("[data-statuschange]");
    sc && (sc.onclick = e => statusDropdown(e.currentTarget, statusItems, a));
    const tb = c.querySelector("[data-viewer]");
    tb && (tb.onclick = () => openViewer(a, a._primary || 0));
    const memoEdit = c.querySelector("[data-memoedit]");
    memoEdit && (memoEdit.onclick = () => openMemoQuickEditModal(a));
    const card = c.querySelector("#assign-card");
    if (card) {
      const body = card.querySelector("#assign-body"),
        actions = card.querySelector("#assign-actions");
      wireAssignCards(body, a);applyDetailPermissions(c,a);
      const historyActions = card.querySelector("[data-history-actions]");
      const drawTab = () => {
        const isCurrent = detailTab === "current";
        card.querySelectorAll("[data-atab]").forEach(x => x.classList.toggle("active", x.dataset.atab === detailTab));
        historyObserver?.disconnect();
        if (isCurrent) body.innerHTML = assignCurrentHtml(a);
        else drawHistory(body, a);
        actions.hidden = !isCurrent;
        historyActions.hidden = isCurrent;
        historyActions.querySelector("select").value = historyDir;
        bindActs(body); if (isCurrent) wireAssignCards(body,a); applyDetailPermissions(c,a);
      };
      card.querySelectorAll("[data-atab]").forEach(t => t.onclick = () => { detailTab=t.dataset.atab; drawTab(); });
      historyActions.querySelector("select").onchange = event => {
        if (historyDir === event.target.value) return;
        historyDir = event.target.value;
        card.scrollTop = 0;
        drawTab();
      };
      drawTab();
    }
    const scard = c.querySelector("#stock-card");
  }
  window.AssetRowActions = {
    open(kind,a,after) {
      if (a && (kind === "return" || kind === "move")) return openAssignmentAction(a, 0, kind, after);
      if (!a || a.deleted_at || !canManageAssets()) {
        toast("설정이 변경되었습니다. 잠시 후 다시 시도해주세요."); after?.(); return;
      }
      if(kind==='dispose' && a.status!=='disposed')openDisposeModal(a,after);
      if(kind==='delete')openDeleteAssetModal(a,after);
    }
  };

  if(window.DashboardCases && location.pathname.endsWith('asset-detail.html')){
    const C=window.DashboardCases,D=window.DATA,current=()=>findAsset(currentId());

    const axes={permission:null,status:null,links:null,photos:null,memo:null,extra:null,history:null};
    const apply=next=>{
      if(next==='default')Object.keys(axes).forEach(k=>axes[k]=null);
      else{const axis=next.startsWith('status:')?'status':['manage','view','info','state','both','private'].includes(next)?'permission':next.startsWith('links-')||['retired','inactive'].includes(next)?'links':next.startsWith('photos-')?'photos':next.startsWith('history-')?'history':next.startsWith('extra-')?'extra':'memo';axes[axis]=next;if(['links-return','links-mixed','links-excluded','history-counterpart'].includes(next))axes.permission='state';if(['retired','inactive','links-return','links-mixed','links-excluded','links-many'].includes(next))axes.status='status:assigned';if(['status:stock','status:disposed'].includes(next))axes.links='links-none';}
      selfPreview=null;
      defaultOrder=null;
      C.restore();const a=current();if(!a)return;
      if(next.startsWith('history-'))detailTab='history';
      for(const key of Object.values(axes).filter(Boolean)){
      if(['manage','view','info','state','both','private'].includes(key))C.access(key);
      if(key.startsWith('status:')){a.status=key.split(':')[1];if(['stock','disposed'].includes(a.status)){a.assignments=[];D.links.splice(0,D.links.length,...D.links.filter(p=>!p.includes(a.id)));}else if(!a.assignments?.length)a.assignments=[{employee:'김민수',worksite:null,since:'2026-09-01'}];}
      if(key==='photos-none'){a._photos=[];a.photos=[];a.photo=null;}
      if(key==='photos-many')a._photos=Array.from({length:10},(_,i)=>({id:'DESIGN-PHOTO-'+i,color:['#e5efff','#ffe8df','#d8f3e5'][i%3],at:'2026-09-01 10:00',by:'dana'})),a._primary=0;
      if(key==='memo-none')a.note='';
      if(key==='extra-none')D.categories.find(c=>c.group===a.group&&c.sub===a.sub).extraEnabled=[];
      if(key==='links-none')D.links.splice(0,D.links.length,...D.links.filter(p=>!p.includes(a.id)));
      if(['links-return','links-mixed','links-excluded','links-many','retired','inactive'].includes(key)){
        a.status='assigned';a.assignments=[{employee:key==='inactive'?null:'김민수',worksite:key==='inactive'?'강남점':null,since:'2026-09-01'}];
        D.links.splice(0,D.links.length,...D.links.filter(p=>!p.includes(a.id)));
        const n=key==='links-many'?50:3;
        // Access is selected independently above; linked fixtures preserve it.
        for(let i=key==='links-excluded'?1:0;i<n;i++){
          const b=C.clone(a);b.id='DESIGN-LINK-'+i;b.assetNo='DESIGN-LINK-'+String(i+1).padStart(3,'0');b.product=['그램 16 (2024)','모니터 27인치','휴대용 키보드'][i%3];b._activityLog=[];
          if(key==='links-return'){
            b.status=['assigned','repair','lost'][i];
            b._photos=[];b.photos=[];b.photo=null;
          }
          if(['links-mixed','links-excluded'].includes(key)&&i>0){b.status=i===1?'repair':'lost';b.sub='디자인 권한 '+i;D.categories.push({...C.clone(D.categories.find(c=>c.group===a.group&&c.sub===a.sub)),sub:b.sub,view:i===2?'관리자만':'회사의 모든 구성원',assign:'관리자만',edit:'관리자만'});}
          assets.push(b);D.links.push([a.id,b.id]);
        }
        if(key==='retired')D.targetStatuses.employee['김민수']='retired';
        if(key==='inactive')D.targetStatuses.worksite['강남점']='inactive';
      }
      if (!key.startsWith("history-")) continue;
      const registration = {d:(a.createdAt || "2024-01-01") + " 09:00", who:"dana", script:"자산 등록"};
      if (key === "history-memo") a._activityLog = [{d:"2026-08-28 14:10", who:"dana", script:"자산 정보 수정: 메모 수정",
        before:"<p><strong>금요일 반납</strong></p>", after:'<p>월요일 반납</p><p><a href="https://example.com/guide">안내</a></p>'}, registration];
      if (key === "history-registration") a._activityLog = [registration];
      if (key === "history-many") {
        const events = Array.from({length:24}, (_, i) => ({
          d:"2026-08-28 09:" + String(i).padStart(2,"0"), who:"dana",
          script:"자산 정보 수정: 품목명 수정", before:"검수용 품목 " + i, after:"검수용 품목 " + (i+1)
        }));
        a._activityLog = [...events, registration];
      }
      if (key === "history-profile" || key === "history-profile-limited") {
        if (key === "history-profile-limited") {
          D.historyProfiles["김민수"] = {canViewDetail:false, canViewPhoto:false};
        }
        a._activityLog = [{d:"2026-09-02 17:00", who:"박지훈", script:"배정 관리: 이동", assignmentMove:true,
          previousTarget:{employee:"김민수",since:"2026-08-20"}, nextTarget:{employee:"이서연",since:"2026-09-02"},
          before:"김민수", after:"이서연"}, registration];
      }
      if (key === "history-retired") {
        D.targetStatuses.employee["김민수"] = "retired";
        a._activityLog = [{d:"2026-09-02 17:00", who:"김민수", script:"배정 관리: 반납",
          target:{employee:"김민수"}, before:window.fmtDate("2026-08-20"), after:""}, registration];
      }
      if (key === "history-counterpart") {
        const other = {...C.clone(a), id:"HISTORY-ORIGIN", sub:"이력 조회 제한", product:"사무용 마우스", assetNo:"IT-2024-0016"};
        D.categories.push({...C.clone(window.AssetExtra.category(a)), sub:other.sub, view:"관리자만"});
        assets.push(other);
        const label = linkLabel(other), date = window.fmtDate("2026-08-20");
        const previousTarget = {worksite:"본사", since:"2026-08-20"}, nextTarget = {employee:"김민수", since:"2026-09-01"};
        a._activityLog = [
          {d:"2026-09-04 11:00", who:"dana", script:`배정 관리: 반납 (${label}과 함께)`, originAssetId:other.id, target:nextTarget, before:window.fmtDate(nextTarget.since), after:""},
          {d:"2026-09-04 11:00", who:"dana", script:"자산 연결: 연결 해제(반납)", relatedAssetId:other.id, before:label, after:""},
          {d:"2026-09-01 13:00", who:"dana", script:`배정 관리: 이동 (${label}과 함께)`, originAssetId:other.id, assignmentMove:true, previousTarget, nextTarget, before:date, after:window.fmtDate(nextTarget.since)},
          {d:"2026-08-29 15:00", who:"dana", script:"자산 연결: 연결", relatedAssetId:other.id, before:"", after:label},
          registration
        ];
      }
      }
      render();
    };
    function previewSelfOnly() {
      C.restore();
      const a=current();
      if(!a)return;
      Object.keys(axes).forEach(k=>axes[k]=null);
      axes.permission='view';
      C.access('view');
      window.AssetExtra.category(a).view='특정 관리자/리더';
      window.AssetExtra.category(a).viewTarget={members:[]};
      a.status='assigned';
      a.assignments=[{employee:'김민수',worksite:null,since:'2026-09-01'}];
      selfPreview=a;
      defaultOrder=null;
      render();
    }
    function demoMove(reason) {
      const nav = document.querySelector(".navbtns [aria-label='다음 자산'][data-detail-id]") ||
        document.querySelector(".navbtns [data-detail-id]");
      if (nav) visitDetail(nav.dataset.detailId, reason);
      else toast("이전·다음 자산이 있는 목록에서 확인해주세요.");
    }
    const make=(id,label,reference)=>[id,label,reference,()=>apply(id)];
    window.PrototypeCases.fixture({id:'asset-detail',title:'자산 상세',reference:'Web08·10·11·12',matches:()=>!!current(),summary:()=>`상태: ${STATUS_LABEL[current().status][0]} · 권한: ${{manage:'자산 관리',view:'조회만',info:'정보 수정만',state:'배정 및 상태 관리만',both:'정보 수정·배정 및 상태 관리',private:'비공개 숨김'}[axes.permission]||'기본'} · 연결: ${window.AssetLinks.count(current().id)}건`,groups:[['이전·다음 자산',['self-only-nav']],['조회 불가 안내',['detail-deleted','detail-view-lost','move-deleted','move-view-lost']],['자산 상태',['default',...Object.keys(STATUS_LABEL).map(k=>'status:'+k)]],['권한',['manage','view','info','state','both','private']],['사진·정보',['photos-none','photos-many','memo-none','extra-none']],['연결·배정 대상',['links-none','links-return','links-mixed','links-excluded','links-many','retired','inactive']],['이력',['history-registration','history-many','history-memo','history-profile','history-profile-limited','history-retired','history-counterpart']]],reset:()=>apply('default'),cases:[
      ['self-only-nav','본인 배정 예외 · 이전·다음 비활성','Web08 · Case 2-6 / Web27 · 8번',previewSelfOnly],
      ['detail-deleted','상세 진입 · 삭제·미존재','Web 공통05 · Case 1-1',()=>render('deleted')],
      ['detail-view-lost','상세 진입 · 조회 권한 상실','Web 공통05 · Case 1-2',()=>render('view')],
      ['move-deleted','이전·다음 이동 · 자산 삭제','Web08 · Case 2-5 / 공통05 · Case 1-1',()=>demoMove('deleted')],
      ['move-view-lost','이전·다음 이동 · 조회 권한 상실','Web08 · Case 2-5 / 공통05 · Case 1-2',()=>demoMove('view')],
      make('default','현재 자산 기본 상태','Web08 · 도입부'),...Object.entries(STATUS_LABEL).map(([s,l])=>make('status:'+s,l[0]+' 상태','Web08 · 4번')),
      ...[['manage','자산 관리'],['view','조회만'],['info','정보 수정만'],['state','배정 및 상태 관리만'],['both','정보 수정·배정 및 상태 관리'],['private','비공개 정보 숨김']].map(([s,l])=>make(s,l+' 권한','Web08 · 4~9번')),
      make('photos-none','사진 없음','Web08 · 3번'),make('photos-many','사진 10장·대표 사진','Web08 · 3번'),make('memo-none','메모 없음','Web08 · 9번'),make('extra-none','추가 정보 없음','Web08 · 7번'),
      make('links-none','연결된 자산 없음','Web11 · 1~3번'),make('links-return','반납·이동 · 배정 중·수리/점검 중·분실 함께 처리','Web 공통12 · 1-3번 / 공통13 · 1-6번'),make('links-mixed','연결 자산 조회·배정 및 상태 관리 권한 혼합','Web11 · 3·4번 / 공통12 · 1-4번 / 공통13 · 1-7번'),make('links-excluded','반납·이동 · 연결이 끊어질 자산만 있음','Web 공통12 · Case 1-4-1 / 공통13 · Case 1-7-1'),make('links-many','연결 자산 50개 상한','Web11 · 2번'),make('retired','퇴사 구성원 배정·추가 연결 숨김','Web11 · 5번'),make('inactive','비활성 근무지 배정·추가 연결 숨김','Web11 · 5번'),make('history-registration','자산 등록 이력 1건','Web12 · Case 2-1-1'),make('history-memo','메모 변경 전후 · 본문과 링크','Web12 · Case 2-1-4'),make('history-many','같은 날짜의 이력 20건 초과','Web12 · 1·2번'),
      make('history-profile','수행자·배정 대상 아바타 클릭 · 프로필 팝오버','Web12 · 2-1번'),
      make('history-profile-limited','김민수 · 프로필 상세 조회 제한','Web12 · 2-1번'),
      make('history-retired','퇴사 수행자 · 기본 아바타','Web12 · 2-1번'),make('history-counterpart','조회 불가 자산 · 반납 → 연결 해제','Web12 · 1번 · Case 2-1-2·2-1-6 / 정책09 4.1절')
    ]});
  }
  window.DetailScreen = {
    render
  };
})();
