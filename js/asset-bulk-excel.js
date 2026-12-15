// Local workbook reader for the prototype. No upload, remote calls or formula execution.
// SheetJS CE https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js (Apache 2.0).
importScripts("vendor/xlsx-0.20.3.full.min.js");

// A deterministic stand-in for company column matching, using one worksheet only.
const key = value => String(value ?? "").replace(/[\s*]/g, "").replace(/\(YYYY.*?\)/i,"").toLowerCase();
const fields = {
  group:["대분류"], sub:["소분류"], product:["품목명","품목","자산명","제품명"],
  assetNo:["고유관리번호","관리번호","자산번호"], expiry:["유효기한"],
  tags:["태그"], serial:["S/N","시리얼번호","일련번호"], imei:["IMEI"],
  manufactured:["제조연월"], purchaseDate:["구매연월"], price:["구매가격","구매가"],
  note:["메모","비고","메모내용","note","memo","remarks"]
};
function readRows(book, method, extras) {
  const names = new Map();
  for (const [field, labels] of Object.entries(fields)) {
    for (const label of method === "template" ? labels.slice(0,1) : labels) names.set(key(label),field);
  }
  let best;
  for (const name of method === "template" ? book.SheetNames.slice(0,1) : book.SheetNames) {
    const sheet = book.Sheets[name];
    if (!sheet || !sheet["!ref"]) continue;
    const rows = XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,blankrows:false});
    for (const [index, header] of rows.entries()) {
      const columns = new Map();
      header.forEach((v,i) => {
        const field = names.get(key(v));
        if (field && !columns.has(field)) columns.set(field,i);
      });
      if (!columns.size) continue;
      const score = columns.size + (columns.has("product") ? 4 : 0);
      if (!best || score > best.score) best = {rows,index,header,columns,score};
    }
  }
  if (!best || (method==="template" && !["group","sub","product","note"].every(k=>best.columns.has(k)))) throw Error("header");
  const {rows,index,header,columns} = best;
  const data = rows.slice(index+1).filter(row=>row.some(v=>String(v??"").trim()));
  if (data.length > 3000) return {error:"rows"};
  const extraColumns = extras.map(f=>[f.id,header.findIndex(v=>key(v)===key(f.name))]).filter(([,i])=>i>=0);
  return {rows:data.map(row=>{
    const result = {extraValues:{}};
    for (const [field,i] of columns) {
      const value = row[i] ?? "";
      const date = ["expiry","manufactured","purchaseDate"].includes(field);
      if (date && typeof value==="number" && value<100000) {
        result[field] = XLSX.SSF.format(field==="expiry"?"yyyy.mm.dd":"yyyy.mm",value);
      } else {
        const text = String(value);
        result[field] = field==="note" ? text : text.trim();
      }
    }
    for (const [id,i] of extraColumns) result.extraValues[id] = String(row[i]??"");
    result.category = [result.group||"",result.sub||""].join("/");
    return result;
  })};
}
self.onmessage = async ({data:{file,method,extras}}) => {
  try {
    const book = XLSX.read(await file.arrayBuffer(),{
      type:"array",cellHTML:false,cellFormula:false,cellText:false,
      sheets:method==="template"?0:undefined, dense:true
    });
    self.postMessage(readRows(book,method,extras));
  } catch {
    self.postMessage({error:"file"});
  }
};
