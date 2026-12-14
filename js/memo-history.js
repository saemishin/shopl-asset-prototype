// Reduce the saved editor document to the content compared in asset history.
(() => {
  const block = 'p,h1,h2,h3,pre';
  function content(value) {
    const template = document.createElement('template');
    template.innerHTML = window.AssetMemo.normalize(value || '');
    const parts = [];
    let hasBlock = false;
    function text(value, href = '') {
      if (!value) return;
      const last = parts[parts.length - 1];
      if (last && last.href === href) last.value += value;
      else parts.push({ value, href });
    }
    function walk(node, href = '') {
      if (node.nodeType === Node.TEXT_NODE) { text(node.data, href); return; }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.matches(block)) {
        if (hasBlock) text('\n');
        hasBlock = true;
      }
      if (node.matches('br')) text('\n');
      else {
        const link = node.matches('a') ? node.getAttribute('href') || '' : href;
        node.childNodes.forEach(child => walk(child, link));
      }
    }
    template.content.childNodes.forEach(node => walk(node));
    return parts;
  }
  function includesChange(entry) {
    return entry.script !== '자산 정보 수정: 메모 수정' ||
      JSON.stringify(content(entry.before)) !== JSON.stringify(content(entry.after));
  }
  function render(value) {
    const parts = content(value);
    if (!parts.length) return '없음';
    const box = document.createElement('span');
    box.style.whiteSpace = 'pre-wrap';
    box.style.overflowWrap = 'anywhere';
    for (const part of parts) {
      box.append(part.value);
      if (part.href && part.href !== part.value) box.append(' (' + part.href + ')');
    }
    return box.outerHTML;
  }
  window.MemoHistory = { includesChange, render };
})();
