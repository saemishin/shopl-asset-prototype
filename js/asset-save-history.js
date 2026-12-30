// 기존 기록 함수가 맨 앞에 넣은 활동을 같은 저장에서 먼저 생긴 활동 뒤로 옮긴다.
// 저장 단위로만 묶어 발생 시각이 같은 별도 저장의 순서는 바꾸지 않는다.
window.assetSaveHistory = function (log) {
  const counts = new Map();
  return (asset, entry) => {
    const count = counts.get(asset) || 0;
    const previous = asset._activityLog?.[0];
    log(asset, count ? { ...entry, d: previous.d } : entry);
    const history = asset._activityLog;
    if (!history?.length || history[0] === previous) return;
    if (count) history.splice(count, 0, history.shift());
    counts.set(asset, count + 1);
  };
};
