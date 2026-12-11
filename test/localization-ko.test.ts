import {test,expect} from "bun:test";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {__testing} from "../src/frontend";
const digests=JSON.parse(readFileSync(new URL("../i18n/upstream-digests.json",import.meta.url),"utf8"));
for (const [key,digest] of Object.entries(digests)) test("upstream data unchanged: "+key,()=>{
  expect(createHash("sha256").update(JSON.stringify((__testing as any)[key])).digest("hex")).toBe(digest);
});
test("manifest identity, author, and permissions are unchanged",()=>{
  const original=JSON.parse(readFileSync(new URL("../spindle.upstream.json",import.meta.url),"utf8"));
  const localized=JSON.parse(readFileSync(new URL("../spindle.json",import.meta.url),"utf8"));
  for(const k of ["identifier","version","author","permissions","entry_frontend","entry_backend","minimum_lumiverse_version"])expect(localized[k]).toEqual(original[k]);
});
