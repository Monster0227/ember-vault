'use strict';
const {assemble,read}=require('../tools/integrate-engine.cjs');
// Inputs are joined at a stable, private boundary. A production page has no
// globals, query parameters or creation flags that can enable these hooks.
function testProgram({vm=false,poses=false,paints=false}={}){
  const pieces=['tests/browser-api.js'];
  if(vm)pieces.push('tests/vm-api.js');
  if(poses)pieces.push('tests/pose-probes.js');
  if(paints)pieces.push('tests/paint-probe.js');
  return assemble(pieces.map(read).join('\n'));
}
module.exports={testProgram};
