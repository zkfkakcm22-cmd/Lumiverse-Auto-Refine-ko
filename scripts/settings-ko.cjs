/* Generates the settings reference from the original field definitions.
 * Korean translation by ChatGPT; original starlitcode, GPL-3.0-only. */
const fs=require('fs'),path=require('path'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const ko=JSON.parse(fs.readFileSync(path.join(root,'i18n/ko.json'),'utf8'));
const source=fs.readFileSync(path.join(root,'src/frontend.ts'),'utf8');
const sf=ts.createSourceFile('frontend.ts',source,ts.ScriptTarget.Latest,true);
const all=new Map();
function flat(n) {if(!n)return; if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))return n.text; if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.PlusToken){let a=flat(n.left),b=flat(n.right);if(a!=null&&b!=null)return a+b;}}
function scan(n){if(ts.isObjectLiteralExpression(n)){const f={};for(const p of n.properties) if(ts.isPropertyAssignment(p))f[p.name.getText(sf)]=p.initializer;
const key=flat(f.key)||(f.hint&&f.min&&f.max&&flat(f.id)),label=flat(f.label),hint=flat(f.hint);
if(key&&label&&f.hint){const v={key,label, hint:hint||f.hint.getText(sf),min:f.min?.getText(sf),max:f.max?.getText(sf),needs:f.needs?.getText(sf),type:flat(f.type)||'sampler' };
all.set(key,v);}}ts.forEachChild(n,scan);}
scan(sf);
const esc=s=>String(s??'').replace(/\|/g,'\\|').replace(/\n/g,' ');
const md=['# 설정 항목별 사용 설명서','','원본 1.72.1의 프런트엔드에 정의된 설정 필드에서 추출했습니다. 내부 키는 기존 파일과의 호환을 위해 그대로 표기합니다. 원문 지침이나 정규식, 기본 목록은 한국어판에서도 그대로 유지합니다. 조건에 따라 일부 옵션은 상위 옵션을 켜야 나타납니다.','','| 설정(내부 키) | 설명 | 입력 범위 / 표시 조건 |','|---|---|---|'];
for(const v of all.values()){let h=v.key==="judgeOver"?"백분율 기준이며 기본 30%입니다. 낮을수록 더 많은 답변을 리파인하고 높을수록 적게 리파인합니다.":ko[v.hint]||v.hint;let l=ko[v.label]||v.label;let constraints=v.min!=null?v.min+' ~ '+v.max:'';if(v.needs) constraints+=(constraints?' / ':'')+v.needs.replace(/[{}"]/g,'').trim();
md.push('| '+esc(l)+' — `'+v.key+'` | '+esc(h)+' | '+esc(constraints||v.type)+' |');}
md.push('','## 추가 조작 및 기능','','- 상단 마스터 스위치: 모든 리파인을 켜거나 끕니다. 자동 리파인은 별도 스위치입니다.','- 답변/내 메시지 탭: 각 프롬프트가 별도 설정됩니다. 블록 순서, 전송 역할, 전송 여부를 설정합니다.','- 프리셋: 불러오기, 새로 저장, 업데이트, 이름 변경, 삭제, 모델 구성 연결 및 원문 복원이 가능합니다. 기본 프리셋은 읽기 전용이며 복사해서 편집합니다.','- 컨텍스트 미리보기: 실제 모델에 보낼 요청의 역할·내용·토큰과 비용 추정치를 확인합니다. 호출은 하지 않습니다.','- 모델 구성: 연결, 추론, 대기 및 샘플러를 저장·불러오기 합니다.','- 로그: 실행 상태, 저장/폐기/복원 횟수와 비용, 검사 결과, 모델 메모, 활동 필터, 디버그 정보를 표시합니다.','- 설정: 현재 채팅만 끄기, 모든 채팅 다시 켜기, 권한 확인, 팝업/소리, UI 위치 설정, 파일 가져오기·내보내기, 선택 초기화.','- 단어 치환: 규칙마다 찾기/대체, 단어/문장 끝/전체 문장 삭제, 채팅에서 같은 선택 유지, 대사 제외 및 삭제가 가능합니다.','- 이름 기능: 작명 목록과 전통, 모델 사용 방식, 승인 여부를 설정합니다. 기본 이름/검사/지침 목록은 영어로 유지됩니다.','- 한 번만 전달하는 지침: 입력창에 작성하고 역할 및 배치 위치를 지정한 뒤 수동 실행합니다. 자동 처리에는 전달되지 않습니다.','','기본 프롬프트의 세부 블록은 원문에서 그대로 읽을 수 있으며 [README](README.md)의 프리셋 설명을 참고하세요.','');
fs.writeFileSync(path.join(root,'GUIDE-SETTINGS-ko.md'),md.join('\n'));
console.log('추출한 필드:',all.size)
