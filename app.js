const $ = id => document.getElementById(id);
const STORAGE = {words:"longzi_custom_words_v2", progress:"longzi_quiz_progress_v2", history:"longzi_quiz_history_v2"};
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let customWords = read(STORAGE.words, []);
let activeDeck = "HSK 1", cardIndex = 0, isFlipped = false, currentCards = HSK1;
let quiz = read(STORAGE.progress, null);
let activeQuestion = 0, quizQuestions = [], quizMode = "main", customQuizLevel = null;

function showScreen(id){document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));$(id).classList.add("active");window.scrollTo(0,0)}
function goHome(){showScreen("homeScreen");updateHomeStats()}
function updateHomeStats(){const h=read(STORAGE.history,[]);$("homeProgress").textContent=h.length?`ทำแบบทดสอบแล้ว ${h.length} ครั้ง · ล่าสุด ${h[0].percent}%`:"ยังไม่มีประวัติการทดสอบ"}
function openFlashcards(){showScreen("flashScreen");renderDeckTabs();selectDeck(activeDeck)}
function renderDeckTabs(){const levels=["HSK 1",...new Set(customWords.map(w=>w.level))];$("deckTabs").innerHTML=levels.map(l=>`<button class="deck-tab ${l===activeDeck?"active":""}" onclick="selectDeck('${l}')">${l}${l==="HSK 1"?"":` (${customWords.filter(w=>w.level===l).length})`}</button>`).join("")}
function selectDeck(level){activeDeck=level;currentCards=level==="HSK 1"?HSK1:customWords.filter(w=>w.level===level);if(!currentCards.length){activeDeck="HSK 1";currentCards=HSK1}cardIndex=0;isFlipped=false;renderDeckTabs();renderCard()}
function renderCard(){if(!currentCards.length)return;const c=currentCards[cardIndex];$("cardChinese").textContent=c.zh;$("cardPinyin").textContent=c.py;$("cardThai").textContent=c.th;$("cardEnglish").textContent=c.en;$("flashCount").textContent=`${cardIndex+1} / ${currentCards.length} คำ`;$("flipCard").classList.toggle("flipped",isFlipped)}
function flipCard(){isFlipped=!isFlipped;$("flipCard").classList.toggle("flipped",isFlipped)}
function moveCard(n){cardIndex=(cardIndex+n+currentCards.length)%currentCards.length;isFlipped=false;renderCard()}
$("addWordForm").addEventListener("submit",e=>{e.preventDefault();const w={zh:$("newChinese").value.trim(),py:$("newPinyin").value.trim(),th:$("newThai").value.trim(),en:$("newEnglish").value.trim(),level:$("newLevel").value};if(!w.zh||!w.py||!w.th||!w.en)return;if(HSK1.some(x=>x.zh===w.zh)){alert("คำนี้มีอยู่ในชุด HSK 1 แล้ว");return}customWords=customWords.filter(x=>x.zh!==w.zh);customWords.push(w);save(STORAGE.words,customWords);$("addWordForm").reset();activeDeck=w.level;renderDeckTabs();selectDeck(w.level);alert("เพิ่มคำศัพท์เรียบร้อยแล้ว!")});

