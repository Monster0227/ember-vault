'use strict';
// Compatibility entry point for checkouts using the historical root command.
if(require.main===module)require('./tools/integrate-engine.cjs').sync();
