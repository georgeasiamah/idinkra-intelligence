/* Shared header and footer for iDINKRA Intelligence content pages. */
(function(){
  const here = location.pathname.split('/').pop() || 'index.html';
  const NAV = [['board.html','Intelligence Board'],['products.html','Export products'],['insights.html','Insights'],['index.html#partners','Partners'],['methodology.html','Methodology'],['board.html#signin','Sign in']];
  const FOOT = [['board.html','Intelligence Board'],['methodology.html','Methodology'],['sources.html','Sources & licences'],['insights.html','Insights'],['products.html','Export products'],['api.html','Data API'],['terms.html','Terms of use'],['privacy.html','Privacy']];
  const link = ([h,t]) => { const a=document.createElement('a'); a.href=h; a.textContent=t; if(h===here) a.setAttribute('aria-current','page'); return a; };
  const bar=document.createElement('div'); bar.className='brandbar'; bar.setAttribute('aria-hidden','true'); bar.innerHTML='<i></i><i></i>';
  document.body.prepend(bar);
  const wrap=document.querySelector('.wrap');
  const h=document.createElement('header'); h.className='site noprint';
  const home=document.createElement('a'); home.href='index.html'; home.innerHTML='<img class="logo" src="brand/logo-reversed.png" alt="iDINKRA Intelligence" width="146" height="40">';
  const nav=document.createElement('nav'); nav.setAttribute('aria-label','Site'); NAV.forEach(n=>nav.appendChild(link(n)));
  h.append(home,nav); wrap.prepend(h);
  const f=document.createElement('footer'); f.className='site noprint';
  const fn=document.createElement('nav'); fn.setAttribute('aria-label','Footer'); FOOT.forEach(n=>fn.appendChild(link(n)));
  const c=document.createElement('div'); c.textContent='© 2026 iDINKRA Intelligence, a division of The iDINKRA Group. Information service only: not legal, financial or investment advice. Photographs of people, places and products are illustrative images, not depictions of specific firms, clients or facilities.';
  f.append(fn,c); wrap.appendChild(f);
})();