function buildMainQuestions(){
 const pool=HSK1.filter(x=>x.zh!=="星期一"&&x.zh!=="星期二"&&x.zh!=="星期三"&&x.zh!=="星期四"&&x.zh!=="星期五"&&x.zh!=="星期六"&&x.zh!=="星期天");
 const pick=(i)=>pool[(i*7+11)%pool.length];
 const questions=[];
 for(let i=0;i<10;i++){let c=pick(i);questions.push({part:1,type:"choice",prompt:c.zh,sub:"เลือกคำแปลภาษาไทยที่ถูกต้อง",correct:c.th,options:makeOptions(c.th,pool.map(x=>x.th),i),word:c})}
 for(let i=0;i<10;i++){let c=pick(i+13);questions.push({part:2,type:"choice",prompt:c.th,sub:c.en,correct:c.zh,options:makeOptions(c.zh,pool.map(x=>x.zh),i+5),word:c})}
 for(let i=0;i<10;i++){let c=pick(i+27);questions.push({part:3,type:"typing",prompt:c.th,sub:"พิมพ์คำตอบเป็นภาษาจีนเท่านั้น",correct:c.zh,word:c})}
 // Five Chinese-to-pinyin and five pinyin-to-Thai matching pairs; options are deliberately shuffled.
 const matchA=Array.from({length:5},(_,i)=>pick(i+41)), matchB=Array.from({length:5},(_,i)=>pick(i+53));
 matchA.forEach((w,i)=>questions.push({part:4,type:"match",prompt:"จับคู่ตัวอักษรจีนกับพินอิน",sub:"เลือกพินอินที่ตรงกับคำศัพท์จีน",pairs:[{left:w.zh,correct:w.py,options:makeOptions(w.py,matchA.map(x=>x.py),i+3)}]}));
 matchB.forEach((w,i)=>questions.push({part:4,type:"match",prompt:"จับคู่พินอินกับคำแปลภาษาไทย",sub:"เลือกความหมายภาษาไทยที่ตรงกับพินอิน",pairs:[{left:w.py,correct:w.th,options:makeOptions(w.th,matchB.map(x=>x.th),i+8)}]}));
 for(let i=0;i<10;i++){let c=pick(i+67), other=pick(i+72);questions.push({part:5,type:"choice",prompt:makeSentence(c),sub:"เลือกคำศัพท์จีนที่เติมลงในช่องว่างได้ถูกต้อง",correct:c.zh,options:makeOptions(c.zh,[other.zh,...pool.map(x=>x.zh)],i+12),word:c})}
 return questions;
}
function makeOptions(correct,source,seed){let arr=[...new Set([correct,...source])].filter(Boolean);let out=[];for(let j=0;j<4;j++)out.push(arr[(seed*3+j*11+2)%arr.length]);if(!out.includes(correct))out[seed%4]=correct;return [...new Set(out)].sort((a,b)=>((a.charCodeAt(0)*7+seed)%97)-((b.charCodeAt(0)*7+seed)%97))}
function makeSentence(w){const samples={"吃":"我想___苹果。","喝":"我每天___水。","看":"我晚上___电视。","听":"我喜欢___音乐。","去":"明天我___学校。","来":"你什么时候___？","买":"我去商店___东西。","学习":"我在学校___汉语。","工作":"爸爸在医院___。","喜欢":"我___喝茶。","有":"我___一个朋友。","是":"他___我的老师。","认识":"我___他。","坐":"请___这儿。","写":"我会___汉字。","读":"我每天___书。","说":"你会___汉语吗？","回":"我下午___家。","想":"你___吃什么？","喝":"你___什么？"};return samples[w.zh]||`我想___。`}
function freshProgress(){return {part:1,index:0,answers:{},doneParts:[],questions:buildMainQuestions(),finished:false}}
function openQuiz(){showScreen("quizScreen");quiz=read(STORAGE.progress,null);if(!quiz)quiz=freshProgress();if(quiz.finished)quiz=null;if(!quiz){quiz=freshProgress();save(STORAGE.progress,quiz)}$("quizIntro").classList.remove("hidden");$("quizWorkspace").classList.add("hidden");$("quizResult").classList.add("hidden");renderCustomQuizLinks()}
function renderCustomQuizLinks(){const levels=[...new Set(customWords.map(w=>w.level))];$("customQuizArea").innerHTML=levels.length?`<h3>แบบทดสอบคำศัพท์เพิ่มเติม</h3><p class="small-note">สร้างจากคำศัพท์ที่คุณเพิ่มไว้ แยกตามระดับโดยอัตโนมัติ</p>`+levels.map(l=>`<div class="custom-deck-card"><b>${l}</b> · ${customWords.filter(w=>w.level===l).length} คำ <button class="soft-btn" onclick="startCustomQuiz('${l}')">เริ่มแบบทดสอบย่อย</button></div>`).join(""):""}
function startQuiz(){if(!quiz||quiz.finished)quiz=freshProgress();$("quizIntro").classList.add("hidden");$("quizResult").classList.add("hidden");$("quizWorkspace").classList.remove("hidden");quizMode="main";activeQuestion=quiz.index||0;renderQuestion()}
function startCustomQuiz(level){const words=customWords.filter(w=>w.level===level);if(!words.length)return;customQuizLevel=level;quizMode="custom";quizQuestions=Array.from({length:Math.min(10,words.length)},(_,i)=>{let w=words[i];return {part:1,type:"choice",prompt:w.zh,sub:"เลือกคำแปลภาษาไทย",correct:w.th,options:makeOptions(w.th,words.map(x=>x.th),i),word:w}});quiz={part:1,index:0,answers:{},doneParts:[],questions:quizQuestions,finished:false};$("quizIntro").classList.add("hidden");$("quizResult").classList.add("hidden");$("quizWorkspace").classList.remove("hidden");activeQuestion=0;renderQuestion()}
function getQuestions(){return quiz.questions||quizQuestions}
function getPartQuestions(){return getQuestions().filter(q=>q.part===quiz.part)}
function partKey(){return `${quizMode}-${quiz.part}`}
function getAnswer(){return quiz.answers[`${partKey()}-${activeQuestion}`]}
function setAnswer(v){quiz.answers[`${partKey()}-${activeQuestion}`]=v;saveQuiz();renderQuestion()}
function saveQuiz(){if(quizMode==="main")save(STORAGE.progress,quiz)}
function renderQuestion(){
 const qs=getPartQuestions();if(activeQuestion>=qs.length)activeQuestion=qs.length-1;if(activeQuestion<0)activeQuestion=0;
 const q=qs[activeQuestion];const partCount=qs.length;const answered=qs.filter((_,i)=>quiz.answers[`${partKey()}-${i}`]!==undefined&&quiz.answers[`${partKey()}-${i}`]!=="" ).length;
 $("partLabel").textContent=quizMode==="main"?`PART ${quiz.part}`:`${customQuizLevel} · แบบทดสอบย่อย`;
 $("progressBar").style.width=`${answered/partCount*100}%`;$("progressText").textContent=`${answered} / ${partCount}`;
 $("questionType").textContent=["","เลือกคำแปลที่ถูกต้อง","เลือกคำศัพท์จีนที่ถูกต้อง","พิมพ์คำตอบภาษาจีน","จับคู่คำศัพท์","เติมคำในประโยค"][quiz.part]||"แบบทดสอบ";
 $("questionNumber").textContent=`ข้อ ${activeQuestion+1} / ${partCount}`;$("questionPrompt").textContent=q.prompt;$("questionSub").textContent=q.sub||"";
 $("questionFeedback").textContent="";$("answerArea").innerHTML="";
 if(q.type==="choice"){const ans=getAnswer();$("answerArea").innerHTML=q.options.map(o=>`<button class="answer-option ${ans===o?"selected":""}" onclick="setAnswer(${JSON.stringify(o).replace(/"/g,'&quot;')})">${o}</button>`).join("")}
 else if(q.type==="typing"){const ans=getAnswer()||"";$("answerArea").innerHTML=`<input class="typing-answer" id="typedAnswer" lang="zh" placeholder="พิมพ์ตัวอักษรจีนที่นี่" value="${escapeAttr(ans)}" oninput="saveTyped(this.value)" autocomplete="off">`}
 else if(q.type==="match"){const saved=getAnswer()||{};$("answerArea").innerHTML=q.pairs.map((p,i)=>`<div class="match-row"><div class="match-term">${p.left}</div><select onchange="setMatch(${i},this.value)"><option value="">— เลือกคำตอบ —</option>${p.options.map(o=>`<option value="${escapeAttr(o)}" ${saved[i]===o?"selected":""}>${o}</option>`).join("")}</select></div>`).join("")}
 $("prevQuestion").disabled=activeQuestion===0;$("nextQuestion").textContent=activeQuestion===partCount-1?"ตรวจสอบ Part ✓":"ข้อถัดไป →";
 $("partStrip").innerHTML=(quizMode==="main"?[1,2,3,4,5]:[1]).map(p=>{let done=quiz.doneParts.includes(p),locked=quizMode==="main"&&p>1&&!quiz.doneParts.includes(p-1);return `<button class="part-chip ${p===quiz.part?"current":""} ${done?"done":""} ${locked?"locked":""}" ${locked?"disabled":`onclick="jumpPart(${p})"`}>Part ${p} ${done?"✓":locked?"🔒":""}</button>`}).join("");
 const complete=answered===partCount;$("nextPartBtn").disabled=!complete||quizMode==="custom";$("partHint").textContent=complete?"ตอบครบทุกข้อแล้ว สามารถตรวจสอบและไปต่อได้":"ตอบให้ครบทั้ง "+partCount+" ข้อเพื่อปลดล็อก Part ถัดไป";
}
function escapeAttr(s){return String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function saveTyped(v){quiz.answers[`${partKey()}-${activeQuestion}`]=v;saveQuiz()}
function setMatch(i,v){let a=getAnswer()||{};a[i]=v;setAnswer(a)}
function changeQuestion(n){const qs=getPartQuestions();if(n>0&&activeQuestion===qs.length-1){const complete=qs.every((_,i)=>{let a=quiz.answers[`${partKey()}-${i}`];return a!==undefined&&a!==""&&(typeof a!=="object"||Object.keys(a).length===1&&Object.values(a).every(Boolean))});if(!complete){$("questionFeedback").textContent="กรุณาตอบข้อนี้และข้อที่เหลือให้ครบก่อน";return}if(quizMode==="custom"){finishCustomQuiz();return}if(!quiz.doneParts.includes(quiz.part))quiz.doneParts.push(quiz.part);if(quiz.part===5){finishMainQuiz();return}quiz.part++;activeQuestion=0;quiz.index=0;saveQuiz();renderQuestion();return}activeQuestion=Math.max(0,Math.min(qs.length-1,activeQuestion+n));quiz.index=activeQuestion;saveQuiz();renderQuestion()}
function jumpPart(p){if(quizMode!=="main"||p>1&&!quiz.doneParts.includes(p-1))return;quiz.part=p;activeQuestion=0;quiz.index=0;saveQuiz();renderQuestion()}
function nextPart(){changeQuestion(1)}
function gradeQuestion(q,answer){if(q.type==="match")return q.pairs.every((p,i)=>answer&&answer[i]===p.correct);return String(answer||"").trim().toLowerCase()===String(q.correct).trim().toLowerCase()}
function finishMainQuiz(){const all=quiz.questions;let correct=0;const partCounters={1:0,2:0,3:0,4:0,5:0};const details=all.map((q,i)=>{const local=partCounters[q.part]++;let ans=quiz.answers[`main-${q.part}-${local}`];const ok=gradeQuestion(q,ans);if(ok)correct++;return {q,ans,ok}});const percent=Math.round(correct/all.length*100);const history=read(STORAGE.history,[]);history.unshift({date:new Date().toLocaleString("th-TH"),correct,total:all.length,percent});save(STORAGE.history,history.slice(0,30));quiz.finished=true;save(STORAGE.progress,quiz);showResult(details,correct,all.length,percent,history);localStorage.removeItem(STORAGE.progress)}
function finishCustomQuiz(){const qs=getQuestions();let correct=0;const details=qs.map((q,i)=>{let ans=quiz.answers[`custom-1-${i}`];const ok=gradeQuestion(q,ans);if(ok)correct++;return {q,ans,ok}});showResult(details,correct,qs.length,Math.round(correct/qs.length*100),[]);quiz=null}
function showResult(details,correct,total,percent,history){$("quizWorkspace").classList.add("hidden");$("quizIntro").classList.add("hidden");$("quizResult").classList.remove("hidden");$("quizResult").innerHTML=`<div class="result-header"><p class="eyebrow">YOUR RESULT</p><h2>ทำแบบทดสอบเสร็จแล้ว!</h2><div class="result-score">${percent}%</div><p>ตอบถูก ${correct} จาก ${total} ข้อ</p><button class="primary-btn" onclick="resetQuiz()">เริ่มทำแบบทดสอบใหม่ ↻</button></div><div class="result-parts">${[1,2,3,4,5].map(p=>{let rows=details.filter(x=>x.q.part===p);if(!rows.length)return "";let c=rows.filter(x=>x.ok).length;return `<div class="result-part"><b>Part ${p}</b><br>${c}/${rows.length} ถูก</div>`}).join("")}</div><h3>เฉลยคำตอบ</h3><div class="review-list">${details.map((x,i)=>`<div class="review-item ${x.ok?"correct":""}"><div>ข้อ ${i+1} · ${x.ok?"✓ ถูกต้อง":"✕ ไม่ถูกต้อง"}</div><strong>${x.q.prompt}</strong><div>คำตอบของคุณ: ${formatAnswer(x.ans)}</div><div class="answer-correct">คำตอบที่ถูก: ${x.q.type==="match"?x.q.pairs.map(p=>p.left+" → "+p.correct).join(" · "):x.q.correct}</div></div>`).join("")}</div>${history.length?`<div class="history-panel"><h3>สถิติการทำแบบทดสอบ</h3>${history.map(h=>`<div class="history-row"><span>${h.date}</span><b>${h.percent}% (${h.correct}/${h.total})</b></div>`).join("")}</div>`:""}`;
}
function formatAnswer(a){if(a===undefined||a===null||a==="")return"ไม่ได้ตอบ";if(typeof a==="object")return Object.values(a).join(" · ");return a}
function resetQuiz(){quiz=freshProgress();save(STORAGE.progress,quiz);quizMode="main";$("quizResult").classList.add("hidden");$("quizIntro").classList.remove("hidden");$("quizWorkspace").classList.add("hidden")}
updateHomeStats();renderCustomQuizLinks();
