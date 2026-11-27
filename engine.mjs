const vocabulary = {
  'टोकन':'token','टोकेन':'token','सत्ताईस':'27','सत्ताइस':'27','sattais':'27',
  'नेवी':'navy','नीली':'blue','नीला':'blue','काली':'black','काला':'black','ब्लू':'blue','ब्लैक':'black',
  'पैंट':'pant','पेंट':'pant','पतलून':'pant','जींस':'jeans','इंच':'inch','इंचों':'inch','सेंटीमीटर':'cm',
  'छोटी':'shorten','छोटा':'shorten','छोटे':'shorten','कम':'shorten','लंबी':'lengthen','लंबा':'lengthen',
  'एक':'1','दो':'2','तीन':'3','चार':'4','पांच':'5','पाँच':'5','छह':'6','छः':'6','छे':'6','सात':'7','आठ':'8','नौ':'9','दस':'10','ग्यारह':'11','बारह':'12',
  'डेढ़':'1.5','डेढ़':'1.5','आधा':'0.5','ढाई':'2.5','पौना':'0.75',
  'सोमवार':'monday','मंगलवार':'tuesday','बुधवार':'wednesday','गुरुवार':'thursday','शुक्रवार':'friday','शनिवार':'saturday','रविवार':'sunday',
  'आज':'today','कल':'tomorrow','शाम':'evening','सुबह':'morning','दोपहर':'afternoon','रात':'night','बजे':'baje',
  'हाँ':'haan','हां':'haan','सेव':'save','करो':'karo','रद्द':'cancel','बताओ':'batao','ऑर्डर':'order','ऑर्डर्स':'orders','नहीं':'nahi',
  ek:'1',one:'1',two:'2',teen:'3',three:'3',chaar:'4',four:'4',paanch:'5',five:'5',chhe:'6',chhah:'6',six:'6',saat:'7',seven:'7',aath:'8',eight:'8',nau:'9',nine:'9',das:'10',ten:'10',
  dedh:'1.5',aadha:'0.5',half:'0.5',dhai:'2.5',aaj:'today',kal:'tomorrow',shaam:'evening',sham:'evening',subah:'morning',dopahar:'afternoon',raat:'night',shukravaar:'friday',shukravar:'friday'
};
export function normalize(input) {
  return input.normalize('NFC').toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406))
    .replace(/\b(a |one )?half an? inch\b/g,'0.5 inch')
    .replace(/\bek aur aadha\b/g,'1.5').replace(/\bdo (?=inch|cm|baje)/g,'2 ')
    .replace(/[\p{L}\p{M}]+/gu,w=>vocabulary[w]??w);
}
export function today(now=new Date()) {
  return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
const weekdays=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
export function fields(raw,now=new Date()) {
  const s=normalize(raw);
  const out={};
  const token=s.match(/\btoken\s*(?:number\s*|no\.?\s*|#)?(\d{1,4})\b/);
  if(token) out.token=String(Number(token[1]));
  const garment=s.match(/\b(pants?|trousers?|jeans)\b/);
  if(garment) out.garment=garment[1]==='jeans'?'Jeans':'Trousers';
  const colour=s.match(/\b(navy|blue|black|grey|gray|green|white|brown|beige)\b/);
  if(colour) out.colour=colour[1];
  if(/\b(chhot[iae]|chhot[ie]e|shorten|shorter|short|kam)\b/.test(s)) out.action='Shorten';
  if(/\b(lamb[ai]|lengthen|longer)\b/.test(s)) out.action='Lengthen';
  const measures=[...s.matchAll(/(?<![\d.\/-])(\d+(?:\.\d+)?)\s*(inches|inch|cm|centimet(?:er|re)s?)\b/g)];
  const unsupportedFraction=/[0-9]\s*[/⁄]\s*[0-9]|[¼½¾]|(?:minus|negative|-)\s*\d/.test(s);
  const accepted=measures.filter(m=>!/^\s*(nahi|nahin|not)\b/.test(s.slice(m.index+m[0].length)));
  if(!unsupportedFraction && accepted.length===1 && Number(accepted[0][1])>0 && Number(accepted[0][1])<=50) {
    out.amount=Number(accepted[0][1]);
    out.unit=accepted[0][2].startsWith('in')?'in':'cm';
  } else if(measures.length || /\b(?:inch|cm|inches)\b/.test(s)) {
    out.amount=null;
    out.unit=null;
  }
  const base=new Date(today(now)+'T12:00:00Z');
  const weekday=weekdays.findIndex(w=>s.includes(w));
  const offset=s.includes('tomorrow')?1:s.includes('today')?0:weekday>=0?(weekday-base.getUTCDay()+7)%7:null;
  if(offset!==null) {
    base.setUTCDate(base.getUTCDate()+offset);
    out.date=base.toISOString().slice(0,10);
  }
  const time=s.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(baje|am|pm)\b/);
  if(time) {
    let hour=Number(time[1]);
    const pm=/evening|afternoon|night|\bpm\b|\dpm\b/.test(s);
    const am=/morning|\bam\b|\dam\b/.test(s);
    if(hour>=1 && hour<=12 && pm!==am) {
      hour=hour%12+(pm?12:0);
      out.time=String(hour).padStart(2,'0')+':'+(time[2]||'00');
    } else out.time=null;
  } else if(/\b(evening|morning|afternoon|night)\b/.test(s)) out.time=null;
  return out;
}
export function question(d) {
  if(!d.token) return 'Paper token ka number?';
  if(!d.garment) return 'Pant ya jeans?';
  if(!d.action) return 'Chhoti ya lambi karni hai?';
  if(!d.amount || !d.unit) return 'Kitna badalna hai? Amount aur unit boliye.';
  if(!d.date) return 'Pickup kis din hai?';
  if(!d.time) return 'Kitne baje? Subah ya shaam bhi boliye.';
  return '';
}
export function displayDate(date) {
  return new Intl.DateTimeFormat('en-IN',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
}
export function due(orders,scope,day=today()) {
  return orders.filter(o=>scope==='All'||(o.date===day&&(scope!=='Evening'||o.time>='16:00')))
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
export function readback(o) {
  const date=o.date&&new Intl.DateTimeFormat('hi-IN',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(o.date+'T12:00:00Z'));
  return ['टोकन '+(o.token||'?'),o.colour,o.garment==='Jeans'?'जींस':o.garment?'पैंट':'',o.amount&&o.amount+' '+(o.unit==='in'?'इंच':'सेंटीमीटर'),o.action==='Shorten'?'छोटी':o.action==='Lengthen'?'लंबी':'',date,o.time].filter(Boolean).join(', ');
}
