/* ديننا — وصية رسول الله ﷺ: حساب محلي فقط، من غير حساب أو إرسال بيانات */
(function(){
'use strict';
var KEY='deenna.women.v1';
function load(){try{var v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch(e){return{}}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
function dparse(s){if(!s)return null;var p=s.split('-').map(Number);if(p.length!==3)return null;var d=new Date(p[0],p[1]-1,p[2]);return isNaN(d)?null:d}
function dkey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function add(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
function diff(a,b){return Math.round((new Date(a.getFullYear(),a.getMonth(),a.getDate())-new Date(b.getFullYear(),b.getMonth(),b.getDate()))/86400000)}
function fmt(d){try{return d.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){return dkey(d)}}
function num(n){return typeof arNum==='function'?arNum(n):String(n)}
function e(s){return typeof esc==='function'?esc(s):String(s==null?'':s)}
var style='<style>'+
'.wgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.wfield label{display:block;font-size:13px;margin:0 0 6px;color:var(--ink-2)}'+
'.wfield input{width:100%;box-sizing:border-box;min-height:48px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);padding:10px;font:inherit}'+
'.wstat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px}.wstat b{display:block;font-size:20px;color:var(--gold-ink);margin-top:4px}.wstat span{font-size:13px;color:var(--ink-3)}'+
'.wrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}.wrow:last-child{border-bottom:0}'+
'.wbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.wsmall{font-size:13px;line-height:1.9;color:var(--ink-2)}'+
'.wblur{filter:blur(10px);pointer-events:none;user-select:none}@media(max-width:520px){.wgrid{grid-template-columns:1fr}}'+
'</style>';
function calc(v){
 var start=dparse(v.last),cycle=Math.min(45,Math.max(20,+v.cycle||28)),dur=Math.min(15,Math.max(1,+v.duration||6)),today=new Date();
 if(!start)return null;
 var elapsed=diff(today,start),cycles=elapsed>=0?Math.floor(elapsed/cycle):0,curStart=add(start,cycles*cycle);
 if(elapsed<0)curStart=start;
 var next=add(curStart,cycle),end=add(curStart,dur-1),ov=add(next,-14);
 return{start:start,cycle:cycle,dur:dur,elapsed:elapsed,day:elapsed>=0?elapsed%cycle+1:null,curStart:curStart,next:next,end:end,ov:ov,fertileStart:add(ov,-5),fertileEnd:add(ov,1),toNext:diff(next,today),inPeriod:elapsed>=0&&(elapsed%cycle)<dur};
}
function render(){
 var app=document.getElementById('app');if(!app)return;
 if(typeof navBar==='function')navBar('more');
 var v=load(),c=calc(v),qadaTotal=Math.max(0,+v.qadaTotal||0),qadaDone=Math.min(qadaTotal,Math.max(0,+v.qadaDone||0));
 var birth=dparse(v.birth),nifasEnd=dparse(v.nifasEnd),today=new Date();
 var h=style+(typeof topbar==='function'?topbar('وصية رسول الله ﷺ','الدورة والقضاء وأحكام الحيض والنفاس',{back:true}):'');
 h+='<div id="women-body"><div class="section"><h3>وصية رسول الله ﷺ</h3></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>خصوصيتك أولًا</div><p class="wsmall">التواريخ والأيام اللي تدخليها بتتحفظ على جهازك بس، ومش بتتبعت لحساب أو خادم من القسم ده. أي حد يقدر يفتح موبايلك وهو مفتوح ممكن يشوفها، فاستخدمي زر الإخفاء واقفلي الجهاز.</p><div class="wbtns"><button class="btn ghost" id="w-hide">إخفاء البيانات</button><button class="btn ghost" id="w-delete">حذف كل بيانات القسم</button></div></div>';
 h+='<div class="section"><h3>حساب الدورة الشهرية</h3></div><div class="card"><div class="wgrid">'+
 '<div class="wfield"><label for="w-last">أول يوم في آخر دورة</label><input id="w-last" type="date" value="'+e(v.last||'')+'"></div>'+
 '<div class="wfield"><label for="w-cycle">طول الدورة المعتاد بالأيام</label><input id="w-cycle" type="number" min="20" max="45" inputmode="numeric" value="'+e(v.cycle||28)+'"></div>'+
 '<div class="wfield"><label for="w-duration">مدة نزول الدم المعتادة بالأيام</label><input id="w-duration" type="number" min="1" max="15" inputmode="numeric" value="'+e(v.duration||6)+'"></div>'+
 '</div><div class="wbtns"><button class="btn" id="w-save">احسبي واحفظي على الجهاز</button></div>';
 if(c){
  h+='<div class="wgrid" style="margin-top:14px" aria-live="polite">'+
  '<div class="wstat"><span>اليوم في الدورة</span><b>'+(c.day?('اليوم '+num(c.day)):'لسه ما بدأتش')+'</b><span>'+(c.inPeriod?'حسب حسابك: أيام الدم المتوقعة':'حسب حسابك: خارج أيام الدم المتوقعة')+'</span></div>'+
  '<div class="wstat"><span>نهاية الدم المتوقعة</span><b>'+e(fmt(c.end))+'</b><span>تقدير حسب مدتك المعتادة</span></div>'+
  '<div class="wstat"><span>الدورة الجاية المتوقعة</span><b>'+e(fmt(c.next))+'</b><span>'+(c.toNext>=0?('بعد '+num(c.toNext)+' يوم'):'الموعد المتوقع عدى')+'</span></div>'+
  '<div class="wstat"><span>التبويض المتوقع</span><b>'+e(fmt(c.ov))+'</b><span>نافذة الخصوبة التقديرية: '+e(fmt(c.fertileStart))+' إلى '+e(fmt(c.fertileEnd))+'</span></div></div>';
 }else h+='<p class="wsmall">دخلي أول يوم في آخر دورة عشان يظهر الحساب.</p>';
 h+='<p class="wsmall"><b>تنبيه:</b> دي تقديرات من متوسط دورتك، وممكن تتغير مع التوتر والمرض والأدوية والرضاعة. ما تعتمديش عليها وحدها لمنع الحمل أو تشخيص الحمل. لو الدورة غير منتظمة جدًا، أو النزيف شديد/طويل، أو فيه ألم شديد أو دوخة، راجعي طبيبة.</p></div>';
 h+='<div class="section"><h3>أيام قضاء الصيام</h3></div><div class="card">'+
 '<div class="wgrid"><div class="wstat"><span>أيام عليكِ</span><b>'+num(qadaTotal)+'</b></div><div class="wstat"><span>قضيتي</span><b>'+num(qadaDone)+'</b></div><div class="wstat"><span>الباقي</span><b>'+num(qadaTotal-qadaDone)+'</b></div></div>'+
 '<div class="wgrid" style="margin-top:12px"><div class="wfield"><label for="w-qada-total">عدد أيام القضاء الكلي</label><input id="w-qada-total" type="number" min="0" max="366" inputmode="numeric" value="'+qadaTotal+'"></div>'+
 '<div class="wfield"><label for="w-qada-done">اللي قضيتيه</label><input id="w-qada-done" type="number" min="0" max="366" inputmode="numeric" value="'+qadaDone+'"></div></div>'+
 '<div class="wbtns"><button class="btn" id="w-qada-save">احفظي القضاء</button><button class="btn ghost" id="w-qada-plus">قضيت يوم النهاردة +١</button></div>'+
 '<p class="wsmall">الحائض والنفساء تقضيان الصيام الواجب اللي فاتهما، ولا تقضيان صلوات أيام الحيض والنفاس. القضاء ممكن متفرق أو متتابع، والأفضل إتمامه قبل رمضان اللي بعده ما أمكن.</p></div>';
 h+='<div class="section"><h3>متابعة النفاس</h3></div><div class="card"><div class="wgrid">'+
 '<div class="wfield"><label for="w-birth">تاريخ الولادة</label><input id="w-birth" type="date" value="'+e(v.birth||'')+'"></div>'+
 '<div class="wfield"><label for="w-nifas-end">تاريخ انقطاع الدم إن حصل</label><input id="w-nifas-end" type="date" value="'+e(v.nifasEnd||'')+'"></div></div>'+
 '<div class="wbtns"><button class="btn" id="w-nifas-save">احفظي متابعة النفاس</button></div>';
 if(birth){var days=nifasEnd?diff(nifasEnd,birth)+1:diff(today,birth)+1;h+='<p class="wsmall" aria-live="polite">المدة المحسوبة من الولادة: <b>'+num(Math.max(0,days))+' يوم</b>'+(nifasEnd?' حتى انقطاع الدم.':' حتى النهاردة.')+'</p>'}
 h+='<p class="wsmall">لو الدم انقطع قبل الأربعين وظهر الطهر، تغتسل المرأة وتصلي وتصوم؛ ومش لازم تستنى الأربعين. أكثر النفاس عند جمهور الفقهاء أربعون يومًا، وعند الشافعية ستون. لو استمر الدم أو كان شديدًا أو معه حرارة/ألم/رائحة غير معتادة، لازم مراجعة طبية عاجلة وسؤال أهل العلم عن حالتك.</p></div>';
 h+='<div class="section"><h3>أحكام الحيض والنفاس باختصار</h3></div><div class="card"><div class="wsmall">'+
 '<div class="wrow"><span><b>الصلاة والصيام</b><br>لا تصلي ولا تصوم الحائض أو النفساء وقت الدم. تقضي الصيام الواجب، ولا تقضي الصلوات.</span></div>'+
 '<div class="wrow"><span><b>الطهر والغسل</b><br>إذا انقطع الدم وظهرت علامة الطهر، تغتسل وترجع للصلاة والصيام. الصفرة والكدرة المتصلة بالحيض لها تفاصيل، وما بعد الطهر لا تُعد حيضًا عند كثير من أهل العلم.</span></div>'+
 '<div class="wrow"><span><b>الجماع</b><br>يحرم الجماع في الفرج أثناء الحيض حتى تطهر وتغتسل، لقوله تعالى في سورة البقرة ٢٢٢. ما دون ذلك له تفاصيل عند الفقهاء.</span></div>'+
 '<div class="wrow"><span><b>الذكر والدعاء</b><br>يجوز الذكر والدعاء والصلاة على النبي ﷺ وسماع القرآن. قراءة القرآن ومس المصحف ودخول المسجد والطواف فيها خلاف وتفاصيل بين المذاهب، فاسألي من تثقين بعلمه عن مذهبك وحالتك.</span></div>'+
 '<div class="wrow"><span><b>مدة الحيض</b><br>الفقهاء مختلفون في أقل الحيض وأكثره: الحنفية أكثره عشرة أيام، والشافعية والحنابلة خمسة عشر، وللمالكية تفصيل بحسب العادة. عشان كده التطبيق ما بيحكمش إن دمك حيض أو استحاضة.</span></div>'+
 '<div class="wrow"><span><b>الاستحاضة</b><br>الدم المستمر خارج العادة أو بعد أكثر مدة معتبرة قد يكون استحاضة؛ وحكمها غالبًا الوضوء لكل صلاة مع الصلاة والصيام، لكن تحديدها يحتاج معرفة العادة والتمييز وسؤال مختص.</span></div>'+
 '</div><p class="wsmall"><b>القسم ده تعليمي وتنظيمي، مش فتوى شخصية.</b> الحالات الخاصة—خصوصًا اضطراب الدم، الحمل، الرضاعة، الأدوية، وقرب رمضان—تتسأل فيها جهة إفتاء موثوقة وطبيبة عند الحاجة.</p></div>';
 h+='<div class="section"><h3>سلاسل مرئية للنساء</h3></div><div class="card"><div class="card-h"><span class="dot"></span>سلسلة أمهات المؤمنين</div>'+
 '<p class="wsmall">سلسلة م. علاء حامد في سير زوجات النبي ﷺ أمهات المؤمنين رضي الله عنهن، بشكل تاريخي وتربوي، مع المعاني الإيمانية والثمرات التربوية. السلسلة ١٢ حلقة: خديجة، سودة، عائشة في أربعة دروس، حفصة، أم سلمة، زينب بنت خزيمة وزينب بنت جحش، جويرية وأم حبيبة، صفية، وميمونة رضي الله عنهن.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/playlist?list=PL1i_D1Vw3d5ND66UyzMRvBoHF7VuhzAPB" target="_blank" rel="noopener">▶ شوفي السلسلة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>قدوتكِ</div>'+
 '<p class="wsmall">سلسلة الشيخ أمجد سمير لكل فتاة، في سير نساء اصطفاهن الله وموطن القدوة في إيمانهن وثباتهن وصبرهن. السلسلة ٦ حلقات: السيدة مريم عليها السلام في ثلاثة دروس، والسيدة آسية، والسيدة خديجة، والسيدة فاطمة رضي الله عنهن.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/playlist?list=PLZ2CTN6B0iQU" target="_blank" rel="noopener">▶ شوفي السلسلة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>فترة الخطوبة — د. هالة سمير</div>'+
 '<p class="wsmall">سلسلة د. هالة سمير عن فترة الخطوبة والاستعداد للزواج: اختيار شريك الحياة، ضوابط الخطوبة وفترة العقد، علامات التحذير وأسباب فسخ الخطوبة، حدود العلاقات، صلاة الاستخارة، وإجابات عن أسئلة ومشكلات شائعة قبل الزواج.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/playlist?list=PLk-FjFTRMdpjT6Vi0Qx0atMifMUGRrToh" target="_blank" rel="noopener">▶ شوفي السلسلة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>التربية في ساعتين — أ. سولافا سليم</div>'+
 '<p class="wsmall">حلقة من بودكاست عقلية بعنوان «اتعلم كل حاجة عن التربية في ساعتين» مع أ. سولافا سليم: بناء شخصية الطفل ومسؤوليته، دور الأب، الطفل العنيد، الثواب والعقاب، الكذب والغضب وخناقات الإخوة والمقارنة، المذاكرة والعبادات والقيم، والسوشيال ميديا.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=-B17AC_fnUk" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>مدرسة الأحزاب — م. علاء حامد</div>'+
 '<p class="wsmall">سلسلة م. علاء حامد في تأملات إيمانية وفوائد تربوية من مدارسة سورة الأحزاب، وقيم عظيمة على رأسها مزيد من الحب والتعظيم لرسول الله ﷺ. السلسلة ٩ حلقات: مدرسة حب النبي ﷺ، زلزال القلوب وغزوة الأحزاب، كشف القلوب، بنو قريظة وتخيير الزوجات، وللنساء أحزاب (أهم دروس السورة للبنات)، زواج من السماء، الطلاق الجميل، مدرسة الأخلاق والحياء، وحجابك أمانة.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/playlist?list=PL1i_D1Vw3d5NV3CWALZEh2dCcj1F4VHi2" target="_blank" rel="noopener">▶ شوفي السلسلة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>كيف تحافظ المرأة المسلمة على هويتها؟ — د. هيفاء يونس</div>'+
 '<p class="wsmall">الحلقة الأولى من بودكاست ملهمات مع الدكتورة هيفاء يونس، الطبيبة والداعية والباحثة الإسلامية: رحلتها بين الطب والإيمان والعمل الإنساني، وقوة المرأة المسلمة المستمدة من إيمانها، والتوازن بين العمل والأسرة والدور المجتمعي، ورضا الله بوصلة في القرارات، ورمضان فرصة للتغيير، وفهم القرآن وتدبره لا حفظه فقط.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=sWCo9TqFuZA" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>ضوابط فترة الخطوبة — د. أحمد العربي</div>'+
 '<p class="wsmall">فيديو بعنوان «ضوابط فترة الخطوبة» مع د. أحمد العربي، عن الحدود والضوابط الشرعية للتعامل بين المخطوبين قبل عقد القران.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=KNwc5gMvL7Q" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>قناة د. عبد الرحمن منصور — علم النفس الأسري</div>'+
 '<p class="wsmall">قناة د. عبد الرحمن منصور، استشاري علم النفس الأسري، في التأهيل للزواج واستقرار الأسرة والعلاقة الزوجية والتربية، بمنهج يجمع بين التأصيل الشرعي وعلم النفس، ومن موضوعاتها الطلاق العاطفي والمودة والرحمة وحل المشكلات الزوجية.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/@dramansourfamily" target="_blank" rel="noopener">▶ شوفي القناة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>الحب والعلاقات والحدود</div>'+
 '<p class="wsmall">سلسلة عن الحدود في العلاقات، والتعلق والحب المرهق، والأعلام الحمراء، والخروج من العلاقات المؤذية، وما يتبقى بعدها من أسئلة. السلسلة ٩ حلقات: الحدود في العلاقات في ثلاثة أجزاء، حب الذات، الأسئلة العالقة بعد انتهاء العلاقات، علاقات الحب والانصهار والعشق، الحنين الزائف، الأعلام الحمراء الحقيقية في العلاقات، وخطوات الخروج من علاقة مرهقة.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/playlist?list=PLOjvW1C4hDCk8_131wbw-IeZ5HlKzhDZk" target="_blank" rel="noopener">▶ شوفي السلسلة على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>هل ظلم الإسلام المرأة؟ — دين وطين</div>'+
 '<p class="wsmall">حلقة من برنامج «دين وطين» عن مكانة المرأة في الإسلام: هل فضّل الرجل على المرأة، وتكريم الإسلام للمرأة، وعمل المرأة أم تفرغها للأسرة، ومواضع فُضّلت فيها المرأة، والحكمة من الحجاب، ودور الأخ في حياة أخته.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=kzAoyt3gkSQ" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>المرأة المسلمة ومسؤولية الحفاظ على الدين والأسرة — الشيخ سعيد الكملي</div>'+
 '<p class="wsmall">محاضرة للشيخ سعيد الكملي عن المرأة المسلمة ومسؤوليتها في الحفاظ على الدين والأسرة، أُلقيت في مركز أم الدرداء الصغرى للنساء.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=c77yWjX6K98" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="card"><div class="card-h"><span class="dot"></span>دور المرأة المسلمة في بناء جيل التمكين — الشيخ أبو إسحاق الحويني</div>'+
 '<p class="wsmall">محاضرة للشيخ أبو إسحاق الحويني عن دور المرأة المسلمة في بناء جيل التمكين، وأثر الأم الصالحة في تربية الأبناء وإعداد جيل صالح.</p>'+
 '<div class="wbtns"><a class="btn" href="https://www.youtube.com/watch?v=RO5x6vlz3Ek" target="_blank" rel="noopener">▶ شوفي الفيديو على يوتيوب</a></div>'+
 '<p class="wsmall">الرابط بيفتح يوتيوب بره التطبيق، ومحتاج إنترنت.</p></div>';
 h+='<div class="section"><h3>المصادر</h3></div><div class="card"><p class="wsmall">'+
 '• القرآن الكريم: البقرة ١٨٤–١٨٥ في قضاء الصيام، والبقرة ٢٢٢ في الحيض.<br>'+
 '• صحيح مسلم ٣٣٥: حديث عائشة رضي الله عنها في قضاء الصوم دون الصلاة.<br>'+
 '• <a href="https://shamela.ws/book/432/40" target="_blank" rel="noopener">فتاوى دار الإفتاء المصرية — عبادة الحائض والنفساء</a><br>'+
 '• <a href="https://shamela.ws/book/6193/27" target="_blank" rel="noopener">القوانين الفقهية — باب الحيض والنفاس والطهر والاستحاضة</a><br>'+
 '• <a href="https://islamweb.com/ar/library/content/18/1284/%D9%83%D8%AA%D8%A7%D8%A8-%D8%A7%D9%84%D8%AD%D9%8A%D8%B6-%D9%88%D8%A7%D9%84%D9%86%D9%81%D8%A7%D8%B3" target="_blank" rel="noopener">المبسوط — كتاب الحيض والنفاس</a>'+
 '</p></div>';
 h+='</div>'+(typeof QUIET!=='undefined'?QUIET:'');
 app.innerHTML=h;
 function val(id){var x=document.getElementById(id);return x?x.value:''}
 document.getElementById('w-save').onclick=function(){v.last=val('w-last');v.cycle=Math.min(45,Math.max(20,+val('w-cycle')||28));v.duration=Math.min(15,Math.max(1,+val('w-duration')||6));save(v);render();if(typeof toast==='function')toast('اتحفظ على جهازك بس')};
 document.getElementById('w-qada-save').onclick=function(){v.qadaTotal=Math.min(366,Math.max(0,+val('w-qada-total')||0));v.qadaDone=Math.min(v.qadaTotal,Math.max(0,+val('w-qada-done')||0));save(v);render()};
 document.getElementById('w-qada-plus').onclick=function(){v.qadaTotal=Math.max(0,+v.qadaTotal||0);v.qadaDone=Math.min(v.qadaTotal,(+v.qadaDone||0)+1);save(v);render()};
 document.getElementById('w-nifas-save').onclick=function(){v.birth=val('w-birth');v.nifasEnd=val('w-nifas-end');save(v);render()};
 document.getElementById('w-hide').onclick=function(){var b=document.getElementById('women-body');b.classList.toggle('wblur');this.textContent=b.classList.contains('wblur')?'إظهار البيانات':'إخفاء البيانات'};
 document.getElementById('w-delete').onclick=function(){if(confirm('حذف كل بيانات وصية رسول الله ﷺ من الجهاز؟')){try{localStorage.removeItem(KEY)}catch(e){}render()}};
}
window.DeennaWomen={render:render,calc:calc};
if((location.hash||'').replace(/^#\/?/,'')==='women')render();
})();
