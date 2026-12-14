const paint=draw;
draw=(...args)=>{window.paintCount=(window.paintCount||0)+1;return paint(...args);};
