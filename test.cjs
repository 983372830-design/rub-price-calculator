const fs=require("node:fs"), vm=require("node:vm"), assert=require("node:assert/strict");
const html=fs.readFileSync(require("node:path").join(__dirname,"index.html"),"utf8");
const code=html.match(/<script>([\s\S]+?)<\/script>/)[1];
const elements={};
for(const [,id] of html.matchAll(/id="(\w+)"/g)) elements[id]={style:{},addEventListener(t,cb){this[t]=cb}};
let inputs=[];
for(const [,id,val] of html.matchAll(/<input id="(\w+)"[^>]+value="([.\d]+)"/g)){
 inputs.push(Object.assign(elements[id],{value:val,defaultValue:val,id,setAttribute(){},closest(){return {firstChild:{textContent:id}}}}));
}
const c={document:{querySelectorAll:()=>inputs,getElementById:id=>elements[id]}};
vm.runInNewContext(code,c);
const out=id=>elements[id].textContent;
const edit=(k,v)=>{elements[k].value=v;elements.fields.input()};
const reset=()=>elements.reset.click();
const keys=["before","net","limit","sale","floor","target","original"];
const example=["+4.00","−1.20","7.69%","702 卢布","720 卢布","855 卢布","950 卢布"];
assert.deepEqual(keys.map(out),example);
edit("price","800");assert.equal(out("net"),"0.00");assert.equal(out("limit"),"10.00%");
edit("price","950");assert.equal(out("status"),"达到目标");assert.equal(out("net"),"+9.00");
reset();edit("discount","7.69");assert.equal(out("status"),"盈利未达标");
edit("discount","7.70");assert.equal(out("status"),"折后亏损");
edit("discount","100");assert.equal(out("original"),"无法达到");assert.equal(out("net"),"−48.00");
edit("discount","0");assert.equal(out("before"),out("net"));assert.equal(out("target"),out("original"));
edit("price","0");assert.equal(out("limit"),"原价已亏损");
edit("price","720");assert.equal(out("limit"),"0.00%");assert.equal(out("status"),"折后保本");
reset();
for(const f of inputs){for(const bad of ["","-1","a","1.1111111","1e9"]){edit(f.id,bad);assert.equal(out("floor"),"—");reset()}}
for(const [field,value] of [["fee","100"],["fx","0"],["buy","0"],["discount","100.000001"]]){edit(field,value);assert(keys.every(k=>out(k)==="—"));reset()}
for(const field of ["ship","other","fee","price","goal"]){edit(field,"0");assert.notEqual(out("floor"),"—");reset()}
edit("buy","0.1");edit("ship",".2");edit("other","0");edit("fx","10");edit("fee","0");edit("goal","0");assert.equal(out("floor"),"3 卢布");assert.equal(out("target"),"3 卢布");
edit("buy",".21");edit("price","4");assert.equal(out("limit"),"原价已亏损");
edit("buy",".11");edit("price","5");assert.equal(out("limit"),"38.00%");
assert.equal(out("target"),"4 卢布");assert.equal(out("original"),"4 卢布"); // 3.1 / 0.9 → 4，避免取整两次得到 5
edit("price","０．１２");assert.equal(out("sale"),"0.108 卢布");
reset();assert.deepEqual(keys.map(out),example);
console.log("All checks passed for price, discount, thresholds, input validation and reset.");
