/* ديننا — وضع الأطفال: محتوى داخلي، تقدم محلي فقط، بلا حساب أو روابط خارجية */
(function(){
'use strict';
var KEY='deenna.kids.v1';
var SURAHS=[
 {id:1,name:'الفاتحة',ayat:['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ','ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','مَٰلِكِ يَوْمِ ٱلدِّينِ','إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ','ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ','صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ']},
 {id:103,name:'العصر',ayat:['وَٱلْعَصْرِ','إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ','إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ']},
 {id:108,name:'الكوثر',ayat:['إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ','فَصَلِّ لِرَبِّكَ وَٱنْحَرْ','إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ']},
 {id:112,name:'الإخلاص',ayat:['قُلْ هُوَ ٱللَّهُ أَحَدٌ','ٱللَّهُ ٱلصَّمَدُ','لَمْ يَلِدْ وَلَمْ يُولَدْ','وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ']},
 {id:113,name:'الفلق',ayat:['قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ','مِن شَرِّ مَا خَلَقَ','وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ','وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ']},
 {id:114,name:'الناس',ayat:['قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ','مَلِكِ ٱلنَّاسِ','إِلَٰهِ ٱلنَّاسِ','مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ','ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ','مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ']}
];
var DUAS=[
 ['قبل الأكل','بِسْمِ اللَّهِ','نقولها قبل ما نبدأ الأكل.'],
 ['بعد الأكل','الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ','نشكر ربنا على الأكل.'],
 ['قبل النوم','بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا','نقولها وإحنا رايحين ننام.'],
 ['عند الاستيقاظ','الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ','نحمد ربنا أول ما نصحى.']
];
var QUIZ=[
 ['كم عدد الصلوات في اليوم؟',['٣','٥','٧'],1,'الصلوات خمس: الفجر والظهر والعصر والمغرب والعشاء.'],
 ['أول سورة في المصحف هي؟',['الفاتحة','الناس','الكوثر'],0,'سورة الفاتحة هي أول سورة.'],
 ['نبينا محمد ﷺ وُلد في مدينة؟',['المدينة','مكة','القدس'],1,'وُلد النبي ﷺ في مكة.'],
 ['نقول قبل الأكل؟',['بسم الله','الحمد لله','سبحان الله'],0,'نبدأ الأكل بـ«بسم الله».'],
 ['أطول سورة في القرآن هي؟',['الكهف','البقرة','يس'],1,'سورة البقرة هي أطول سورة.']
];
var PRAYERS=['الفجر','الظهر','العصر','المغرب','العشاء'];
var audio=null,queue=[];
function load(){try{var v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch(e){return{}}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
function e(s){return typeof esc==='function'?esc(s):String(s==null?'':s)}
function num(n){return typeof arNum==='function'?arNum(n):String(n)}
function today(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function pad3(n){return ('00'+n).slice(-3)}
function stopAudio(){queue=[];if(audio){try{audio.pause();audio.removeAttribute('src');audio.load()}catch(x){}}var b=document.getElementById('kids-stop');if(b)b.disabled=true;var s=document.getElementById('kids-audio-status');if(s)s.textContent=''}
function playQueue(){var n=queue.shift();if(!n){stopAudio();return}audio.src='https://everyayah.com/data/Alafasy_128kbps/'+pad3(n[0])+pad3(n[1])+'.mp3';var p=audio.play();if(p&&p.catch)p.catch(function(){})}
function playSurah(id,count){stopAudio();if(!audio)audio=new Audio();audio.onended=playQueue;audio.onerror=function(){var s=document.getElementById('kids-audio-status');if(s)s.textContent='مش قادر أشغّل الصوت دلوقتي، اتأكد من الإنترنت وجرّب تاني.';stopAudio()};queue=[];for(var i=1;i<=count;i++)queue.push([id,i]);var b=document.getElementById('kids-stop');if(b)b.disabled=false;var s=document.getElementById('kids-audio-status');if(s)s.textContent='بنسمّع سورة بصوت مشاري راشد العفاسي…';playQueue()}
var style='<style>'+
'.kids-hero{background:linear-gradient(135deg,#0f6b47,#15553f);color:#fff;border-radius:22px;padding:20px;margin:0 0 14px}'+
'.kids-hero h3{margin:0 0 6px;font-size:26px}.kids-hero p{margin:0;line-height:1.9;color:rgba(255,255,255,.88)}'+
'.kids-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.kids-card{display:block;text-decoration:none;color:inherit;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;min-height:118px}'+
'.kids-card b{display:block;font-size:20px;margin:8px 0 4px}.kids-card span{font-size:14px;color:var(--ink-3);line-height:1.7}.kids-ico{font-size:34px;line-height:1}'+
'.kids-ayah{font-family:var(--font-quran);font-size:30px;line-height:2.15;text-align:center;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin:10px 0;cursor:pointer}'+
'.kids-ayah.hide{color:transparent;text-shadow:0 0 18px var(--ink-3)}.kids-ayah small{display:block;font-family:inherit;font-size:13px;color:var(--ink-3);text-shadow:none}'+
'.kids-pray{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.kids-pray button{min-height:76px;border-radius:16px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-weight:700;cursor:pointer}.kids-pray button.on{background:#0f6b47;color:#fff;border-color:#0f6b47}'+
'.kids-opt{display:block;width:100%;text-align:right;min-height:56px;margin:8px 0;border-radius:14px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:17px;padding:12px;cursor:pointer}.kids-opt.good{border-color:#15803d;background:rgba(21,128,61,.14)}.kids-opt.bad{border-color:#b91c1c;background:rgba(185,28,28,.12)}'+
'.kids-note{font-size:14px;line-height:1.9;color:var(--ink-2)}@media(max-width:520px){.kids-grid{grid-template-columns:1fr}.kids-pray{grid-template-columns:repeat(2,1fr)}.kids-ayah{font-size:26px}}'+
'</style>';
function head(title,sub){return style+(typeof topbar==='function'?topbar(title,sub,{back:true}):'<h2>'+e(title)+'</h2>')}
function render(){
 stopAudio();
 var app=document.getElementById('app');if(!app)return;
 if(typeof navBar==='function')navBar('more');
 var parts=(location.hash||'').replace(/^#\/?/,'').split('/');
 if(parts[1]==='surah')return renderSurah(app,+parts[2]);
 var v=load(),stars=v.stars||{},done=Object.keys(stars).filter(function(k){return stars[k]}).length;
 if(v.prayerDate!==today()){v.prayerDate=today();v.prayers=[];save(v)}
 var h=head('وضع الأطفال','قرآن وأدعية ونجوم صلاة — من غير حساب');
 h+='<div class="kids-hero"><h3>أهلًا بيك يا بطل 🌟</h3><p>اختار سورة قصيرة تحفظها، أو دعاء سهل، أو اجمع نجوم صلاتك النهاردة. تقدمك بيتحفظ على الجهاز بس.</p><p><b>نجوم السور: '+num(done)+' من '+num(SURAHS.length)+'</b></p></div>';
 h+='<div class="section"><h3>احفظ سورة قصيرة</h3></div><div class="kids-grid">';
 SURAHS.forEach(function(s){h+='<a class="kids-card" href="#/kids/surah/'+s.id+'"><span class="kids-ico">'+(stars[s.id]?'⭐':'📖')+'</span><b>سورة '+e(s.name)+'</b><span>'+num(s.ayat.length)+' آيات — اسمع وكرر واخفي الآية وجرّب تسمّع</span></a>'});
 h+='</div>';
 h+='<div class="section"><h3>نجوم صلاة النهاردة</h3></div><div class="card"><p class="kids-note">علّم على الصلاة اللي صليتها. النجمة تشجيع، ومفيش عقاب ولا مقارنة بحد.</p><div class="kids-pray">';
 PRAYERS.forEach(function(p,i){var on=(v.prayers||[]).indexOf(i)>=0;h+='<button type="button" data-prayer="'+i+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'">'+(on?'⭐':'☆')+'<br>'+p+'</button>'});
 h+='</div><p class="kids-note" id="kids-prayer-msg" aria-live="polite">'+((v.prayers||[]).length===5?'ما شاء الله، جمعت نجوم الصلوات الخمس النهاردة 🌟':'جمعت '+num((v.prayers||[]).length)+' من ٥ نجوم النهاردة.')+'</p></div>';
 h+='<div class="section"><h3>أدعية سهلة</h3></div>';
 DUAS.forEach(function(d){h+='<div class="card"><div class="card-h"><span class="dot"></span>'+e(d[0])+'</div><div class="kids-ayah" style="cursor:default">'+e(d[1])+'</div><p class="kids-note">'+e(d[2])+' <span style="color:var(--gold-ink)">من أذكار حصن المسلم.</span></p></div>'});
 h+='<div class="section"><h3>سؤال سريع</h3></div><div class="card" id="kids-quiz"></div>';
 h+='<div class="section"><h3>كمل من ديننا</h3></div><div class="kids-grid">'+
 '<a class="kids-card" href="#/prophets-stories"><span class="kids-ico">🌙</span><b>قصص الأنبياء</b><span>قصص قصيرة بمصادرها</span></a>'+
 '<a class="kids-card" href="#/quiz"><span class="kids-ico">🏆</span><b>المسابقات</b><span>أسئلة وتحديات</span></a>'+
 '<a class="kids-card" href="#/names"><span class="kids-ico">✨</span><b>أسماء الله الحسنى</b><span>اسم ومعنى كل يوم</span></a>'+
 '<a class="kids-card" href="#/adhkar"><span class="kids-ico">🤲</span><b>الأذكار</b><span>أذكار الصباح والمساء</span></a></div>';
 h+='<div class="section"><h3>لولي الأمر</h3></div><div class="card"><p class="kids-note">وضع الأطفال من غير حساب ومن غير روابط خارجية جوه القسم، ومفيش إعلانات. صوت السور بييجي من الإنترنت عند الضغط على «اسمع السورة» بس، والنص والتقدم شغالين على الجهاز. راجع مع طفلك الحفظ والتسميع، لأن التطبيق مش بيقيّم التلاوة.</p><button class="btn ghost" id="kids-delete">حذف تقدم الأطفال من الجهاز</button></div>';
 h+=(typeof QUIET!=='undefined'?QUIET:'');
 app.innerHTML=h;
 app.querySelectorAll('[data-prayer]').forEach(function(b){b.onclick=function(){var i=+b.getAttribute('data-prayer'),v2=load();if(v2.prayerDate!==today()){v2.prayerDate=today();v2.prayers=[]}var a=v2.prayers||[],ix=a.indexOf(i);if(ix>=0)a.splice(ix,1);else a.push(i);v2.prayers=a;save(v2);render()}});
 document.getElementById('kids-delete').onclick=function(){if(confirm('حذف تقدم وضع الأطفال من الجهاز؟')){try{localStorage.removeItem(KEY)}catch(x){}render()}};
 renderQuiz(0,0);
}
function renderQuiz(i,score){
 var box=document.getElementById('kids-quiz');if(!box)return;
 if(i>=QUIZ.length){var v=load();v.quizBest=Math.max(+v.quizBest||0,score);save(v);box.innerHTML='<p class="kids-note" style="font-size:19px"><b>خلصت! نتيجتك '+num(score)+' من '+num(QUIZ.length)+' ⭐</b><br>أحسن نتيجة على الجهاز: '+num(v.quizBest)+' من '+num(QUIZ.length)+'</p><button class="btn" id="kids-quiz-again">العب تاني</button>';document.getElementById('kids-quiz-again').onclick=function(){renderQuiz(0,0)};return}
 var q=QUIZ[i],h='<p class="kids-note">السؤال '+num(i+1)+' من '+num(QUIZ.length)+' — النجوم: '+num(score)+'</p><h3 style="font-size:22px">'+e(q[0])+'</h3>';
 q[1].forEach(function(o,j){h+='<button type="button" class="kids-opt" data-opt="'+j+'">'+e(o)+'</button>'});
 h+='<p class="kids-note" id="kids-quiz-msg" aria-live="polite"></p>';
 box.innerHTML=h;
 box.querySelectorAll('[data-opt]').forEach(function(b){b.onclick=function(){var j=+b.getAttribute('data-opt'),good=j===q[2];box.querySelectorAll('[data-opt]').forEach(function(x){x.disabled=true;if(+x.getAttribute('data-opt')===q[2])x.classList.add('good')});if(!good)b.classList.add('bad');document.getElementById('kids-quiz-msg').innerHTML=(good?'أحسنت ⭐ ':'قربت، ودي الإجابة الصح. ')+e(q[3])+' <button class="btn" id="kids-quiz-next">السؤال اللي بعده</button>';document.getElementById('kids-quiz-next').onclick=function(){renderQuiz(i+1,score+(good?1:0))}}});
}
function renderSurah(app,id){
 var s=null;SURAHS.forEach(function(x){if(x.id===id)s=x});
 if(!s){location.hash='#/kids';return}
 var v=load(),stars=v.stars||{};
 var h=head('سورة '+s.name,'وضع الأطفال — حفظ وتسميع');
 h+='<a class="btn ghost" href="#/kids" style="display:inline-block;text-decoration:none;margin-bottom:12px">‹ كل سور الأطفال</a>';
 h+='<div class="card"><p class="kids-note">اسمع السورة، كرر كل آية، وبعدين دوس على الآية عشان تخفيها وجرّب تسمّعها من حفظك. دوس عليها تاني عشان تظهر.</p>'+
 '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="kids-listen">▶ اسمع السورة</button><button class="btn ghost" id="kids-stop" disabled>⏹ إيقاف الصوت</button>'+
 '<button class="btn ghost" id="kids-hide-all">اخفي كل الآيات</button><button class="btn ghost" id="kids-show-all">اظهر كل الآيات</button></div>'+
 '<p class="kids-note" id="kids-audio-status" aria-live="polite"></p><p class="kids-note">الصوت بصوت مشاري راشد العفاسي وبيتحمّل من الإنترنت عند الضغط بس.</p></div>';
 s.ayat.forEach(function(a,i){h+='<div class="kids-ayah" data-ayah="'+i+'" role="button" tabindex="0" aria-label="آية '+(i+1)+'، اضغط للإخفاء أو الإظهار">'+e(a)+'<small>الآية '+num(i+1)+' — دوس للإخفاء/الإظهار</small></div>'});
 h+='<div class="card"><button class="btn wide" id="kids-star">'+(stars[s.id]?'⭐ حفظتها — دوس للتراجع':'أنا حفظت السورة دي ⭐')+'</button><p class="kids-note">النجمة تشجيع منك لنفسك، والأحسن تسمّع على ولي أمرك أو معلمك.</p></div>';
 h+=(typeof QUIET!=='undefined'?QUIET:'');
 app.innerHTML=h;
 document.getElementById('kids-listen').onclick=function(){playSurah(s.id,s.ayat.length)};
 document.getElementById('kids-stop').onclick=stopAudio;
 document.getElementById('kids-hide-all').onclick=function(){app.querySelectorAll('.kids-ayah').forEach(function(x){x.classList.add('hide')})};
 document.getElementById('kids-show-all').onclick=function(){app.querySelectorAll('.kids-ayah').forEach(function(x){x.classList.remove('hide')})};
 app.querySelectorAll('.kids-ayah').forEach(function(x){function t(){x.classList.toggle('hide')}x.onclick=t;x.onkeydown=function(ev){if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();t()}}});
 document.getElementById('kids-star').onclick=function(){var v2=load();v2.stars=v2.stars||{};v2.stars[s.id]=!v2.stars[s.id];save(v2);renderSurah(app,id)};
}
window.DeennaKids={render:render,surahs:SURAHS};
if(/^#\/kids(\/|$)/.test(location.hash||''))render();
})();
