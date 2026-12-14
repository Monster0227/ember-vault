'use strict';
// Deterministic UTF-8, single-disk ZIP32. No external archiver is required.
// Store Unix execute bits for the macOS and Linux launchers.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const {root,sync}=require('./integrate-engine.cjs');
const {pack,name}=require('./pack-offline.cjs');
const {check}=require('./update-checksums.cjs');
const table=Array.from({length:256},(_,value)=>{
  for(let i=0;i<8;i++)value=(value>>>1)^((value&1)?0xedb88320:0);
  return value>>>0;
});
function crc32(data){
  let value=-1;
  for(const b of data)value=(value>>>8)^table[(value^b)&255];
  return (value^-1)>>>0;
}
function zip(files){
  const date=new Date(1000*Number(process.env.SOURCE_DATE_EPOCH||Date.UTC(2026,11,13)/1000));
  const year=date.getUTCFullYear();assert(year>=1980&&year<=2107,'Invalid ZIP date');
  const dosDate=(year-1980)<<9|(date.getUTCMonth()+1)<<5|date.getUTCDate();
  const local=[],index=[];
  let offset=0;
  for(const file of files){
    const input=fs.readFileSync(path.join(root,file)),key=Buffer.from(name+'/'+file,'utf8');
    const stored=/\.(png|webp|mp3)$/.test(file);
    const data=stored?input:zlib.deflateRawSync(input,{level:9});
    assert([offset,input.length,data.length].every(v=>v<0xffffffff)&&key.length<65535);
    const h=Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);
    h.writeUInt16LE(stored?0:8,8);h.writeUInt16LE(dosDate,12);
    h.writeUInt32LE(crc32(input),14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(input.length,22);
    h.writeUInt16LE(key.length,26);
    const c=Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(0x0314,4);h.copy(c,6,4,30);
    c.writeUInt32LE((/\.(command|sh)$/.test(file)?0o100755:0o100644)*65536,38);
    c.writeUInt32LE(offset,42);
    local.push(h,key,data);index.push(c,key);
    offset+=h.length+key.length+data.length;
  }
  const directory=Buffer.concat(index),end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);
  end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...local,directory,end]);
}
function release(dir=path.join(root,'release')){
  sync();
  const {Script,compileFunction}=require('node:vm');
  for(const file of require('./update-checksums.cjs').files()){
    if(!/\.c?js$/.test(file))continue;
    const source=fs.readFileSync(path.join(root,file),'utf8');
    if(file.startsWith('dist/'))new Script(source,{filename:file});
    else compileFunction(source,[],{filename:file});
  }
  check(true);const list=check();
  fs.mkdirSync(dir,{recursive:true});
  pack(path.join(dir,name+'.html'));
  const target=path.join(dir,name+'-完整项目.zip');
  fs.writeFileSync(target,zip(list));
  console.log(target,list.length,'files');
}
module.exports={release,zip,crc32};
if(require.main===module)release(process.argv[2]?path.resolve(process.argv[2]):undefined);
