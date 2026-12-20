'use strict'
// Regenerate inside a fresh project. Only local files and installed official packages.
const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {ask}=require('./ask.cjs')
const pin=require('../pin.json')
const registry=require('../evidence/registry.json')
const root=path.resolve(__dirname,'..')
const src=(...names)=>path.join(root,...names)
const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(p))
const out=(p,data)=>fs.writeFileSync(p,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
async function main() {
  assert.equal(process.argv.length,3,'pass a new, empty output directory name')
  const dir=path.resolve(process.argv[2])
  assert.ok(!fs.existsSync(dir),'output directory already exists')
  const pkg=(n,...names)=>src('node_modules',n,...names)
  for(const item of registry) {
    const p=json(pkg(item.name,'package.json'))
    assert.equal(p.name,item.name)
    assert.equal(p.version,item.version,item.name)
  }
  const box=pkg('@knolo/box','bin','knolo-box.mjs')
  const cli=pkg('@knolo/cli','bin','knolo.mjs')
  const server=pkg('@knolo/mcp','bin','knolo-mcp.mjs')
  fs.mkdirSync(dir)
  const p=(...names)=>path.join(dir,...names)
  const publisher=p('publisher'),receiver=p('receiver')
  for(const home of [publisher,receiver]){
    fs.mkdirSync(home)
    fs.mkdirSync(path.join(home,'tmp'))
  }
  function options(home) {
    const tmp=path.join(home,'tmp')
    const env={HOME:home,USERPROFILE:home,TMP:tmp,TEMP:tmp,TMPDIR:tmp,
      PATH:path.dirname(process.execPath),LANG:'en_US.UTF-8'}
    if(process.platform==='win32') env.SystemRoot=process.env.SystemRoot
    return {cwd:home,env,windowsHide:true}
  }
  function run(file,args,home=receiver) {
    const cp=spawnSync(process.execPath,[file,...args],{...options(home),encoding:'utf8',
      stdio:['ignore','pipe','pipe'],timeout:60000,maxBuffer:1024*1024*8})
    if(cp.error) throw cp.error
    if(cp.status!==0) throw Error(args.slice(0,2).join(' ')+' failed. '+cp.stderr.slice(-520))
    return cp.stdout
  }
  // init discovers only these skills under a fresh HOME.
  const cfg=p('publisher','box.config.json')
  const skills=p('publisher','skills')
  const empty=p('publisher','managed-skills')
  fs.mkdirSync(empty)
  fs.cpSync(src('skills'),skills,{recursive:true})
  run(box,['init','--config',cfg,'--skills',skills,'--managed-skills',empty,'--agent','publisher'],publisher)
  run(box,['build','--config',cfg],publisher)
  const pack=p('receiver','skills.v5'),policy=p('receiver','policy.json')
  for(const f of ['skills.v5','policy.json']){
    const built=p('publisher','.knolo','box',f)
    assert.ok(fs.readFileSync(built).equals(fs.readFileSync(src(f))),'different build of '+f)
    fs.copyFileSync(built,p('receiver',f))
  }
  const report=JSON.parse(run(cli,['verify',pack]))
  assert.deepEqual(report,json(src('evidence','image.verify.json')))
  console.log('PASS new image equals fixture and official verify report')
  const config=p('receiver','knolo-mcp.json'),audit=p('receiver','audit')
  fs.mkdirSync(audit)
  run(cli,['mount','add','sha256:'+pin.byteSha256,'--path',pack,'--policy',policy,
    '--config',config,'--id','loop-timing','--agent','receiver','--audit-dir',audit])
  const mount=json(config)
  assert.equal(mount.mounts.length,1)
  assert.equal(mount.mounts[0].stateRoot,pin.stateRoot)
  assert.equal(mount.mounts[0].sha256,pin.byteSha256)
  mount.maxHits=20
  fs.writeFileSync(config,JSON.stringify(mount,null,2)+'\n')
  const results=await ask(process.execPath,[server,'--config',config],options(receiver))
  out(p('lookups.json'),results)
  console.log('PASS 7 complete MCP lookups, 51 sections and a missing-path control')
  const commands=['verify','cite']
  for(const {slug,query,id,sections} of results) {
    const prev=src('receipts',slug+'.receipt.json')
    const next=p(slug+'.receipt.json')
    for(const action of commands) {
      const saved=JSON.parse(run(cli,['receipt',action,prev,'--pack',pack]))
      assert.deepEqual(saved,json(src('receipts',slug+'.'+action+'.json')))
    }
    run(cli,['receipt','export',id,'--config',config,'--out',next])
    const bundle=json(next)
    assert.equal(bundle.receipt.query,query)
    assert.equal(bundle.receipt.hitCount,sections)
    assert.deepEqual(bundle.pack,pin)
    for(const action of commands) {
      const report=JSON.parse(run(cli,['receipt',action,next,'--pack',pack]))
      if(action==='verify') {
        assert.equal(report.ok,true)
        assert.equal(report.receiptId,id)
        assert.equal(report.stateRoot,pin.stateRoot)
        assert.equal(report.byteSha256,pin.byteSha256)
      } else {
        assert.deepEqual(report.pack,pin)
        assert.match(report.bundleSha256,/^sha256-[0-9a-f]{64}$/)
      }
      out(p(slug+'.'+action+'.json'),report)
    }
    console.log('PASS saved verify/cite and new export/verify/cite for '+slug)
  }
  console.log('PASS save this output locally. The mount config and audit files contain local paths.')
}
main().catch(e=>{console.error(e.message.slice(0,720));process.exitCode=1})
