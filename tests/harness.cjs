'use strict';
const vm=require('node:vm'),assert=require('node:assert/strict');
const {testProgram}=require('./instrument.cjs');
module.exports=function harness(options={}){
  const listeners = {}, nodes = {}, storage = {'ember:intro-v3':'1'};   // 开场旁白只在“第一次玩”时出现，测试里默认已看过
  const noop = () => {};
  function canvasNode() {
    const canvas = {width:300, height:150, paints:0, lastImage:null};
    const gradient = () => ({addColorStop:noop});
    const paint = () => {canvas.paints++;};
    const alphaStack = [];
    const context = new Proxy({
      globalAlpha:1, measureText:() => ({width:0}),
      createLinearGradient:gradient, createRadialGradient:gradient,
      arc(x,y,r){assert(Number.isFinite(r)&&r>=0,'invalid arc radius');},
      ellipse(x,y,rx,ry){assert(Number.isFinite(rx+ry)&&rx>=0&&ry>=0,'invalid ellipse radius');},
      fill:paint, stroke:paint, fillRect:paint, strokeRect:paint,
      save(){alphaStack.push(this.globalAlpha);},
      restore(){if(alphaStack.length)this.globalAlpha=alphaStack.pop();},
      drawImage(source){
        canvas.lastImage={source, paints:source.paints, alpha:this.globalAlpha};
        paint();
      }
    }, {get:(target,key) => key in target ? target[key] : noop});
    canvas.getContext = kind => kind==='2d' ? context : null;
    canvas.toDataURL = () => 'data:,';
    return canvas;
  }
  function node(id) {
    return nodes[id] || (nodes[id] = Object.assign(canvasNode(), {
      hidden:false, style:{setProperty:noop}, classList:{add:noop, remove:noop}, textContent:'', innerHTML:'',
      querySelectorAll:() => [], addEventListener:noop
    }));
  }
  const sandbox = {
    document:{getElementById:node, createElement:tag => {assert.equal(tag,'canvas');return canvasNode();}, querySelectorAll:() => [], addEventListener:(event,fn)=>listeners['document:'+event]=fn},
    innerWidth:1100, innerHeight:620, devicePixelRatio:1,
    localStorage:{getItem:k => storage[k], setItem:(k,v) => storage[k]=v, removeItem:k => {delete storage[k];}},
    addEventListener:(event,fn) => listeners[event]=fn,
    requestAnimationFrame:noop, console, Math, Set
  };
  const routeCheck = typeof process !== 'undefined' && process.argv.includes('--routes');
  const campaign = typeof process !== 'undefined' && process.argv.includes('--campaign');
  if (routeCheck||campaign) {
    let seed = Number(process.env.EMBER_SEED)||3571;
    sandbox.Math = Object.create(Math);
    sandbox.Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
  }
  sandbox.window=sandbox;
  sandbox.matchMedia=() => ({matches:false});

  const code=testProgram({vm:true,...options});
  vm.runInNewContext(code,sandbox,{filename:'game.vm.js'});
  return {t:sandbox.test,sandbox,code,storage,node,nodes,noop,canvasNode,listeners,routeCheck,campaign};
};
