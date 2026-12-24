/* ديننا — وضع الأطفال: محتوى داخلي، تقدم محلي فقط، بلا حساب أو روابط خارجية */
(function(){
'use strict';
var KEY='deenna.kids.v1';
var SURAHS=[
 {id:1,name:'الفاتحة',icon:'📖',ayat:['بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ','ٱلرَّحْمَٰنِ ٱلرَّحِيمِ','مَٰلِكِ يَوْمِ ٱلدِّينِ','إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ','ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ','صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ']},
 {id:103,name:'العصر',icon:'⏰',ayat:['وَٱلْعَصْرِ','إِنَّ ٱلْإِنسَٰنَ لَفِى خُسْرٍ','إِلَّا ٱلَّذِينَ ءَامَنُوا۟ وَعَمِلُوا۟ ٱلصَّٰلِحَٰتِ وَتَوَاصَوْا۟ بِٱلْحَقِّ وَتَوَاصَوْا۟ بِٱلصَّبْرِ']},
 {id:108,name:'الكوثر',icon:'💧',ayat:['إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ','فَصَلِّ لِرَبِّكَ وَٱنْحَرْ','إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ']},
 {id:112,name:'الإخلاص',icon:'💎',ayat:['قُلْ هُوَ ٱللَّهُ أَحَدٌ','ٱللَّهُ ٱلصَّمَدُ','لَمْ يَلِدْ وَلَمْ يُولَدْ','وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ']},
 {id:113,name:'الفلق',icon:'🌅',ayat:['قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ','مِن شَرِّ مَا خَلَقَ','وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ','وَمِن شَرِّ ٱلنَّفَّٰثَٰتِ فِى ٱلْعُقَدِ','وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ']},
 {id:114,name:'الناس',icon:'🛡️',ayat:['قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ','مَلِكِ ٱلنَّاسِ','إِلَٰهِ ٱلنَّاسِ','مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ','ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ','مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ']}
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
'.kids-hero{position:relative;overflow:hidden;color:#fff;border-radius:26px;padding:22px 20px;margin:0 0 16px;box-shadow:0 16px 34px rgba(11,95,110,.35);background:radial-gradient(circle at 8% 12%,rgba(255,209,102,.45) 0 30px,transparent 31px),radial-gradient(circle at 92% 88%,rgba(255,255,255,.20) 0 52px,transparent 53px),radial-gradient(circle at 78% 8%,rgba(255,138,171,.35) 0 18px,transparent 19px),linear-gradient(130deg,#0a7a52,#0e7490 52%,#6d3fc0)}'+
'.kids-hero>*{position:relative;z-index:1}.kids-hero h3{margin:8px 0 6px;font-size:29px;line-height:1.35}.kids-hero p{margin:0;line-height:1.9;color:rgba(255,255,255,.94)}'+
'.kids-badge{display:inline-block;background:#ffd166;color:#4a2c00;font-weight:800;font-size:13px;border-radius:999px;padding:4px 12px}'+
'.kids-progress{height:12px;border-radius:999px;background:rgba(255,255,255,.28);overflow:hidden;margin:12px 0 6px}.kids-progress i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#ffd166,#ff9f43)}'+
'.kids-sec{margin:24px 0 12px}.kids-sec h3{display:flex;align-items:center;gap:9px;font-size:19px}'+
'.kids-sec-ico{display:grid;place-items:center;width:38px;height:38px;border-radius:13px;font-size:20px;flex:0 0 auto;color:#fff;box-shadow:0 8px 18px rgba(0,0,0,.22)}'+
'.ks1{background:linear-gradient(135deg,#0a7a52,#0e7490)}.ks2{background:linear-gradient(135deg,#d97706,#d95d1e)}.ks3{background:linear-gradient(135deg,#c23a6e,#7a2e7f)}.ks4{background:linear-gradient(135deg,#6d3fc0,#43309e)}.ks5{background:linear-gradient(135deg,#0877b8,#155e9c)}.ks6{background:linear-gradient(135deg,#64748b,#334155)}'+
'.kids-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}'+
'.kids-card{position:relative;overflow:hidden;display:block;text-decoration:none;color:#fff;border:0;border-radius:24px;padding:16px;min-height:154px;box-shadow:0 14px 28px rgba(0,0,0,.28)}'+
'.kids-card::after{content:"";position:absolute;width:118px;height:118px;border-radius:50%;background:rgba(255,255,255,.16);inset-inline-end:-42px;top:-52px;pointer-events:none}'+
'.kids-card>*{position:relative;z-index:1}.kids-card:active{transform:scale(.98)}.kids-card:focus-visible{outline:3px solid #ffd166;outline-offset:2px}'+
'.kids-card b{display:block;font-size:22px;margin:10px 0 5px;line-height:1.4}.kids-card .kids-sub{display:block;font-size:13.5px;color:rgba(255,255,255,.94);line-height:1.7}'+
'.kids-ico{display:grid;place-items:center;width:54px;height:54px;border-radius:18px;background:rgba(255,255,255,.24);font-size:29px;line-height:1}'+
'.kids-pill{display:inline-block;margin-top:9px;background:rgba(0,0,0,.20);color:#fff;font-size:12.5px;font-weight:700;border-radius:999px;padding:3px 10px}'+
'.kids-done{position:absolute;top:12px;inset-inline-end:12px;z-index:2;background:#ffd166;color:#4a2c00;font-size:12px;font-weight:800;border-radius:999px;padding:3px 9px}'+
'.kc1{background:linear-gradient(140deg,#0a7a52,#0b5f6e)}.kc2{background:linear-gradient(140deg,#d95d1e,#b83a5e)}.kc3{background:linear-gradient(140deg,#0877b8,#155e9c)}.kc4{background:linear-gradient(140deg,#6d3fc0,#43309e)}.kc5{background:linear-gradient(140deg,#c23a6e,#7a2e7f)}.kc6{background:linear-gradient(140deg,#0f766e,#14532d)}'+
'.klink1{background:linear-gradient(140deg,#6d3fc0,#43309e)}.klink2{background:linear-gradient(140deg,#b7791f,#d95d1e)}.klink3{background:linear-gradient(140deg,#0877b8,#0e7490)}.klink4{background:linear-gradient(140deg,#0a7a52,#0b5f6e)}'+
'.kids-panel{background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:16px;box-shadow:var(--card-shadow)}'+
'.kids-pray-card{background:linear-gradient(140deg,rgba(255,209,102,.20),rgba(217,93,30,.08)),var(--surface);border:1px solid rgba(217,119,6,.45)}'+
'.kids-pray{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}.kids-pray button{min-height:86px;border-radius:19px;border:2px dashed rgba(217,119,6,.55);background:var(--surface);color:inherit;font:inherit;font-weight:800;cursor:pointer;padding:8px 4px}.kids-pray button .kids-star{display:block;font-size:27px;line-height:1.25}.kids-pray button.on{background:linear-gradient(140deg,#ffd166,#ff9f43);color:#4a2c00;border:2px solid #d97706;box-shadow:0 10px 22px rgba(217,119,6,.35)}'+
'.kids-dua{border-radius:24px;padding:16px;margin:0 0 12px;background-color:var(--surface);border:1px solid var(--line);border-inline-start:7px solid}'+
'.kd1{border-inline-start-color:#d95d1e;background-image:linear-gradient(140deg,rgba(217,93,30,.18),rgba(217,93,30,.04))}.kd2{border-inline-start-color:#0a7a52;background-image:linear-gradient(140deg,rgba(10,122,82,.18),rgba(10,122,82,.04))}.kd3{border-inline-start-color:#6d3fc0;background-image:linear-gradient(140deg,rgba(109,63,192,.18),rgba(109,63,192,.04))}.kd4{border-inline-start-color:#0877b8;background-image:linear-gradient(140deg,rgba(8,119,184,.18),rgba(8,119,184,.04))}'+
'.kids-dua-title{display:inline-block;color:#fff;font-weight:800;border-radius:999px;padding:4px 13px;font-size:14px}.kd1 .kids-dua-title{background:#c2511a}.kd2 .kids-dua-title{background:#0a7a52}.kd3 .kids-dua-title{background:#6d3fc0}.kd4 .kids-dua-title{background:#0877b8}'+
'.kids-ayah{position:relative;font-family:var(--font-quran);font-size:30px;line-height:2.15;text-align:center;background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:18px 14px;margin:10px 0;cursor:pointer}'+
'.kids-dua .kids-ayah{background:rgba(255,255,255,.35);border:0}html[data-theme="dark"] .kids-dua .kids-ayah{background:rgba(0,0,0,.22)}'+
'.kids-ayah.hide{color:transparent;text-shadow:0 0 18px var(--ink-3)}.kids-ayah small{display:block;font-family:var(--font-ui);font-size:13px;color:var(--ink-3);text-shadow:none}'+
'.kids-ayah-num{display:grid;place-items:center;width:34px;height:34px;margin:0 auto 4px;border-radius:50%;background:linear-gradient(140deg,#0a7a52,#0e7490);color:#fff;font-family:var(--font-ui);font-size:15px;font-weight:800;text-shadow:none}'+
'.kids-quiz-card{background:linear-gradient(140deg,rgba(109,63,192,.20),rgba(194,58,110,.08)),var(--surface);border:1px solid rgba(109,63,192,.5)}'+
'.kids-quiz-dots{display:flex;gap:6px;margin:8px 0}.kids-quiz-dots i{width:26px;height:8px;border-radius:999px;background:var(--line)}.kids-quiz-dots i.on{background:linear-gradient(90deg,#6d3fc0,#c23a6e)}'+
'.kids-opt{display:flex;align-items:center;gap:10px;width:100%;text-align:right;min-height:58px;margin:8px 0;border-radius:17px;border:2px solid var(--line);background:var(--surface);color:inherit;font:inherit;font-size:17px;font-weight:700;padding:11px 13px;cursor:pointer}.kids-opt .kids-letter{display:grid;place-items:center;width:34px;height:34px;flex:0 0 auto;border-radius:50%;background:linear-gradient(140deg,#6d3fc0,#c23a6e);color:#fff;font-weight:800}.kids-opt.good{border-color:#15803d;background:rgba(21,128,61,.16)}.kids-opt.bad{border-color:#b91c1c;background:rgba(185,28,28,.14)}'+
'.kids-trophy{font-size:52px;text-align:center;line-height:1.3}'+
'.kids-surah-head{position:relative;overflow:hidden;color:#fff;border-radius:26px;padding:20px;margin:0 0 14px;box-shadow:0 16px 34px rgba(0,0,0,.30)}.kids-surah-head::after{content:"";position:absolute;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.16);inset-inline-end:-50px;top:-70px}.kids-surah-head>*{position:relative;z-index:1}.kids-surah-head h3{font-size:30px;margin:10px 0 4px}.kids-surah-head p{color:rgba(255,255,255,.94);line-height:1.85;margin:0}'+
'.kids-note{font-size:14.5px;line-height:1.9;color:var(--ink-2)}'+
'@media(max-width:520px){.kids-pray{grid-template-columns:repeat(3,1fr)}.kids-ayah{font-size:26px}.kids-card{min-height:146px;padding:14px}.kids-card b{font-size:20px}}'+
'@media(prefers-reduced-motion:reduce){.kids-card:active{transform:none}}'+
'</style>';
function sec(icon,title,cls){return '<div class="section kids-sec"><h3><span class="kids-sec-ico '+cls+'" aria-hidden="true">'+icon+'</span>'+title+'</h3></div>'}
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
 h+='<div class="kids-hero"><span class="kids-badge">وضع الأطفال ⭐</span><h3>أهلًا بيك يا بطل 🌟</h3><p>اختار سورة قصيرة تحفظها، أو دعاء سهل، أو اجمع نجوم صلاتك النهاردة. تقدمك بيتحفظ على الجهاز بس.</p><div class="kids-progress" aria-hidden="true"><i style="width:'+Math.round(done*100/SURAHS.length)+'%"></i></div><p><b>⭐ نجوم السور: '+num(done)+' من '+num(SURAHS.length)+'</b></p></div>';
 h+=sec('📖','احفظ سورة قصيرة','ks1')+'<div class="kids-grid">';
 SURAHS.forEach(function(s,ix){h+='<a class="kids-card kc'+(ix+1)+'" href="#/kids/surah/'+s.id+'">'+(stars[s.id]?'<span class="kids-done">⭐ حفظتها</span>':'')+'<span class="kids-ico" aria-hidden="true">'+s.icon+'</span><b>سورة '+e(s.name)+'</b><span class="kids-sub">اسمع وكرر وسمّع</span><span class="kids-pill">'+num(s.ayat.length)+' آيات</span></a>'});
 h+='</div>';
 h+=sec('⭐','نجوم صلاة النهاردة','ks2')+'<div class="kids-panel kids-pray-card"><p class="kids-note">علّم على الصلاة اللي صليتها. النجمة تشجيع، ومفيش عقاب ولا مقارنة بحد.</p><div class="kids-pray">';
 PRAYERS.forEach(function(p,i){var on=(v.prayers||[]).indexOf(i)>=0;h+='<button type="button" data-prayer="'+i+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'"><span class="kids-star" aria-hidden="true">'+(on?'⭐':'☆')+'</span>'+p+'</button>'});
 h+='</div><p class="kids-note" id="kids-prayer-msg" aria-live="polite">'+((v.prayers||[]).length===5?'ما شاء الله، جمعت نجوم الصلوات الخمس النهاردة 🌟':'جمعت '+num((v.prayers||[]).length)+' من ٥ نجوم النهاردة.')+'</p></div>';
 h+=sec('🤲','أدعية سهلة','ks3');
 DUAS.forEach(function(d,ix){h+='<div class="kids-dua kd'+(ix+1)+'"><span class="kids-dua-title">'+e(d[0])+'</span><div class="kids-ayah" style="cursor:default">'+e(d[1])+'</div><p class="kids-note">'+e(d[2])+' <span style="color:var(--gold-ink)">من أذكار حصن المسلم.</span></p></div>'});
 h+=sec('🏆','سؤال سريع','ks4')+'<div class="kids-panel kids-quiz-card" id="kids-quiz"></div>';
 h+=sec('🌈','كمل من ديننا','ks5')+'<div class="kids-grid">'+
 '<a class="kids-card klink1" href="#/prophets-stories"><span class="kids-ico">🌙</span><b>قصص الأنبياء</b><span class="kids-sub">قصص قصيرة بمصادرها</span></a>'+
 '<a class="kids-card klink2" href="#/quiz"><span class="kids-ico">🏆</span><b>المسابقات</b><span class="kids-sub">أسئلة وتحديات</span></a>'+
 '<a class="kids-card klink3" href="#/names"><span class="kids-ico">✨</span><b>أسماء الله الحسنى</b><span class="kids-sub">اسم ومعنى كل يوم</span></a>'+
 '<a class="kids-card klink4" href="#/adhkar"><span class="kids-ico">🤲</span><b>الأذكار</b><span class="kids-sub">أذكار الصباح والمساء</span></a></div>';
 h+=sec('👨‍👩‍👧','لولي الأمر','ks6')+'<div class="kids-panel"><p class="kids-note">وضع الأطفال من غير حساب ومن غير روابط خارجية جوه القسم، ومفيش إعلانات. صوت السور بييجي من الإنترنت عند الضغط على «اسمع السورة» بس، والنص والتقدم شغالين على الجهاز. راجع مع طفلك الحفظ والتسميع، لأن التطبيق مش بيقيّم التلاوة.</p><button class="btn ghost" id="kids-delete">حذف تقدم الأطفال من الجهاز</button></div>';
 h+=(typeof QUIET!=='undefined'?QUIET:'');
 app.innerHTML=h;
 app.querySelectorAll('[data-prayer]').forEach(function(b){b.onclick=function(){var i=+b.getAttribute('data-prayer'),v2=load();if(v2.prayerDate!==today()){v2.prayerDate=today();v2.prayers=[]}var a=v2.prayers||[],ix=a.indexOf(i);if(ix>=0)a.splice(ix,1);else a.push(i);v2.prayers=a;save(v2);render()}});
 document.getElementById('kids-delete').onclick=function(){if(confirm('حذف تقدم وضع الأطفال من الجهاز؟')){try{localStorage.removeItem(KEY)}catch(x){}render()}};
 renderQuiz(0,0);
}
function renderQuiz(i,score){
 var box=document.getElementById('kids-quiz');if(!box)return;
 if(i>=QUIZ.length){var v=load();v.quizBest=Math.max(+v.quizBest||0,score);save(v);box.innerHTML='<div class="kids-trophy" aria-hidden="true">🏆</div><p class="kids-note" style="font-size:19px;text-align:center"><b>خلصت! نتيجتك '+num(score)+' من '+num(QUIZ.length)+' ⭐</b><br>أحسن نتيجة على الجهاز: '+num(v.quizBest)+' من '+num(QUIZ.length)+'</p><button class="btn" id="kids-quiz-again">العب تاني</button>';document.getElementById('kids-quiz-again').onclick=function(){renderQuiz(0,0)};return}
 var q=QUIZ[i],h='<p class="kids-note">السؤال '+num(i+1)+' من '+num(QUIZ.length)+' — النجوم: '+num(score)+' ⭐</p><div class="kids-quiz-dots" aria-hidden="true">'+QUIZ.map(function(_,k){return '<i class="'+(k<=i?'on':'')+'"></i>'}).join('')+'</div><h3 style="font-size:23px;line-height:1.6">'+e(q[0])+'</h3>';
 q[1].forEach(function(o,j){h+='<button type="button" class="kids-opt" data-opt="'+j+'"><span class="kids-letter" aria-hidden="true">'+['أ','ب','ج'][j]+'</span>'+e(o)+'</button>'});
 h+='<p class="kids-note" id="kids-quiz-msg" aria-live="polite"></p>';
 box.innerHTML=h;
 box.querySelectorAll('[data-opt]').forEach(function(b){b.onclick=function(){var j=+b.getAttribute('data-opt'),good=j===q[2];box.querySelectorAll('[data-opt]').forEach(function(x){x.disabled=true;if(+x.getAttribute('data-opt')===q[2])x.classList.add('good')});if(!good)b.classList.add('bad');document.getElementById('kids-quiz-msg').innerHTML=(good?'أحسنت ⭐ ':'قربت، ودي الإجابة الصح. ')+e(q[3])+' <button class="btn" id="kids-quiz-next">السؤال اللي بعده</button>';document.getElementById('kids-quiz-next').onclick=function(){renderQuiz(i+1,score+(good?1:0))}}});
}
function renderSurah(app,id){
 var s=null,six=0;SURAHS.forEach(function(x,ix){if(x.id===id){s=x;six=ix}});
 if(!s){location.hash='#/kids';return}
 var v=load(),stars=v.stars||{};
 var h=head('سورة '+s.name,'وضع الأطفال — حفظ وتسميع');
 h+='<a class="btn ghost" href="#/kids" style="display:inline-block;text-decoration:none;margin-bottom:12px">‹ كل سور الأطفال</a>';
 h+='<div class="kids-surah-head kc'+(six+1)+'"><span class="kids-ico" aria-hidden="true">'+s.icon+'</span><h3>سورة '+e(s.name)+'</h3><p>'+num(s.ayat.length)+' آيات'+(stars[s.id]?' — ⭐ حفظتها، ما شاء الله':' — اسمع وكرر وسمّع')+'</p></div>';
 h+='<div class="kids-panel"><p class="kids-note">اسمع السورة, كرر كل آية، وبعدين دوس على الآية عشان تخفيها وجرّب تسمّعها من حفظك. دوس عليها تاني عشان تظهر.</p>'+
 '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="kids-listen">▶ اسمع السورة</button><button class="btn ghost" id="kids-stop" disabled>⏹ إيقاف الصوت</button>'+
 '<button class="btn ghost" id="kids-hide-all">اخفي كل الآيات</button><button class="btn ghost" id="kids-show-all">اظهر كل الآيات</button></div>'+
 '<p class="kids-note" id="kids-audio-status" aria-live="polite"></p><p class="kids-note">الصوت بصوت مشاري راشد العفاسي وبيتحمّل من الإنترنت عند الضغط بس.</p></div>';
 s.ayat.forEach(function(a,i){h+='<div class="kids-ayah" data-ayah="'+i+'" role="button" tabindex="0" aria-label="آية '+(i+1)+'، اضغط للإخفاء أو الإظهار"><span class="kids-ayah-num" aria-hidden="true">'+num(i+1)+'</span>'+e(a)+'<small>دوس للإخفاء/الإظهار</small></div>'});
 h+='<div class="kids-panel"><button class="btn wide" id="kids-star">'+(stars[s.id]?'⭐ حفظتها — دوس للتراجع':'أنا حفظت السورة دي ⭐')+'</button><p class="kids-note">النجمة تشجيع منك لنفسك، والأحسن تسمّع على ولي أمرك أو معلمك.</p></div>';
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
