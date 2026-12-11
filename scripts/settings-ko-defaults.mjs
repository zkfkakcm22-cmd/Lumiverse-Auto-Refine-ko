// Run after settings-ko.cjs and a successful TypeScript build.
import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {__testing} from "../dist/frontend.js";
const file=fileURLToPath(new URL("../GUIDE-SETTINGS-ko.md",import.meta.url));
let s=fs.readFileSync(file,"utf8");
if(s.includes("| 원본 기본값 |"))throw new Error("기본값 열이 이미 있습니다. settings-ko.cjs를 먼저 실행하세요.");
s=s.replace("| 설정(내부 키) | 설명 | 입력 범위 / 표시 조건 |","| 설정(내부 키) | 설명 | 입력 범위 / 표시 조건 | 원본 기본값 |").replace("|---|---|---|","|---|---|---|---|");
s=s.split("\n").map(line=>{
 if(!line.startsWith("|")||!line.includes(" — `"))return line;
 const k=line.match(/ — `([^\x60]+)`/)[1],v=__testing.CONFIG[k];
 const value=v===undefined?"연결 설정/없음":typeof v==="boolean"?(v?"켜짐":"꺼짐"):typeof v==="number"?String(v):typeof v==="string"?(v===""?"빈 값":v.length>50?"기본 제공 원문/목록":v.replace(/\|/g,"\\|")):Array.isArray(v)?(v.length===0?"빈 목록":"기본 제공 목록"):"기본 구성";
 return line+" "+value+" |";
}).join("\n");
fs.writeFileSync(file,s);
