import {normalize,fields,today,question,displayDate,due,readback} from './engine.mjs';
const $=id=>document.getElementById(id);
const storageKey='silai-saathi-orders-v1';
let draft=null;
let conflict=false;
let editBase=null;
let scope='Today';
let attempts=0;
let recognition=null;
let conversation=false;
let speechSeq=0;
function stored() {
  const value=JSON.parse(localStorage.getItem(storageKey)||'[]');
  if(!Array.isArray(value)) throw new Error('Invalid book');
  return value;
}
function say(text,listen=false) {
  stopListening();
  const sequence=++speechSeq;
  if(!window.speechSynthesis) {
    if(listen && conversation) startListening();
    return;
  }
  speechSynthesis.cancel();
  const voice=new SpeechSynthesisUtterance(text);
  voice.lang='hi-IN';
  voice.onend=()=>{
    if(sequence===speechSeq && listen && conversation) startListening();
  };
  speechSynthesis.speak(voice);
}
function element(tag,text,cls) {
  const el=document.createElement(tag);
  el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function renderBook() {
  const host=$('orders');
  host.replaceChildren();
  document.querySelectorAll('[data-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scope===scope)));
  let orders;
  try {
    const all=stored();
    orders=due(all,scope);
    $('todayCount').textContent=due(all,'Today').length;
    $('eveCount').textContent=due(all,'Evening').length;
  }
  catch {host.textContent='Order book unavailable. Check browser storage.';return;}
  if(!orders.length) {
    const empty=element('div','','empty');
    empty.append(element('strong','No pickups '+(scope==='All'?'saved yet':scope==='Today'?'today':'this evening')),element('span','Confirmed tokens appear here.'));
    host.append(empty);
  }
  for(const o of orders) {
    const card=element('article','','order');
    const token=element('div','','token');
    token.append(element('small','TOKEN'),element('strong',o.token));
    const work=element('div','','work');
    work.append(element('h3',[o.colour,o.garment].filter(Boolean).join(' ')),element('p',o.action+' '+o.amount+' '+o.unit));
    const pickup=element('div','','pickup');
    pickup.append(element('strong',o.time),element('small',displayDate(o.date)));
    card.setAttribute('aria-label','Token '+o.token);
    card.append(token,work,pickup);
    host.append(card);
  }
}
function review() {
  $('review').hidden=!draft;
  renderBook();
  if(!draft) return;
  $('draftTitle').textContent='Token '+(draft.token||'—');
  $('facts').replaceChildren();
  const items={Garment:[draft.colour,draft.garment].filter(Boolean).join(' '),Alteration:[draft.action,draft.amount,draft.unit].filter(Boolean).join(' '),Pickup:[draft.date&&displayDate(draft.date),draft.time].filter(Boolean).join(' · ')};
  for(const [label,value] of Object.entries(items)) $('facts').append(element('dt',label),element('dd',value||'Awaiting detail'));
  $('prompt').textContent=conflict?'Token already exists. Say “edit karo” to review the replacement, or cancel.':question(draft)||'Sahi hai? Confirm or speak a correction.';
  $('save').disabled=!conflict&&!!question(draft);
  $('save').textContent=conflict?'Review replacement':'Haan · Save';
  $('measure').hidden=!!draft.amount||attempts<2;
}
function report(text) {$('status').textContent=text;}
function clearDraft() {
  draft=null;
  conflict=false;
  editBase=null;
  attempts=0;
  conversation=false;
  stopListening();
  speechSeq++;
  window.speechSynthesis?.cancel();
  review();
}
function save() {
  if(!draft) return;
  if(conflict) {
    const previous=stored().find(o=>o.token===draft.token);
    editBase=JSON.stringify(previous);
    draft={...previous,...draft};
    conflict=false;
    review();
    repeat();
    return;
  }
  if(question(draft)) {review();repeat();return;}
  try {
    const orders=stored();
    const existing=orders.find(o=>o.token===draft.token);
    if(existing && JSON.stringify(existing)!==editBase) {
      conflict=true;
      review();
      repeat();
      return;
    }
    localStorage.setItem(storageKey,JSON.stringify([...orders.filter(o=>o.token!==draft.token),draft]));
    const token=draft.token;
    scope=draft.date===today()?'Today':'All';
    clearDraft();
    report('Token '+token+' saved on this device.');
    say('टोकन '+token+' सेव हो गया');
  } catch {report('Could not save. Your draft is still here. Check available browser storage.');}
}
function repeat() {
  if(!draft) return;
  say(readback(draft)+'. '+$('prompt').textContent,true);
}
function listenBook() {
  const items=due(stored(),scope);
  say(items.length?items.map(readback).join('। '):'कोई ऑर्डर नहीं है।');
}
function process(raw) {
  if(!raw.trim()) return;
  const text=normalize(raw);
  report('Heard “'+raw+'”');
  if(/^(radd|cancel|discard)\b/.test(text)) {
    clearDraft();report('Draft discarded.');return;
  }
  if(draft && conflict && /\b(edit|बदलो|एडिट)\b/.test(text)) {save();return;}
  if(draft && /^(haan|yes|confirm|save|सेव)\b/.test(text)) {
    if(conflict) {repeat();return;}
    save();return;
  }
  if(/\b(order|orders|pickups)\b/.test(text)&&!/\btoken\b/.test(text)) {
    scope=text.includes('evening')?'Evening':'Today';
    renderBook();listenBook();return;
  }
  const parsed=fields(raw);
  if(!draft && !Object.keys(parsed).length) {
    report('Try “Token 27, navy pant…”');
    return;
  }
  if(conflict) {repeat();return;}
  attempts++;
  const prevToken=draft?.token;
  draft={...draft,...parsed};
  if(prevToken!==draft.token) {
    editBase=null;
    const existing=stored().find(o=>o.token===draft.token);
    conflict=!!existing;
    if(existing) report('Existing order: '+readback(existing));
  }
  review();repeat();
}
function stopListening() {
  if(recognition) {
    recognition.onend=null;
    recognition.onresult=null;
    recognition.onerror=null;
    recognition.abort();
    recognition=null;
  }
  $('mic').textContent='◉  Bolo · Speak';
}
function startListening() {
  const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognizer) {
    $('dictation').open=true;
    $('utterance').focus();
    report('Use Wispr Flow or your keyboard microphone in the instruction box.');
    return;
  }
  stopListening();
  const r=new Recognizer();
  recognition=r;
  r.lang='hi-IN';
  r.interimResults=true;
  r.onstart=()=>{report('Listening…');$('mic').textContent='■  Stop listening';};
  r.onresult=e=>{
    const result=e.results[e.resultIndex];
    if(!result.isFinal) {report(result[0].transcript);return;}
    const words=result[0].transcript;
    stopListening();
    process(words);
  };
  r.onerror=e=>{
    conversation=false;
    $('dictation').open=true;
    report('Microphone: '+e.error+'. Use Wispr Flow or type below.');
  };
  r.onend=()=>{recognition=null;$('mic').textContent='◉  Bolo · Speak';};
  try {r.start();} catch {stopListening();$('dictation').open=true;report('Microphone unavailable. Dictate or type below.');}
}
$('mic').onclick=()=>{
  if(recognition) {conversation=false;stopListening();report('Listening stopped.');return;}
  window.speechSynthesis?.cancel();
  conversation=true;
  startListening();
};
$('form').onsubmit=e=>{
  e.preventDefault();
  const value=$('utterance').value;
  $('utterance').value='';
  process(value);
};
$('measure').onsubmit=e=>{
  e.preventDefault();
  process($('amount').value+' '+$('unit').value);
};
$('save').onclick=save;
$('cancel').onclick=()=>process('cancel');
$('repeat').onclick=repeat;
$('listen').onclick=listenBook;
document.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;renderBook();});
window.addEventListener('storage',renderBook);
$('date').textContent=displayDate(today())+' · India';
renderBook();
