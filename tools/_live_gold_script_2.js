
(function(){
var spot=112766;
var input=document.getElementById('gc-retail');
var out=document.getElementById('gc-out');
if(!input||!out)return;
function money(v){var s=String(Math.round(v)),l=s.slice(-3),r=s.slice(0,-3);if(r)r=r.replace(/\B(?=(\d{2})+(?!\d))/g,',');return '₹'+(r?r+','+l:l);}
function render(){var retail=parseFloat(input.value)||0;if(retail<=0){out.innerHTML='<p class='muted'>Enter a quote to compare.</p>';return;}
var gap=(retail/spot-1)*100;var duty=spot*1.15*1.03;var extra=retail-duty;
out.innerHTML='<p><strong>'+gap.toFixed(1)+'% above spot.</strong> Today’s spot value is '+money(spot)+' per 10 g.</p><p class='muted'>Import duty at 15% plus 3% GST would put a fair retail quote near '+money(duty)+'. Your quote is '+money(Math.abs(extra))+(extra>=0?' higher than that — the rest is likely making charges and margin.':' lower than that, which is unusual for 24k.')+'</p>';}
input.addEventListener('input',render);render();
})();