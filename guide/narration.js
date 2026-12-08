// Prefer expressive voices offered by the device or browser. Some voice lists
// arrive after the first user gesture, so selection is repeated for each reply.
const basicVoice=/\bespeak\b|\bnovelty\b|\bwhisper\b|\bcompact\b|\bfred\b|\btrinoids\b|\bzarvox\b/i;
const expressiveVoice=/natural|neural|premium|enhanced|wavenet|online.*natural/i;
function rating(voice,language){
  const locale=voice.lang.replace(/_/g,'-').toLowerCase();
  if(locale.split('-')[0]!==language||basicVoice.test(voice.name))return -1;
  let score=1;
  if(expressiveVoice.test(voice.name))score+=100;
  if(/google|siri/i.test(voice.name))score+=24;
  if(locale===language+'-in')score+=15;
  if(/\b(rishi|ravi|prabhat|madhur)\b/i.test(voice.name))score+=5;
  if(voice.default)score+=3;
  if(voice.localService)score+=1;
  return score;
}
export function preferredVoice(voices,language){
  let best=null,highest=-1;
  for(const voice of voices){
    const weight=rating(voice,language);
    if(weight>highest){highest=weight;best=voice}
  }
  return best;
}

const acronyms={
  RLHF:['R L H F','आर एल एच एफ'],LLM:['L L M','एल एल एम'],LLMs:['L L Ms','एल एल एम'],
  QA:['Q A','क्यू ए'],MCP:['M C P','एम सी पी'],BCA:['B C A','बी सी ए'],
  OCR:['O C R','ओ सी आर'],PII:['P I I','पी आई आई'],PHI:['P H I','पी एच आई'],
  MOS:['M O S','एम ओ एस'],IST:['I S T','आई एस टी'],AI:['A I','ए आई'],
  SQL:['S Q L','एस क्यू एल'],C1:['C one','सी वन'],YOLO:['Yolo','योलो']
};
export function spokenText(text,language){
  const hindi=language==='hi';
  return text.replace(/mahendrapal1621@gmail\.com/gi,hindi?'महेंद्र पाल एक छह दो एक, ऐट जीमेल डॉट कॉम':'Mahendra Pal one six two one, at Gmail dot com')
    .replace(/(\d(?:[\d.]*)?)%\+/g,hindi?'$1 प्रतिशत या अधिक':'$1 percent or more')
    .replace(/(\d(?:[\d.]*)?)\s*ms\b/gi,hindi?'$1 मिलीसेकंड':'$1 milliseconds')
    .replace(/\b(?:RLHF|LLMs?|QA|MCP|BCA|OCR|PII|PHI|MOS|IST|AI|SQL|C1|YOLO)\b/g,key=>acronyms[key][hindi?1:0])
    .replace(/\s*\/\s*/g,hindi?' और ':' and ').replace(/\s*&\s*/g,hindi?' और ':' and ');
}

// Short replies keep their full prosody. Very long utterances are unreliable
// on some engines; keep sentence boundaries or a natural clause when splitting.
export function speechChunks(text){
  const chunks=[];
  let rest=text.trim().replace(/\s+/gu,' ');
  while(rest.length>220){
    const window=rest.slice(0,211);
    const breakAt=pattern=>[...window.matchAll(pattern)].at(-1)?.index;
    const phrase=breakAt(/(?<=[.!?।])\s/gu)??breakAt(/(?<=[,;:—])\s/gu);
    const cut=phrase??window.lastIndexOf(' ');
    const end=cut>0?cut:210;
    chunks.push(rest.slice(0,end));rest=rest.slice(end).trimStart();
  }
  if(rest)chunks.push(rest);
  return chunks;
}
