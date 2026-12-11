/* 한국어판 생성 도구. GPL-3.0-only. 원본 소스(동일 커밋)에 적용합니다. */
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript");
const root = path.resolve(__dirname, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(root, "i18n/ko.json"), "utf8"));
const file = path.join(root, "src/frontend.ts");
const orig = fs.readFileSync(file, "utf8");
if (orig.includes("/* AUTO-REFINE-KO GENERATED */")) throw new Error("이미 한국어화된 소스입니다. 원본 frontend.ts를 먼저 복원하세요.");
const sf = ts.createSourceFile(file, orig, ts.ScriptTarget.Latest, true);
let edits = [];
function replace(start,end,s){ edits.push({start,end,s}); }
function wrap(n,fn="koUi"){if(n)replace(n.getStart(sf),n.getEnd(),fn+"("+n.getText(sf)+")");}
function text(n){return n?.getText(sf)||"";}
// Only translate presentation values. Do not translate source messages, prompt bodies,
// presets, model/connection names, stored keys, selectors, option values or identifiers.
function isLiteralDisplay(n) {
  if (!n) return false;
  if (ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)) return !!catalog[n.text];
  if (ts.isParenthesizedExpression(n)) return isLiteralDisplay(n.expression);
  if (ts.isConditionalExpression(n)) return isLiteralDisplay(n.whenTrue)||isLiteralDisplay(n.whenFalse);
  if (ts.isBinaryExpression(n) && n.operatorToken.kind===ts.SyntaxKind.PlusToken)
    return isLiteralDisplay(n.left)||isLiteralDisplay(n.right);
  return false;
}
let count=0;
function walk(n){
  if(ts.isCallExpression(n)){
    const f=text(n.expression), a=n.arguments;
    if(f==="el"&&a[2]){
      // Literal UI expressions and known metadata sinks, never the actual reply/diff.
      const v=text(a[2]), cl=text(a[1]);
      if(isLiteralDisplay(a[2]) ||
        /^(?:f|s|p|m|t|o|one|spec)\.(?:label|hint|what|why|without|title)$/.test(v) ||
        /^(?:shown\.text|a\.text|now\.text|lab|label|title|hint|pill|blockLabel\(b\)|switchLabel\(\))$/.test(v) ||
        /arf-(?:hint|said|statusline|cardh|btngroup-h|note|pill|lab)/.test(cl)&& !/^(?:before|after|p\.text|whole|raw|readable\()/.test(v))
        {wrap(a[2]);count++;}
    } else if(f.endsWith(".setAttribute") && a[0]?.text==="aria-label" && a[1]) {wrap(a[1]);count++;}
    else if(f==="document.createTextNode"&&isLiteralDisplay(a[0])){wrap(a[0]);count++;}
    else if(f==="showModal"||f.endsWith(".showModal")||f.endsWith(".showConfirm")||f.endsWith(".registerDrawerTab")||f.endsWith(".registerInputBarAction")){
      if(a[0]&&ts.isObjectLiteralExpression(a[0])) for(const p of a[0].properties) if(ts.isPropertyAssignment(p)&&["title","message","description","shortName","label","confirmLabel"].includes(text(p.name)))wrap(p.initializer);
    }
  }
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken){
    const lhs=text(n.left),rhs=text(n.right);
    if(/\.(?:title|placeholder)$/.test(lhs))wrap(n.right);
    else if(/\.textContent$/.test(lhs)&& (isLiteralDisplay(n.right)||
      /^(?:f\.label|t\.label|one\.label|o\.label|text|now\.text|jevSaid|pickSaid\.text|switchLabel\(\)|known \? known\.label : one\.name)$/.test(rhs))){
       // Known raw content paths excluded.
       const line=sf.getLineAndCharacterOfPosition(n.getStart()).line+1;
       if(line===17663) replace(n.right.getStart(sf),n.right.getEnd(),"known ? koUi(known.label) : one.name");
       else if(line===11961) replace(n.right.getStart(sf),n.right.getEnd(),'f.key === "connectionId" || f.key === "backupConnection" || f.key === "judgeConnection" ? (o.value && !o.label.startsWith("A connection that is gone") && !o.label.startsWith("A Decision connection that is gone") ? o.label : koUi(o.label)) : koUi(o.label)');
       else if(![5593,5595,7840,14703].includes(line))wrap(n.right);
    } else if(/\.label$/.test(lhs)&&/^(head\.label)$/.test(lhs))wrap(n.right);
  }
  ts.forEachChild(n,walk);
}
walk(sf);
// Apply anchor edits where runtime values flow through presentation helpers.
const anchors = [
 ['box.appendChild(el("span", "arf-grow", text));','box.appendChild(el("span", "arf-grow", koUi(text)));'],


 ['const heading = (text: string) => el("div", "arf-h", text);','const heading = (text: string) => el("div", "arf-h", koUi(text));'],
 ['b.textContent = label;','b.textContent = koUi(label);'],
 ['const words = String(text == null ? "" : text).trim();','const words = String(koUi(text == null ? "" : text)).trim();'],
 ['items.push(one);','items.push({ ...one, label: koUi(one.label) });'],
 ['let out = String(node._arfHint || "") + " ";','let out = String(node._arfHint || "") + " " + koUi(String(node._arfHint || "")) + " ";'],
 ['const say = String(text || "").trim();','const say = String(koUi(text || "")).trim();'],
 ['const shown = activity.filter(showsLine);','const shown = activity.filter(showsLine);'],
];
// Anchor edits mutually exclusive with AST edits, small source spans only.
for(const [a,b] of anchors){const at=orig.indexOf(a);if(at<0)throw new Error("업데이트 확인 필요: "+a);if(a!==b)replace(at,at+a.length,b);}
edits.sort((a,b)=>b.start-a.start||b.end-a.end);
let out=orig, end=orig.length;
for(const e of edits){if(e.end>end) throw new Error("중복 변경: "+e.start);out=out.slice(0,e.start)+e.s+out.slice(e.end);end=e.start;}
const code = `/* AUTO-REFINE-KO GENERATED */
/* Korean localization by ChatGPT, 2026-12-11. Original starlitcode, GPL-3.0-only. */
const KO_UI: Record<string,string> = ${JSON.stringify(catalog,null,2)};
function koUi(text: string): string {
  if (typeof text !== "string" || !text) return text;
  const own = (s:string) => Object.prototype.hasOwnProperty.call(KO_UI,s);
  if (own(text)) return KO_UI[text];
  const core = text.trim();
  if (own(core)) return text.slice(0,text.indexOf(core)) + KO_UI[core] + text.slice(text.indexOf(core)+core.length);
  // Status lines have fixed syntax, not user content. Preserve numeric values.
  if (text.includes("\\n") && /^(Starting|Trying)\\b/.test(core)) {
    return core.split("\\n").map(s => koUi(s.replace(/\\u00a0/g," "))).join("\\n");
  }
  const timed = core.match(/^(.*), (\\d+)s$/);
  if (timed && /^(Thinking|Writing|Refining|Checking|Waiting|That answer|Other connection)| is reading /.test(timed[1])) return koUi(timed[1])+", "+timed[2]+"초";
  // Known dynamic labels; substitution only on display paths.
  const exact = [
    [/^([▼▶]) (.+)$/, (m:RegExpMatchArray)=>m[1]+" "+koUi(m[2])],
    [/^(\\d+) of (\\d+)$/, (m:RegExpMatchArray)=>m[2]+"개 중 "+m[1]+"개"],
    [/^(\\d+) (?:block|blocks), (\\d+) folded$/, (m:RegExpMatchArray)=>m[1]+"개 블록, "+m[2]+"개 접힘"],
    [/^(\\d+) (?:shown), (\\d+) hidden$/, (m:RegExpMatchArray)=>m[1]+"개 표시, "+m[2]+"개 숨김"],
    [/^(\\d+) built in$/, (m:RegExpMatchArray)=>"기본 "+m[1]+"개"],
    [/^(\\d+) yours$/, (m:RegExpMatchArray)=>"내 프리셋 "+m[1]+"개"],
    [/^This is (.+), the one it starts on\\.$/, (m:RegExpMatchArray)=>m[1]+" 초기 기본 프리셋입니다."],
    [/^This is (.+)\\.$/, (m:RegExpMatchArray)=>m[1]+"입니다."],
    [/^(.+) is refused\\. (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 권한이 거부되었습니다. "+koUi(m[2])],
    [/^Not refined: (.+)$/, (m:RegExpMatchArray)=>"리파인하지 않음: "+koUi(m[1])],
    [/^Left as it was: (.+)$/, (m:RegExpMatchArray)=>"원문 유지: "+koUi(m[1])],
    [/^left a reply alone: (.+)$/, (m:RegExpMatchArray)=>"답변 유지: "+koUi(m[1])],
    [/^could not refine: (.+)$/, (m:RegExpMatchArray)=>"리파인 실패: "+koUi(m[1])],
    [/^Starting in (\\d+)s\\.$/, (m:RegExpMatchArray)=>m[1]+"초 후 시작."],
    [/^Trying again in (\\d+)s(?: \\((\\d+) of (\\d+)\\))?\\.$/, (m:RegExpMatchArray)=>m[1]+"초 후 다시 시도"+(m[2]?" ("+m[2]+"/"+m[3]+")":"")+"."],
    [/^Other connection: (.+)$/, (m:RegExpMatchArray)=>"대체 연결: "+koUi(m[1])],
    [/^Writing, ([\\d,]+) characters$/, (m:RegExpMatchArray)=>"작성 중, "+m[1]+"자"],
    [/^Refining, (\\d+)s, (\\d+)s left( on this try)?$/, (m:RegExpMatchArray)=>"리파인 중, "+m[1]+"초, "+m[2]+"초 남음"+(m[3]?" (이번 시도)":"")],
    [/^Refining once more, since (.+) still found something$/, (m:RegExpMatchArray)=>m[1]+" 검사 결과에 따라 다시 리파인 중"],
    [/^That answer failed a check, asking again \\((\\d+) of (\\d+)\\)$/, (m:RegExpMatchArray)=>"검사 실패로 다시 요청 중 ("+m[1]+"/"+m[2]+")"],
    [/^What (.+) does$/, (m:RegExpMatchArray)=>koUi(m[1])+" 설명"],
    [/^Open (.+) at full size$/, (m:RegExpMatchArray)=>koUi(m[1])+" 전체 화면으로 열기"],
    [/^Open (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 열기"],
    [/^Close (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 닫기"],
    [/^Delete (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 삭제"],
    [/^Copy (.+)$/, (m:RegExpMatchArray)=>m[1]+" 복사"],
    [/^Send (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 전송"],
    [/^Role for (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 역할"],
    [/^Text for (.+)$/, (m:RegExpMatchArray)=>koUi(m[1])+" 본문"],
    [/^(\\d+) of (\\d+) on$/, (m:RegExpMatchArray)=>m[2]+"개 중 "+m[1]+"개 켜짐"],
    [/^(\\d+) of (\\d+) chosen$/, (m:RegExpMatchArray)=>m[2]+"개 중 "+m[1]+"개 선택"],
    [/^(\\d+) (?:block|blocks)$/, (m:RegExpMatchArray)=>m[1]+"개 블록"],
    [/^(\\d+) (?:reply|replies) refined$/, (m:RegExpMatchArray)=>"답변 "+m[1]+"개 리파인 완료"],
    [/^(\\d+) (?:swap|swaps)\\.$/, (m:RegExpMatchArray)=>"치환 규칙 "+m[1]+"개."],
    [/^Trying again in (.+)$/, (m:RegExpMatchArray)=>m[1]+" 후 다시 시도"],
    [/^Starting in (.+)$/, (m:RegExpMatchArray)=>m[1]+" 후 시작"],
    [/^Writing (\\d+) rewrites at once$/, (m:RegExpMatchArray)=>"리파인 "+m[1]+"개 동시 작성 중"],
    [/^(.+) is reading the reply$/, (m:RegExpMatchArray)=>m[1]+"이(가) 답변을 읽는 중"],
    [/^(.+) is reading the rewrite$/, (m:RegExpMatchArray)=>m[1]+"이(가) 리파인 결과를 읽는 중"],
    [/^Part of (.+), which cannot be changed\\. Save it as your own first\\.$/, (m:RegExpMatchArray)=>m[1]+"은 변경할 수 없습니다. 먼저 내 프리셋으로 저장하세요."]
  ] as const;
  for (const [re,make] of exact){const match=text.match(re);if(match)return make(match);}
  // Translate exact known prefixes/suffixes for composed status and error messages.
  // Arbitrary unmatched text is kept, e.g. provider error details and user preset names.
  for (const k of KO_FRAGMENTS) {
    if (k.endsWith(" ") && text.startsWith(k)) return KO_UI[k] + text.slice(k.length);
    if (k.startsWith(" ") && text.endsWith(k)) return text.slice(0,-k.length)+KO_UI[k];
  }
  return text;
}
const KO_FRAGMENTS = Object.keys(KO_UI).filter(k=>k.length>=12&&(k.startsWith(" ")||k.endsWith(" "))).sort((a,b)=>b.length-a.length);
/* END AUTO-REFINE-KO GENERATED */
`;
out=code+"\n"+out;
out=out.replaceAll("o.textContent = t;", "o.textContent = koUi(t);");
out=out.replaceAll('whatThisIs() + " " + aboutWorking()', 'koUi(whatThisIs()) + " " + koUi(aboutWorking())');
out=out.replace('pill.textContent = on + " of " + list.length + " on";','pill.textContent = koUi(on + " of " + list.length + " on");');
out=out.replace('said.textContent = chosen + " of " + list.length + " chosen";','said.textContent = koUi(chosen + " of " + list.length + " chosen");');
out=out.replace('count.textContent =\n        list.length + (list.length === 1 ? " block" : " blocks") + (shut ? ", " + shut + " folded" : "");','count.textContent = koUi(list.length + (list.length === 1 ? " block" : " blocks") + (shut ? ", " + shut + " folded" : ""));');
fs.writeFileSync(file,out);
// The only backend-originated user-facing toasts are put-back storage warnings.
// Preserve the backend's original log/reason strings and all protocol payloads.
const bf=path.join(root,"src/backend.ts"), backend=fs.readFileSync(bf,"utf8");
const ba="const words = String(text == null ? '' : text).trim().slice(0, 500);";
const pairs=Object.entries(catalog).filter(([k])=>k.startsWith("The replies you can put back could not be"));
const insert="let localized = String(text == null ? '' : text);\n  for (const [en, ko] of "+JSON.stringify(pairs)+") if (localized.startsWith(en)) { localized = ko + localized.slice(en.length); break; }\n  const words = localized.trim().slice(0, 500);";
if(!backend.includes(ba))throw new Error("백엔드 알림 표시 위치 확인 필요");
fs.writeFileSync(bf,backend.replace(ba,insert));
console.log("표시 위치", count, "번역 사전",Object.keys(catalog).length,"개");
