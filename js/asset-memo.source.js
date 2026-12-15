// Standalone prototype adapter for the dashboard's Tiptap 3.29.2 editor.
// Build: see js/asset-memo-build.md. The generated asset-memo.js has no CDN dependency.
/* 자산 메모 확정 명세 (2026-12-14, 대시보드·직원·리더)
 * - 선택 입력, 저장 가능한 본문 최대 500자. HTML 태그 제외, CharacterCount 기본 UTF-16 집계 유지.
 *   앱은 초과 초안을 유지하고 저장을 막는다. 대시보드는 일반 초과 입력은 차단, 붙여넣기 초과분은 제거(복잡한 구조가 계속 초과하면 전체 차단).
 * - 공백·줄바꿈·빈 문단만 남으면 빈 값 저장. 조회·필터·목록 아이콘도 같은 판정 사용.
 *   체크 목록·인라인 코드·코드 블록·구분선은 보존. 메모의 이미지 삽입·붙여넣기·저장은 지원하지 않음.
 * - 추가/수정 폼은 직접 편집하고 자산 최종 저장 시 반영. 상세는 메모만 별도 저장:
 *   대시보드 센터 모달, 앱 풀스크린 팝업. 기존 권한·폐기 동결 판정은 호출 화면에서 유지.
 * - 정규화한 HTML로 변경 판정: 서식만 변경해도 저장 대상, 원복하면 저장 비활성.
 *   메모 팝업의 취소/ESC는 미저장 변경 시 수정 취소 확인. 대시보드는 Header X 없음,
 *   앱 풀스크린은 기존 X를 유지하고 같은 취소 기준 사용. 폼은 기존 이탈 확인 사용.
 * - 지원 서식 붙여넣기 및 HTML 저장/조회 유지. 이력 비교·표시는 memo-history.js에서 처리, 목록 툴팁은 본문 텍스트.
 * - 링크: 기본 URI 검증·자동 인식, 편집 중 이동 없음, 조회 시 새 탭.
 *   앱은 키보드 위 URL 입력줄, 대시보드는 브라우저 기본 prompt(취소 유지, 빈 URL은 링크 해제). 미지원 내장 미리보기만 URL 모달로 대체.
 * - 저장 콜백 성공 후에만 팝업을 닫음. 예외/Promise 거부/false는 실패로 보고 내용·서식을 보존해 재시도.
 *   저장 중 중복 실행·닫기·추가 편집 방지. 실제 동시 저장은 마지막 성공값 우선(API 구현 계약).
 * - 정적 인메모리 프로토타입. 실제 API/DB·네이티브 키보드·엑셀 생성 구현을 뜻하지 않음.
 */
import { Editor, generateHTML, generateJSON, getSchema } from '@tiptap/core';
import { DOMParser as MemoParser, Slice } from '@tiptap/pm/model';
import StarterKit from '@tiptap/starter-kit';
import { Highlight } from '@tiptap/extension-highlight';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TextAlign } from '@tiptap/extension-text-align';
import { CharacterCount, Placeholder } from '@tiptap/extensions';

const LIMIT = 500;
const base = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }), Highlight,
  TaskList, TaskItem.configure({ nested: true }),
];
const schema = getSchema(base);
// A synthetic final paragraph would change history, bulk text and Select All.
// Keep real empty paragraphs, and keep the cursor target after a divider.
const dashboardExtensions = base.map(ext => ext.name === 'starterKit'
  ? ext.configure({ trailingNode: { notAfter: ['heading','bulletList','orderedList','blockquote','taskList','codeBlock'] } })
  : ext);
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const legacyHTML = value => String(value ?? '').split(/\r?\n/).map(line => `<p>${escape(line)}</p>`).join('');
// Filter before parsing so an image cannot split a paragraph or leave a blank line.
// A template keeps clipboard markup inert, including remote image URLs.
function withoutImages(html) {
  if (!/<(?:img|image|picture|svg|input)\b/i.test(html)) return html;
  const template = document.createElement('template');
  template.innerHTML = html;
  const root = template.content;
  for (const image of root.querySelectorAll('img, picture, svg, image, input[type="image"]')) {
    let parent = image.parentElement;
    image.remove();
    while (parent && !parent.textContent.trim() && !parent.querySelector('hr,img,picture,svg,image')) {
      const next = parent.parentElement;
      parent.remove();
      parent = next;
    }
  }
  return template.innerHTML;
}
// Preserve spreadsheet spaces when loading, counting and reopening a memo.
// The default HTML parser would drop leading, trailing and repeated spaces.
const parseOptions = document.currentScript?.hasAttribute('data-preserve-memo-spaces')
  ? {preserveWhitespace:true} : null;
