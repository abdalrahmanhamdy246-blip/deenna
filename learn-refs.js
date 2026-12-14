/* ديننا — مراجع وشرح: بطاقات لموقعي ابن باز وابن عثيمين على تبويب الطهارة،
   وكارت سلسلة «الفقه الميسر» في أول صفحة تعلم علوم شرعية. */
(function () {
  'use strict';

  var REFS = [
    { t: 'موقع الشيخ ابن باز', s: 'الموقع الرسمي — فتاوى ودروس ومواد صوتية', u: 'https://binbaz.org.sa/' },
    { t: 'موقع الشيخ ابن عثيمين', s: 'مؤسسة الشيخ — الفتاوى والدروس والكتب', u: 'https://binothaimeen.net/' }
  ];
  var PER = [
    { t: 'المسح على الجورب', s: 'فتوى «حكم المسح على الجوربين» — ابن باز', u: 'https://binbaz.org.sa/fatwas/5555/%D8%AD%D9%83%D9%85-%D8%A7%D9%84%D9%85%D8%B3%D8%AD-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%AC%D9%88%D8%B1%D8%A8%D9%8A%D9%86' },
    { t: 'الوضوء وغسل الوجه', s: '«غسل اليدين والوجه في الوضوء» — ابن عثيمين', u: 'https://old.binothaimeen.net/content/10534' }
  ];
  var SERIES = {
    t: 'شرح سلسلة «الفقه الميسر»',
    s: 'دروس السلسلة بصوت الشيخ علاء حامد على موقعه الرسمي',
    u: 'https://3laahamed.com/series/%D8%B4%D8%B1%D8%AD-%D9%83%D8%AA%D8%A7%D8%A8-%D8%A7%D9%84%D9%81%D9%82%D9%87-%D8%A7%D9%84%D9%85%D9%8A%D8%B3%D8%B1'
  };

  function row(t, s, u) {
    return '<a class="row" href="' + u + '" target="_blank" rel="noopener">' +
      '<span><span class="t">' + t + '</span><br><span class="s">' + s + '</span></span>' +
      '<span class="chev">↗</span></a>';
  }

  function refsBlock() {
    var h = '<div class="card" id="learnRefs"><div class="card-h"><span class="dot"></span>مراجع وشرح</div>';
    for (var i = 0; i < REFS.length; i++) h += row(REFS[i].t, REFS[i].s, REFS[i].u);
    h += '<div style="font-size:13px;font-weight:700;margin:12px 0 2px">مراجع لكل درس</div>';
    for (var j = 0; j < PER.length; j++) h += row(PER[j].t, PER[j].s, PER[j].u);
    h += '<div class="note">الروابط بتفتح المواقع الرسمية نفسها — التطبيق مش بينقل الفتوى ولا بيختصرها.</div></div>';
    return h;
  }

  function seriesCard() {
    return '<div class="card" id="fiqhSeries"><a class="row" href="' + SERIES.u + '" target="_blank" rel="noopener" style="text-decoration:none">' +
      '<span><span class="t">' + SERIES.t + '</span><br><span class="s">' + SERIES.s + '</span></span>' +
      '<span class="chev">↗</span></a></div>';
  }

  function injectCourse() {
    if (location.hash.indexOf('#/course') !== 0 || /^#\/course\//.test(location.hash)) return;
    if (document.getElementById('fiqhSeries')) return;
    var bar = document.querySelector('.cbar');
    if (!bar) return;
    var card = bar.closest('.card');
    if (!card || !card.parentNode) return;
    var d = document.createElement('div');
    d.innerHTML = seriesCard();
    card.parentNode.insertBefore(d.firstChild, card.nextSibling);
  }

  function injectLearn() {
    var on = document.querySelector('#lchips .chip.on');
    if (!on || on.textContent.trim() !== 'الطهارة') return;
    var list = document.getElementById('llist');
    if (!list || document.getElementById('learnRefs')) return;
    var d = document.createElement('div');
    d.innerHTML = refsBlock();
    list.appendChild(d.firstChild);
  }

  function inject() { injectCourse(); injectLearn(); }

  function watch() {
    inject();
    try { new MutationObserver(inject).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    window.addEventListener('hashchange', function () { setTimeout(inject, 60); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();

  window.DeennaRefs = { inject: inject };
})();
