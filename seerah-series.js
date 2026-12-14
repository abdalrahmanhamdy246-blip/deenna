/* ديننا — «شرح السيرة» على تبويب السيرة: بطاقات لقنوات أهل العلم الرسمية */
(function () {
  'use strict';

  var SERIES = [
    { name: 'الشيخ علاء حامد', meta: 'قائمة السيرة · ٥١ حلقة',
      url: 'https://www.youtube.com/playlist?list=PL1i_D1Vw3d5MJuAkduJ6TaiGEVac6GePK' },
    { name: 'الشيخ أحمد عامر', meta: 'قناته الرسمية',
      url: 'https://www.youtube.com/channel/UCAPzspa_3QnQwk56Sv-qm-Q' },
    { name: 'د. راغب السرجاني', meta: 'قناته الرسمية',
      url: 'https://www.youtube.com/@RaghebElserganyst' }
  ];

  function card(s) {
    return '<a class="row" href="' + s.url + '" target="_blank" rel="noopener">' +
      '<span><span class="t">' + s.name + '</span><br><span class="s">' + s.meta + '</span></span>' +
      '<span class="chev">\u2197</span></a>';
  }

  function block() {
    var h = '<div class="card" id="seerahSeries"><div class="card-h"><span class="dot"></span>شرح السيرة</div>';
    for (var i = 0; i < SERIES.length; i++) h += card(SERIES[i]);
    h += '<div class="note">الشرح على قنواتهم الرسمية، والتطبيق بيفتحلك المصدر نفسه — مفيش صوت ولا فيديو مستضاف هنا.</div></div>';
    return h;
  }

  function inject() {
    var tab = document.getElementById('stab-s');
    if (!tab || document.getElementById('seerahSeries')) return;
    var d = document.createElement('div');
    d.innerHTML = block();
    if (d.firstChild) tab.insertBefore(d.firstChild, tab.firstChild);
  }

  function watch() {
    inject();
    try {
      new MutationObserver(function () { inject(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  window.DeennaSeerah = { block: block, inject: inject };
})();
