// Web 공통11. 초안 유무와 확인 후 돌아갈 위치는 호출 화면이 결정한다.
(() => {
  const messages = {
    edit:     [1, "수정을 취소하시겠습니까?", "취소할 경우 수정한 내용이 저장되지 않습니다."],
    create:   [2, "취소하시겠습니까?", "취소 시 편집한 내용이 저장되지 않습니다."],
    navigate: [3, "페이지를 벗어나시겠습니까?", "페이지를 벗어날 경우 편집한 내용이 저장되지 않습니다."]
  };

  window.confirmAssetExit = function (kind, onLeave) {
    if (document.querySelector(".asset-exit")) return;
    const [number, title, description] = messages[kind];
    const trigger = document.activeElement;
    const back = document.createElement("div");
    back.className = "modal-back asset-exit";
    back.dataset.exitCase = number;
    back.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true"
        aria-labelledby="asset-exit-title" aria-describedby="asset-exit-warning">
      <h3 id="asset-exit-title">${title}</h3>
      <div id="asset-exit-warning" class="body">${description}</div>
      <div class="foot">
        <button type="button" class="btn" data-stay>취소</button>
        <button type="button" class="btn primary" data-discard>확인</button>
      </div>
    </div>`;
    const stay = back.querySelector("[data-stay]");
    const discard = back.querySelector("[data-discard]");
    stay.onclick = () => {
      back.remove();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
    discard.onclick = () => {
      back.remove();
      onLeave();
    };
    back.onkeydown = e => {
      if (e.key !== "Tab") return;
      e.preventDefault();
      (document.activeElement === stay ? discard : stay).focus();
    };
    document.body.append(back);
    stay.focus({ preventScroll: true });
  };
})();
