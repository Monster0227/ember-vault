'use strict';
// Explicit opt-in for simulations that read internal positions or construct
// isolated combat encounters. Production smoke tests use browser-kit directly.
const kit=require('./browser-kit.cjs');
const {pathToFileURL}=require('node:url');
const file=require('./fixture.cjs').fixture(process.argv[2]);
const url=pathToFileURL(file).href;
function session(browser,w,h,touch,clock,extra){return kit.session(browser,w,h,touch,clock,extra,url);}
module.exports={...kit,session,file,url};
