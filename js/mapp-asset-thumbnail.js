// App lists and detail. The server fallback is display-only and never enters assetPhotos.
window.AssetThumbnail = (() => {
  const empty = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM6 18h12v-3l-3.5-4-3.8 4.5-2.3-2.1L6 16ZM7 8a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z"/></svg>';
  const retry = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4v6h-6M20 10A8 8 0 1 0 19 16"/></svg>';
  // Stand-in for the default thumbnail configured in the dashboard.
  const sample = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="white"/><path d="M7 45h50l-3 3H10z" fill="#a9adb3"/><rect x="10" y="16" width="44" height="30" rx="2" fill="#c8cbd0"/><path d="M11 17h42v27H11z" fill="#dedfe2"/><path d="M12 17h40L12 42z" fill="#eef0f2"/><circle cx="32" cy="31" r="2" fill="#a9adb3"/></svg>');
  const failedOnce = new Set();
  const esc = value=>window.AssetExtra.esc(String(value));
  function html(asset, className="mapp-thumb") {
    const photos=window.assetPhotos(asset);
    const photo=photos[asset._primary || 0];
    const fallback = Object.hasOwn(window.DATA,"defaultAssetThumbnail") ? window.DATA.defaultAssetThumbnail : sample;
    const url = photo ? photo.src : Object.hasOwn(asset,"defaultThumbnail") ? asset.defaultThumbnail : fallback;
    const marker = 'class="'+className+' asset-image" data-thumb-id="'+esc(asset.id)+'"';
    if (photo && !Object.hasOwn(photo,"src") && photo.color)
      return '<span '+marker+' style="background:'+esc(photo.color)+'"></span>';
    if (!url) return '<span '+marker+' data-thumb-empty>'+empty+'</span>';
    const src = failedOnce.has(asset.id) ? 'data:image/png;base64,AA==' : url;
    return '<span '+marker+'><img alt="" data-asset-image src="'+esc(src)+'"></span>';
  }
  function setFailure(host) {
    const btn=host.closest("button");
    const control=btn || host;
    if (btn) {
      host.dataset.originalLabel=btn.getAttribute("aria-label") || "";
      host.dataset.wasDisabled=String(btn.disabled);
      btn.disabled=false;
    } else {
      host.tabIndex=0;
      host.setAttribute("role","button");
    }
    control.setAttribute("aria-label","자산 이미지 다시 불러오기");
    control.dataset.thumbRetry=host.dataset.thumbId;
    host.innerHTML=retry;
  }
  document.addEventListener("error",e=>{
    if (!e.target.matches?.("img[data-asset-image]") || !e.target.isConnected) return;
    setFailure(e.target.parentElement);
  },true);
  function reload(e) {
    if (e.type==="keydown" && !["Enter"," "].includes(e.key)) return;
    const control=e.target.closest?.("[data-thumb-retry]");
    if (!control) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (control.hasAttribute("aria-busy")) return;
    const id=control.dataset.thumbRetry;
    const asset=window.DATA.assets.find(a=>a.id===id);
    const host=control.matches("[data-thumb-id]")?control:control.querySelector("[data-thumb-id]");
    if (!asset || !host) return;
    failedOnce.delete(id);
    control.setAttribute("aria-busy","true");
    const next=document.createElement("template");
    next.innerHTML=html(asset,host.classList.contains("thumb")?"thumb":"mapp-thumb");
    const image=next.content.querySelector("img");
    const finish=success=>{
      if(!host.isConnected)return;
      control.removeAttribute("aria-busy");
      if (!success) return;
      delete control.dataset.thumbRetry;
      if (host!==control) {
        control.setAttribute("aria-label",host.dataset.originalLabel);
        control.disabled=host.dataset.wasDisabled==="true";
      }
      host.replaceWith(next.content);
    };
    if (!image) return finish(true);
    const probe=new Image();
    probe.onload=()=>finish(true);
    probe.onerror=()=>finish(false);
    probe.src=image.getAttribute("src");
  }
  document.addEventListener("click",reload,true);
  document.addEventListener("keydown",reload,true);
  return {html,failedOnce};
})();