const parser = MemoParser.fromSchema(schema);
function json(value) {
  const html = withoutImages(value || '<p></p>');
  if (!parseOptions) return generateJSON(html,base);
  const template = document.createElement('template');
  template.innerHTML = html;
  return parser.parse(template.content,parseOptions).toJSON();
}

// Swallow an image-only transfer before the editor can replace a selection
// with an empty slice or fall back to a copied image URL.
function ignoreImageOnly(view, event) {
  const data = event.clipboardData || event.dataTransfer;
  if (!data) return false;
  const html = data.getData('text/html');
  const file = Array.from(data.files).some(f => f.type.startsWith('image/'));
  if (!file && !/<(?:img|image|picture|svg|input\b[^>]*type=["']?image)\b/i.test(html)) return false;
  if (html && hasContent(json(html))) return false;
  event.preventDefault();
  return true;
}
// CharacterCount measures UTF-16 units. Cut the pasted slice before a split
// surrogate pair, preserving marks, the existing suffix and the selection if nothing fits.
function protectPasteBoundary(view, event, slice) {
  const {doc, selection:{from,to}} = view.state;
  const available = LIMIT - doc.textBetween(0,from,undefined,' ').length
    - doc.textBetween(to,doc.content.size,undefined,' ').length;
  if (available < 1) return false;
  const fragment = slice.content;
  const text = fragment.textBetween(0,fragment.size,undefined,' ');
  if (!/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(text.slice(available-1,available+1))) return false;
  if (available === 1) return true;
  let remaining = available - 1, end;
  fragment.descendants((node,pos) => {
    if (end !== undefined) return false;
    if (!node.isLeaf) return;
    const size = node.isText ? node.text.length : 1;
    if (size >= remaining) end = pos + remaining;
    remaining -= size;
  });
  if (end === undefined) return true;
  const prefix = fragment.cut(0,end);
  const clipped = new Slice(prefix,slice.openStart,Slice.maxOpen(prefix).openEnd);
  const tr = view.state.tr.replaceSelection(clipped);
  view.dispatch(tr.scrollIntoView().setMeta('paste',true).setMeta('uiEvent','paste'));
  return true;
}
function hasContent(node) {
  return /\S/.test(node.text || '') || node.type === 'horizontalRule'
    || (node.content || []).some(hasContent);
}
function normalize(value, isHTML = true) {
  const doc = json(isHTML ? value : legacyHTML(value));
  return hasContent(doc) ? generateHTML(doc, base) : '';
}
function bodyText(value) {
  const walk = node => {
    if (node.text) return node.text;
    if (node.type === 'hardBreak') return '\n';
    const separator = ['doc', 'bulletList', 'orderedList', 'taskList', 'listItem', 'taskItem', 'blockquote'].includes(node.type) ? '\n' : '';
    return (node.content || []).map(walk).join(separator);
  };
  return walk(json(value));
}
const plain = value => bodyText(value).trim();
const fromText = value => normalize(value, false);
function count(value) {
  const doc = schema.nodeFromJSON(json(value));
  return doc.textBetween(0, doc.content.size, undefined, ' ').length;
}
const has = value => hasContent(json(value));
const render = value => has(value) ? `<div class="asset-memo-read">${normalize(value)}</div>` : '<span class="muted">—</span>';
const icon = body => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const icons = {
  undo: icon('<path d="M9 5 4 10l5 5M4 10h9a6 6 0 0 1 6 6"/>'),
  redo: icon('<path d="m15 5 5 5-5 5M20 10h-9a6 6 0 0 0-6 6"/>'),
  bold: icon('<path d="M7 4h6a4 4 0 0 1 0 8H7V4Zm0 8h7a4 4 0 0 1 0 8H7v-8Z"/>'),
  italic: icon('<path d="M11 4h8M5 20h8M15 4 9 20"/>'),
  underline: icon('<path d="M6 3v7a6 6 0 0 0 12 0V3M4 21h16"/>'),
  strike: icon('<path d="M17 5c-2-3-10-3-10 2 0 2 2 3 5 4M7 19c3 2 10 2 10-3M3 12h18"/>'),
  highlight: icon('<path d="m15 3 6 6-10 10H5v-6L15 3ZM3 21h11"/>'),
  bulletList: icon('<circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/><path d="M9 5h12M9 12h12M9 19h12"/>'),
  orderedList: icon('<path d="M3 3h2v5M3 8h4M3 13c4-3 5 1 0 4h4M10 5h11M10 12h11M10 19h11"/>'),
  left: icon('<path d="M3 4h18M3 9h12M3 14h18M3 19h12"/>'),
  center: icon('<path d="M3 4h18M6 9h12M3 14h18M6 19h12"/>'),
  right: icon('<path d="M3 4h18M9 9h12M3 14h18M9 19h12"/>'),
  justify: icon('<path d="M3 4h18M3 9h18M3 14h18M3 19h18"/>'),
  blockquote: icon('<path d="M4 3v18M9 5h12M9 11h12M9 17h8"/>'),
  link: icon('<path d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1"/>'),
};
const groups = [
  [['undo','실행 취소'],['redo','다시 실행']],
  [['h1','제목 1'],['h2','제목 2'],['h3','제목 3']],
  [['bold','굵게'],['italic','기울임'],['underline','밑줄'],['strike','취소선'],['highlight','형광펜']],
  [['bulletList','글머리 기호 목록'],['orderedList','번호 매기기 목록']],
  [['left','왼쪽 정렬'],['center','가운데 정렬'],['right','오른쪽 정렬'],['justify','양쪽 정렬']],
  [['blockquote','인용구'],['link','링크']],
];
const mounted = new Map();
function openLinkInput(editor) {
  // Use the common browser prompt; only unsupported embedded previews fall back.
  let value;
  try { value=window.prompt('링크 URL을 입력하세요',editor.getAttributes('link').href || ''); }
  catch { openPreviewLinkInput(editor);return; }
  if(value===null)return;
  const chain=editor.chain().focus().extendMarkRange('link');
  if(value==='')chain.unsetLink().run();else chain.setLink({href:value}).run();
}
function mobileLinkInput(editor, shell) {
  const existing=shell.querySelector('.asset-memo-link-row');
  if(existing){existing.querySelector('input').focus();return;}
  const selection={from:editor.state.selection.from,to:editor.state.selection.to};
  const previous=editor.getAttributes('link').href || '';
  const row=document.createElement('div');
  row.className='asset-memo-link-row';
  row.innerHTML='<label>URL 입력<input type="url" inputmode="url" placeholder="https://" autocomplete="off"></label><button type="button" data-link-apply aria-label="링크 적용">✓</button><button type="button" data-link-cancel aria-label="링크 입력 취소">×</button>';
  shell.querySelector('.asset-memo-toolbar').before(row);
  const input=row.querySelector('input'),apply=row.querySelector('[data-link-apply]');
  const toggle=shell.querySelector('[data-memo-tool="link"]');
  toggle.classList.add('active');toggle.setAttribute('aria-pressed','true');
  const dismiss=()=>{
    row.remove();
    toggle.classList.toggle('active',editor.isActive('link'));
    toggle.setAttribute('aria-pressed',String(editor.isActive('link')));
  };
  const close=()=>{dismiss();editor.chain().focus().setTextSelection(selection).run();};
  function submit(){
    if(apply.disabled)return;
    const href=input.value.trim();
    const command=editor.chain().setTextSelection(selection).extendMarkRange('link');
    if(!(href?command.setLink({href}):command.unsetLink()).run()){input.focus();return;}
    dismiss();editor.commands.focus();
  }
  input.value=previous;apply.disabled=!previous;
  input.oninput=()=>{apply.disabled=!input.value.trim()&&!previous;};
  apply.onclick=submit;row.querySelector('[data-link-cancel]').onclick=close;
  row.onkeydown=event=>{if(event.key==='Escape'||event.key==='Enter'){event.preventDefault();event.stopPropagation();if(event.key==='Escape')close();else submit();}};
  input.focus();input.select();
}
function openPreviewLinkInput(editor) {
  if (document.querySelector('.asset-memo-link-back')) return;
  const back=document.createElement('div');
  back.className='asset-memo-link-back';
  const screen=document.querySelector('.mapp-screen');
  if(screen){const r=screen.getBoundingClientRect();back.style.cssText=`position:absolute;top:${r.top+window.scrollY}px;left:${r.left+window.scrollX}px;width:${r.width}px;height:${r.height}px;`;}
  back.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-label="링크 URL 입력"><h3>링크</h3><div class="body"><div class="field"><label for="asset-memo-link-url">링크 URL을 입력하세요</label><input id="asset-memo-link-url" type="text" placeholder="https://" value="${escape(editor.getAttributes('link').href||'')}"><p class="field-err" data-link-error hidden>유효한 URL이 아닙니다.</p></div></div><div class="foot"><button type="button" class="btn" data-link-cancel>취소</button><button type="button" class="btn primary" data-link-apply>확인</button></div></div>`;
  document.body.append(back);
  const input=back.querySelector('input');
  const close=()=>{document.removeEventListener('keydown',onKey,true);back.remove();if(!editor.isDestroyed)editor.commands.focus();};
  const apply=()=>{
    const value=input.value;
    const chain=editor.chain().focus().extendMarkRange('link');
    const applied=value===''?chain.unsetLink().run():chain.setLink({href:value}).run();
    if(applied)close();else{back.querySelector('[data-link-error]').hidden=false;input.setAttribute('aria-invalid','true');input.focus();}
  };
  function onKey(event){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}else if(event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();apply();}}
  back.querySelector('[data-link-cancel]').onclick=close;
  back.querySelector('[data-link-apply]').onclick=apply;
  // Preview fallback is an input modal: outside click does nothing.
  document.addEventListener('keydown',onKey,true);
  input.focus();input.select();
}
// During editing, use the visible counter, including whitespace that HTML normalization may discard.
function overLimit(value, input) {
  const live = mounted.get(input)?.editor;
  if (live) return live.storage.characterCount.characters() > LIMIT;
  return !!value && value.length > LIMIT && count(value) > LIMIT;
}
function mountTextarea(input) {
  if (!input || mounted.has(input)) return mounted.get(input);
  input.value = normalize(input.value);
  input.removeAttribute('maxlength');
  input.dataset.assetMemoSource = '';
  input.hidden = true;
  const shell = document.createElement('div');
  shell.className = 'asset-memo-editor';
  const mobile=!!input.closest('.asset-memo-mobile,.mapp-screen,.mapp-asset-edit');
  if(mobile)shell.classList.add('asset-memo-app-editor');
  shell.innerHTML = `<div class="asset-memo-toolbar" role="toolbar" aria-label="메모 서식">${groups.map(group => `<div class="asset-memo-tools">${group.map(([key,label]) => `<button type="button" data-memo-tool="${key}" title="${label}" aria-label="${label}"${['undo','redo'].includes(key) ? '' : ' aria-pressed="false"'}>${icons[key] || key.toUpperCase()}</button>`).join('')}</div>`).join('')}</div><div class="asset-memo-body"></div><div class="asset-memo-count" aria-live="polite"><span data-memo-count>0</span><span>/ 500</span></div>`;
  input.after(shell);
  let releaseViewport=()=>{};
  if(mobile){
    const toolbar=shell.querySelector('.asset-memo-toolbar');
    // SDG Rich Text Toolbar: keep history controls pinned while formatting tools scroll.
    const scroll=document.createElement('div');
    scroll.className='memo-tool-scroll';
    scroll.append(...Array.from(toolbar.children).slice(1));
    toolbar.append(scroll);
    shell.append(toolbar);
    const screen=shell.closest('.asset-memo-mobile,.mapp-screen') || shell;
    const viewport=window.visualViewport;
    let hadKeyboard=false;
    const position=()=>{
      if(!shell.classList.contains('is-editing'))return;
      const rect=screen.getBoundingClientRect();
      const bottom=Math.min(rect.bottom,viewport?viewport.offsetTop+viewport.height:innerHeight);
      const panel=screen.querySelector('.asset-memo-panel');
      const footer=panel?.querySelector('footer') || screen.querySelector('.mapp-add-foot');
      const keyboard=viewport && innerHeight-viewport.height>100;
      if(hadKeyboard&&!keyboard&&!shell.querySelector('.asset-memo-link-row')&&shell.contains(document.activeElement)){
        hadKeyboard=false;document.activeElement.blur();return;
      }
      hadKeyboard=!!keyboard;
      if(footer)footer.hidden=!!keyboard;
      const space=footer && !footer.hidden?footer.offsetHeight:0;
      shell.style.setProperty('--memo-left',rect.left+'px');
      shell.style.setProperty('--memo-width',rect.width+'px');
      shell.style.setProperty('--memo-bottom',Math.max(0,innerHeight-bottom+space)+'px');
    };
    const stop=()=>{screen.querySelector('.asset-memo-panel footer,.mapp-add-foot')?.removeAttribute('hidden');viewport?.removeEventListener('resize',position);viewport?.removeEventListener('scroll',position);window.removeEventListener('resize',position);};
    releaseViewport=stop;
    shell.addEventListener('focusin',()=>{
      shell.classList.add('is-editing');position();
      const form=shell.closest('.mapp-add-body');
      if(form)requestAnimationFrame(()=>{
        if(!shell.isConnected)return;
        const boundary=shell.querySelector('.asset-memo-link-row')||toolbar;
        const gap=shell.getBoundingClientRect().bottom-boundary.getBoundingClientRect().top+8;
        if(gap>0)form.scrollTop+=gap;
      });
      viewport?.addEventListener('resize',position);viewport?.addEventListener('scroll',position);window.addEventListener('resize',position);});
    shell.addEventListener('focusout',event=>{
      if(shell.contains(event.relatedTarget))return;
      requestAnimationFrame(()=>{if(!shell.contains(document.activeElement)&&!shell.querySelector('.asset-memo-link-row')){shell.classList.remove('is-editing');stop();}});
    });
  }
  const refresh = editor => {
    const length = editor.storage.characterCount.characters();
    shell.querySelector('[data-memo-count]').textContent = length;
    if (mobile) {
      const invalid = length > LIMIT;
      shell.classList.toggle('is-over-limit', invalid);
      shell.querySelector('[data-memo-content]')?.setAttribute('aria-invalid', String(invalid));
    }
    shell.querySelectorAll('[data-memo-tool]').forEach(button => {
      const key = button.dataset.memoTool;
      if (key === 'undo' || key === 'redo') button.disabled = !editor.can()[key]();
      else {
        const active = key==='link' && shell.querySelector('.asset-memo-link-row') ? true : /^h[123]$/.test(key) ? editor.isActive('heading',{level:Number(key[1])})
          : ['left','center','right','justify'].includes(key) ? editor.isActive({textAlign:key}) : editor.isActive(key);
        button.classList.toggle('active',active);
        button.setAttribute('aria-pressed',String(active));
      }
    });
  };
  const editor = new Editor({
    element: shell.querySelector('.asset-memo-body'),
    extensions: [...(mobile ? base : dashboardExtensions), Placeholder.configure({placeholder:'입력'}), CharacterCount.configure({limit:mobile ? null : LIMIT,autoTrim:false})],
    content: input.value || '<p></p>',
    parseOptions: parseOptions || {},
    editorProps: {
      attributes: { role:'textbox', 'aria-label':'메모', 'aria-multiline':'true', 'data-memo-content':'' },
      handleDOMEvents: { paste: ignoreImageOnly, drop: ignoreImageOnly },
      handlePaste: mobile ? undefined : protectPasteBoundary,
      transformPastedHTML: withoutImages,
    },
    onUpdate: ({editor: instance}) => {
      const next = normalize(instance.getHTML());
      if (mobile || next !== input.value) { input.value=next; input.dispatchEvent(new Event('input',{bubbles:true})); }
    },
    onTransaction: ({editor:instance}) => refresh(instance),
  });
  shell.querySelector('.asset-memo-toolbar').addEventListener('mousedown',event=>event.preventDefault());
  shell.querySelectorAll('[data-memo-tool]').forEach(button=>button.addEventListener('click',()=>{
    const key=button.dataset.memoTool, chain=editor.chain().focus();
    if (key==='link') {
      if(mobile)mobileLinkInput(editor,shell);else openLinkInput(editor);
    } else if (/^h[123]$/.test(key)) chain.toggleHeading({level:Number(key[1])}).run();
    else if (!mobile && key==='blockquote' && editor.isActive(key) && editor.state.selection.from===0) {
      // Lift the selected paragraphs inside the quote, not the entire document node.
      chain.setTextSelection(editor.state.selection).toggleBlockquote().run();
    }
    else if (!mobile && key==='left') chain.unsetTextAlign().run();
    else if (['left','center','right','justify'].includes(key)) chain.setTextAlign(key).run();
    else if (key==='undo'||key==='redo') chain[key]().run();
    else chain[`toggle${key[0].toUpperCase()+key.slice(1)}`]().run();
  }));
  const api={editor,shell,setValue(value){
    const next=normalize(value);
    // Loading/resetting a form value starts a fresh session; it must not become undoable user input.
    if (next!==normalize(editor.getHTML())) { api.destroy();input.value=next;return mountTextarea(input); }
    input.value=next; refresh(editor);
  },destroy(){releaseViewport();editor.destroy();shell.remove();mounted.delete(input);}};
  mounted.set(input,api);
  refresh(editor);
  return api;
}
function confirmDiscard(back,onDiscard) {
  if (back.querySelector('.asset-memo-discard')) return;
  const confirm=document.createElement('div');
  confirm.className='asset-memo-discard';
  confirm.innerHTML='<div class="modal" role="alertdialog" aria-modal="true" aria-label="수정 취소 확인"><h3>수정을 취소하시겠습니까?</h3><div class="body">취소할 경우 수정한 내용이 저장되지 않습니다.</div><div class="foot"><button type="button" class="btn" data-stay>취소</button><button type="button" class="btn primary" data-discard>확인</button></div></div>';
  back.append(confirm);
  confirm.querySelector('[data-stay]').onclick=()=>confirm.remove();
  confirm.querySelector('[data-discard]').onclick=onDiscard;
}
function open({value='',back,mobile=false,plainTextOnly=false,onSave,onSaveError}) {
  // Bulk row drafts are literal text. Never interpret spreadsheet input as HTML.
  if (plainTextOnly) value=fromText(value);
  const savedValue = plainTextOnly ? bodyText : normalize;
  const overlay=back||document.createElement('div');
  overlay.classList.add('asset-memo-back');
  overlay.classList.toggle('asset-memo-mobile',mobile);
  if (!back) {overlay.style.zIndex=340;document.body.append(overlay);}
  overlay.innerHTML=`<section class="asset-memo-panel" role="dialog" aria-modal="true" aria-label="메모 수정"><header><h3>메모 수정</h3>${mobile ? `<button type="button" class="asset-memo-close" aria-label="닫기">${icon('<path d="m6 6 12 12M18 6 6 18"/>')}</button>` : ''}</header><div class="asset-memo-panel-body"><textarea aria-label="메모 입력">${escape(value)}</textarea><p class="muted" data-save-error role="alert" hidden></p></div><footer><button type="button" class="btn" data-cancel>취소</button><button type="button" class="btn primary" data-save disabled>저장</button></footer></section>`;
  const input=overlay.querySelector('textarea');mountTextarea(input);
  const initial=savedValue(input.value), save=overlay.querySelector('[data-save]');
  let saving=false;
  const error=overlay.querySelector('[data-save-error]');
  const dirty=()=>savedValue(input.value)!==initial;
  const historyKey=mobile?'asset-memo-'+Date.now():null;
  const holdPage=()=>history.pushState({...history.state,assetMemo:historyKey},'');
  const close=()=>{
    document.removeEventListener('keydown',onKey,true);
    window.removeEventListener('popstate',onBack);
    mounted.get(input)?.destroy();overlay.remove();
    if(mobile&&history.state?.assetMemo===historyKey)history.back();
  };
  const requestClose=()=>{if(!saving)dirty()?confirmDiscard(overlay,close):close();};
  function onBack(){
    if(!overlay.isConnected||history.state?.assetMemo===historyKey)return;
    const linkCancel=overlay.querySelector('[data-link-cancel]');
    const confirm=overlay.querySelector('.asset-memo-discard');
    if(!saving&&!dirty()&&!linkCancel&&!confirm){close();return;}
    holdPage();
    if(linkCancel)linkCancel.click();else if(confirm)confirm.remove();else requestClose();
  }
  function onKey(event){if(event.key!=='Escape'||document.querySelector('.asset-memo-link-back')||overlay.querySelector('.asset-memo-link-row'))return;event.preventDefault();event.stopImmediatePropagation();const confirm=overlay.querySelector('.asset-memo-discard');if(confirm)confirm.remove();else requestClose();}
  input.addEventListener('input',()=>save.disabled=saving||!dirty()||overLimit(input.value,input));
  const cancel=overlay.querySelector('[data-cancel]');
  if(mobile)cancel.remove();else cancel.onclick=requestClose;
  const closeButton=overlay.querySelector('.asset-memo-close');
  if(closeButton)closeButton.onclick=requestClose;
  // Input modal: backdrop clicks never dismiss or request exit confirmation.
  // onSave is a commit boundary: failure must not remove the editor or the draft.
  // Current screens save in memory. Real API callers must reject/return false on failure,
  // and update the asset/activity only after a confirmed successful save.
  save.onclick=async()=>{
    if(save.disabled||saving||overLimit(input.value,input))return;
    const api=mounted.get(input);if(!api)return;
    const next=normalize(input.value);
    const controls=[...overlay.querySelectorAll('button')].map(button=>({button,disabled:button.disabled}));
    saving=true;error.hidden=true;
    overlay.setAttribute('aria-busy','true');
    api.editor.setEditable(false);
    overlay.querySelectorAll('button').forEach(button=>button.disabled=true);
    try {
      if(await onSave(plainTextOnly ? bodyText(next) : next)===false)throw new Error('Memo save rejected');
      close();
    } catch {
      if (onSaveError) onSaveError();
      else {error.textContent='저장하지 못했습니다. 다시 시도해주세요.';error.hidden=false;}
    } finally {
      saving=false;
      if(overlay.isConnected&&!api.editor.isDestroyed){
        overlay.removeAttribute('aria-busy');
        api.editor.setEditable(true);
        controls.forEach(({button,disabled})=>button.disabled=disabled);
        save.disabled=!dirty()||overLimit(input.value,input);
      }
    }
  };
  document.addEventListener('keydown',onKey,true);
  if(mobile){holdPage();window.addEventListener('popstate',onBack);}
  return overlay;
}
const syncTextarea=input=>{const api=mounted.get(input);if(api)api.setValue(input.value);};
window.AssetMemo={normalize,plain,fromText,has,count,overLimit,render,mountTextarea,syncTextarea,open};
// Seed notes are plain text; an explicit marker prevents interpreting literal '<...>' as HTML.
for(const asset of window.DATA?.assets || []) {
  if(asset.note)asset.note=normalize(asset.note,asset._noteFormat==='html');
  asset._noteFormat='html';
}
// Form pages are recreated by the existing app renderer. Release only detached editors.
new MutationObserver(()=>{for(const [input,api] of mounted)if(!input.isConnected)api.destroy();}).observe(document.documentElement,{childList:true,subtree:true});
