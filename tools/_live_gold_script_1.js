
(function(){
var svg=document.querySelector('.gold-chart svg');
var out=document.getElementById('gold-readout');
if(!svg||!out)return;
var bars=[].slice.call(svg.querySelectorAll('g[data-x]'));
if(!bars.length)return;
function money(v){var s=String(Math.round(v)),l=s.slice(-3),r=s.slice(0,-3);if(r)r=r.replace(/\B(?=(\d{2})+(?!\d))/g,',');return '₹'+(r?r+','+l:l);}
function show(bar){var d=bar.dataset;out.innerHTML='<strong>'+d.label+'</strong> · open '+money(d.o)+' · high '+money(d.h)+' · low '+money(d.l)+' · close '+money(d.c)+' <span class='muted'>('+'$'+d.usd+'/oz at '+d.fx+')</span>';bars.forEach(function(b){b.classList.toggle('is-active',b===bar);});}
function nearest(clientX){var r=svg.getBoundingClientRect();var x=(clientX-r.left)/r.width*svg.viewBox.baseVal.width;var best=bars[0],bd=1e9;bars.forEach(function(b){var d=Math.abs(parseFloat(b.dataset.x)-x);if(d<bd){bd=d;best=b;}});return best;}
svg.addEventListener('pointermove',function(e){show(nearest(e.clientX));});
svg.addEventListener('pointerdown',function(e){show(nearest(e.clientX));});
svg.addEventListener('touchstart',function(e){if(e.touches[0])show(nearest(e.touches[0].clientX));},{passive:true});
svg.addEventListener('touchmove',function(e){if(e.touches[0])show(nearest(e.touches[0].clientX));},{passive:true});
})();