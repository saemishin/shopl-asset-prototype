(function () {
  const ASSET_MGMT_FLAG_KEY = "shopl_proto_assetMgmtUse",
    COMPANY_PLAN_KEY = "shopl_proto_companyPlan",
    QA_PLAN = new URLSearchParams(location.search).get("plan");
  let reviewPlan=null, reviewUse=null;
  let reviewCase = null;
  function canChangeSetting() {
    const role = new URLSearchParams(location.search).get("role") || window.AssetPrototypeActor.role;
    return reviewCase !== "leader" && role === "admin";
  }
  function companyPlan() {
    if(reviewPlan!==null)return reviewPlan;
    return QA_PLAN || localStorage.getItem(COMPANY_PLAN_KEY) || "Enterprise";
  }
  function assetPlanEligible() {
    return ["Pro", "Enterprise", "Trial"].includes(companyPlan());
  }
  function assetMgmtOn() {
    return assetPlanEligible() && (reviewUse===null?localStorage.getItem(ASSET_MGMT_FLAG_KEY) !== "0":reviewUse);
  }
  function setAssetMgmtOn(v) {
    if(reviewPlan!==null){reviewUse=!!v;return;}
    localStorage.setItem(ASSET_MGMT_FLAG_KEY, v ? "1" : "0");
  }
  function toast(msg) {
    const t = document.createElement("div");
    t.textContent = msg, t.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);background:#1b1d1f;color:#fff;padding:10px 16px;border-radius:8px;font-size:12.5px;z-index:300", document.body.appendChild(t), setTimeout(() => t.remove(), 1800);
  }
  function confirmModal(title, body, onOk) {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <div class="body" style="padding-top:20px">
          <p style="font-size:14px;font-weight:700;margin-bottom:6px">${title}</p>
          ${body ? `<p class="hint" style="margin-top:0">${body}</p>` : ""}
        </div>
        <div class="foot">
          <button class="btn" data-cclose>취소</button>
          <button class="btn primary" data-cok>확인</button>
        </div>
      </div>`, cb.querySelector("[data-cclose]").onclick = () => cb.remove(), cb.querySelector("[data-cok]").onclick = () => {
      cb.remove(), onOk();
    }, document.body.appendChild(cb);
  }
  function openTurnOnInfoModal() {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:420px">
        <div class="body" style="padding-top:20px">
          <p style="font-size:16px;font-weight:700;margin-bottom:14px">사용함으로 설정되었습니다.</p>
          <p class="hint" style="margin-top:0">설정 페이지로 이동하여 우리 회사에 꼭 맞는 환경을 만들어보세요.</p>
          <button type="button" class="ufs-goto-link" data-goto-settings>설정하러 가기</button>
        </div>
        <div class="foot">
          <button class="btn primary" data-cok>확인</button>
        </div>
      </div>`, cb.querySelector("[data-cok]").onclick = () => cb.remove(), cb.querySelector("[data-goto-settings]").onclick = () => {
      location.href = "settings.html";
    }, document.body.appendChild(cb);
  }
  function openUpgradeModal() {
    const cb = document.createElement("div");
    cb.className = "modal-back", cb.style.zIndex = 340, cb.innerHTML = `
      <div class="modal" style="width:380px">
        <div class="body" style="padding-top:24px">
          <p style="font-size:16px;font-weight:700;margin-bottom:24px">Pro 요금제부터 사용할 수 있습니다.</p>
          <p class="hint" style="margin-top:0">자산 관리 기능을 사용하려면 요금제를 업그레이드해주세요.</p>
        </div>
        <div class="foot">
          <button class="btn primary" data-cok>업그레이드 →</button>
        </div>
      </div>`, cb.querySelector("[data-cok]").onclick = () => cb.remove(), document.body.appendChild(cb);
  }
  const HELP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 4.6-1.4c.6.9.3 1.7-.4 2.3-.7.6-1.2 1-1.2 2.1"/><path d="M12 17h.01"/></svg>',
    TABS = [{
      key: "attendance", label: "출퇴근 및 방문"
    }, {
      key: "payroll", label: "급여"
    }, {
      key: "document",
      label: "문서"
    }, {
      key: "communication",
      label: "커뮤니케이션"
    }, {
      key: "psi",
      label: "매장 데이터 수집"
    }, {
      key: "goal",
      label: "목표 및 평가"
    }, {
      key: "expense", label: "비용"
    }, {
      key: "asset",
      label: "자산"
    }];
  function cardHtml({
    title,
    help,
    detail,
    planBadge,
    desc
  }, isOn, extraAttrs) {
    return `
      <div class="ufs-row"${extraAttrs || ""}>
        <div class="ufs-illust" aria-hidden="true"></div>
        <div class="ufs-body">
          <div class="ufs-title-row">
            <span class="ufs-title">${title}</span>
            ${help ? `<button type="button" class="ufs-help" data-tip="도움말" aria-label="도움말">${HELP_ICON}</button>` : ""}
            ${planBadge ? `<span class="ufs-plan-badge">${planBadge}</span>` : detail ? `<button type="button" class="ufs-detail" data-detail${isOn ? "" : " disabled"}>상세 설정 ↗</button>` : ""}
          </div>
          <ul class="ufs-desc">${desc.map(d => `<li>${d}</li>`).join("")}</ul>
        </div>
        <button type="button" class="toggle-switch ufs-switch${isOn ? " on" : ""}" data-toggle ${canChangeSetting() ? "" : "disabled"} role="switch" aria-checked="${isOn}" aria-label="${title} 사용 여부"><span class="toggle-knob"></span></button>
      </div>`;
  }
  function render() {
    const c = document.getElementById("content"),
      state = {
        tab: new URLSearchParams(location.search).get("tab") || "asset"
      };
    function bodyHtml() {
      if (state.tab === "asset") {
        const on = assetMgmtOn();
        return cardHtml({
          title: "자산 관리",
          help: !1,
          detail: !0,
          planBadge: ["Pro", "Enterprise"].includes(companyPlan()) ? "" : "Pro",
          desc: ["회사가 보유한 자산을 등록하고 배정 현황을 관리하는 기능입니다.", "자산을 분류하고, 구성원·근무지에 배정하거나 상태를 관리할 수 있습니다."]
        }, on, ' data-asset-mgmt-row="1"');
      }
      return '<div class="mdetail-placeholder">이 탭은 자산관리 기능 스코프 밖 — 디스크립션에서 설명 예정</div>';
    }
    function draw() {
      c.innerHTML = `
        <div class="ufs-panel"><div class="ufs-tabs">
          ${TABS.map(t => `<button class="ufs-tab ${state.tab === t.key ? "active" : ""}" data-ufs-tab="${t.key}">${t.label}</button>`).join("")}
        </div>
        ${bodyHtml()}</div>`, c.querySelectorAll("[data-ufs-tab]").forEach(b => b.onclick = () => {
        state.tab = b.dataset.ufsTab, draw();
      });
      const assetRow = c.querySelector("[data-asset-mgmt-row]");
      if (assetRow) {
        assetRow.querySelector("[data-toggle]").onclick = () => {
          if (!assetPlanEligible()) {
            openUpgradeModal();
            return;
          }
          const nextValue = !assetMgmtOn();
          const title = nextValue ? "사용함으로 설정하시겠습니까?" : "사용 안 함으로 설정하시겠습니까?";
          const message = nextValue ? "" : "사용 안 함으로 설정할 경우 '자산' 메뉴가 비노출 되며, 직원들이 앱에서 더 이상 자산을 관리할 수 없게 됩니다.";
          confirmModal(title, message, () => {
            if (!canChangeSetting()) return;
            try {
              if (reviewCase === "save-error") throw new Error("Simulated save failure");
              setAssetMgmtOn(nextValue);
            } catch {
              toast("에러가 발생하였습니다. 잠시 후 다시 시도해보세요.");
              return;
            }
            toast("상태가 변경되었습니다.");
            draw();
            Shell.refreshNav({ active: "features" });
            if (nextValue) openTurnOnInfoModal();
          });
        };
        const detailBtn = assetRow.querySelector("[data-detail]");
        detailBtn && (detailBtn.onclick = () => {
          if (assetMgmtOn()) location.href = "settings.html";
        });
      }
    }
    draw();
  }

  if(window.PrototypeCases){
    function apply(plan, on, scenario = null) {
      reviewPlan = plan;
      reviewUse = on;
      reviewCase = scenario;
      render();
      Shell.refreshNav({ active: "features" });
    }
    window.PrototypeCases.fixture({id:'feature-settings',title:'기능 설정 > 자산',reference:'Web29',matches:()=>!!document.querySelector('[data-asset-mgmt-row]'),reset:()=>apply(null,null),cases:[
      ['on','Enterprise · 상세 설정 활성','Case 2-1-3',()=>apply('Enterprise',true)],
      ['off','Pro · 상세 설정 비활성','Case 2-1-2',()=>apply('Pro',false)],
      ['lite','Lite · 업그레이드 안내','Case 2-1-1 · 2-2-1',()=>apply('Lite',false)],
      ['trial','무료 체험 ON · Pro 배지','Case 2-1-4 · 2-2-3',()=>apply('Trial',true)],
      ['trial-off','무료 체험 OFF · Pro 배지','Case 2-1-4 · 2-2-2',()=>apply('Trial',false)],
      ['leader','자산 관리 권한을 가진 리더','Policy02 · 3절',()=>apply('Enterprise',true,'leader')],
      ['save-error','사용 설정 저장 실패','Case 2-2-4',()=>apply('Pro',false,'save-error')]
    ]});
  }
  window.FeatureSettingsScreen = {
    assetMgmtOn,
    render
  };
})();
