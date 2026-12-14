/* ديننا — «شرح السيرة» على تبويب السيرة: بطاقات لقنوات أهل العلم الرسمية */
(function () {
  'use strict';

  var SERIES = [
    { name: 'الشيخ علاء حامد', meta: 'قائمة السيرة · ٥١ حلقة',
      url: 'https://www.youtube.com/playlist?list=PL1i_D1Vw3d5MJuAkduJ6TaiGEVac6GePK' },
    { name: 'الشيخ أحمد عامر', meta: 'سلسلته على قناته',
      url: 'https://www.youtube.com/channel/UCAPzspa_3QnQwk56Sv-qm-Q' },
    { name: 'د. راغب السرجاني', meta: 'قناته · التاريخ والسيرة',
      url: 'https://www.youtube.com/@RaghebElserganyst' }
  ];

  function card(s) {
    return '<a href="' + s.url + '" target="_blank" rel="noopener" ' +
      'style="flex:1 1 0;min-width:0;border:1px solid var(--line,#e5e7eb);border-radius:14px;' +
      'padding:9px 9px;text-decoration:none;background:var(--paper,#fff);color:var(--ink,#111);display:block;' +
      'word-break:normal;overflow-wrap:normal">' +
      '<div style="font-weight:700;font-size:13px;line-height:1.5">' + s.name + '</div>' +
      '<div style="font-size:11px;line-height:1.55;color:var(--muted,#6b7280);margin-top:2px">' + s.meta + '</div>' +
      '<div style="font-size:11px;margin-top:6px;font-weight:700">افتح ↗</div></a>';
  }

  function block() {
    var h = '<div class="card" id="seerahSeries"><div class="card-h"><span class="dot"></span>شرح السيرة</div>' +
      '<div style="display:flex;gap:6px">';
    for (var i = 0; i < SERIES.length; i++) h += card(SERIES[i]);
    h += '</div><div class="note">الشرح على قنواتهم الرسمية، والتطبيق بيفتحلك المصدر نفسه — مفيش صوت ولا فيديو مستضاف هنا.</div></div>';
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
