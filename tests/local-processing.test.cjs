const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
test("local effects select the configured style; unsupported custom text remains a browser grade",()=>{
  const ctx=vm.createContext({window:{}});
  for(const f of ["tool-page-view.js","local-processing.js"])vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),ctx);
  const M=ctx.window.AutoHDRLocal;
  assert.equal(M.style({name:"Smoke & Ember",r:{id:"preset-smoke-ember"}}),"ember");
  assert.equal(M.style({name:"Custom architecture",generationPrompt:"Swirling charcoal smoke and glowing ember ash"}),"ember");
  assert.equal(M.style({name:"Golden hour"}),"warm");
  assert.equal(M.style({name:"Moody editorial"}),"moody");
  assert.equal(M.style({name:"Unrecognized creative request"}),"balanced");
});
test("marketplace thumbnails are separate fingerprinted local files, preserving the source paths",()=>{
  const map=JSON.parse(fs.readFileSync(path.join(root,"src/card-thumbs.json"),"utf8"));
  assert.ok(Object.keys(map.after).length>=15);
  for(const role of ["after","before"])for(const [source,thumb] of Object.entries(map[role])){
    assert.ok(source.startsWith("./"));assert.notEqual(source,thumb);
    assert.match(thumb,/^\.\/assets\/card-thumbs\/[0-9a-f]{16}\.webp$/);
    assert.ok(fs.existsSync(path.join(root,thumb)),thumb);
    const content=fs.readFileSync(path.join(root,thumb));
    assert.equal(content.subarray(0,4).toString(),"RIFF");assert.equal(content.subarray(8,12).toString(),"WEBP");
  }
});
