'use strict';
// Lab-only HTML. Verify the input is exactly the shippable build before making
// an independent file with the test epilogue. Never rewrite the input or dist.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {root}=require('../tools/integrate-engine.cjs');
const {renderOffline}=require('../tools/pack-offline.cjs');
const {testProgram}=require('./instrument.cjs');
function fixture(input){
  if(input){
    const real=fs.readFileSync(path.resolve(input));
    assert(real.equals(Buffer.from(renderOffline())),'Packaged HTML differs from the current release sources');
  }
  const lab=path.resolve(process.env.EMBER_TEST_TEMP||path.join(root,'work'));
  fs.mkdirSync(lab,{recursive:true});
  const dir=fs.mkdtempSync(path.join(lab,'qa-'));
  const file=path.join(dir,'lab.html');
  process.once('exit',()=>{
    if(fs.existsSync(file))fs.unlinkSync(file);
    if(fs.existsSync(dir))fs.rmdirSync(dir);
  });
  fs.writeFileSync(file,renderOffline({program:testProgram()}),{flag:'wx'});
  return file;
}
module.exports={fixture};
