import {test,expect} from "bun:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {__testing} from "../src/frontend";
const digests=JSON.parse(readFileSync(new URL("../i18n/upstream-digests.json",import.meta.url),"utf8"));
for (const [key,digest] of Object.entries(digests)) test("upstream data unchanged: "+key,()=>{
  // The fork adds settings, but the historical upstream defaults and groups must
  // still match exactly after removing the documented local additions.
  const localKeys = new Set(["draftPersona","draftHistory","draftCard","draftLore","draftMemory","draftHistoryMessages","draftMaxHistoryTokens","draftMaxLoreTokens","widgetAction"]);
  let value = (__testing as any)[key];
  if (key === "CONFIG") value = Object.fromEntries(Object.entries(value).filter(([k]) => !localKeys.has(k)));
  if (key === "PARTS") value = value.map((part: any) => ({ ...part, keys: part.keys.filter((k: string) => !localKeys.has(k)) }));
  expect(createHash("sha256").update(JSON.stringify(value)).digest("hex")).toBe(digest);
});
test("manifest identity, author, and permissions are unchanged",()=>{
  const original=JSON.parse(readFileSync(new URL("../spindle.upstream.json",import.meta.url),"utf8"));
  const localized=JSON.parse(readFileSync(new URL("../spindle.json",import.meta.url),"utf8"));
  for(const k of ["identifier","author","permissions","entry_frontend","entry_backend","minimum_lumiverse_version"])expect(localized[k]).toEqual(original[k]);
});
