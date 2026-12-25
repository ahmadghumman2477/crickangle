// Log out after 60 minutes without activity
(()=>{let t;const reset=()=>{clearTimeout(t);t=setTimeout(()=>{if(sessionStorage.pw){sessionStorage.removeItem('pw');location.reload()}},36e5)};['pointerdown','keydown','input','scroll'].forEach(e=>addEventListener(e,reset,{passive:true}));reset()})();
