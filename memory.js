// Answers are drawn exclusively from the content of this portfolio. Questions stay in the browser.
const entries = [
  ['airlock', ['airlock','blast radius','hold before send','pre dispatch','agent shield','strict smart','yolo','payment gate','guardrail project'],
    'Airlock checks an AI agent’s action before it sends. STRICT, SMART, FAST, and YOLO modes gate payments over $50, public posts, and permanent deletions. Its checks take 0.4 ms, with a 30-second hold to review or undo the action.',
    'Open the Airlock case','#case-airlock',
    ['It gives a product team a review window before an irreversible action.', 'It is a live example of my work on agent safety.', 'The dispatch check is deterministic and runs without a login.']],
  ['jobs', ['verified ai roles','job board','job aggregator','supabase','verified roles','hiring platforms','job directory'],
    'I built Verified AI Roles with Figma Sites and Supabase. It indexes remote AI training and evaluation roles across Mercor, Turing, micro1, Outlier AI, and Mployee.',
    'Explore Verified AI Roles','#case-verified-ai-roles',
    ['Candidates can check eligibility and reach the official application from one place.', 'The board gives candidates direct links to the hiring platforms.', 'The interface supports role, domain, platform, and eligibility filters.']],
  ['focus', ['focusflow','focus flow','focus timer','task planner','idempotent','recovery snapshot','persistent timer'],
    'FocusFlow is a task planner with a persistent focus timer. Recovery snapshots restore uncommitted tasks and active timers after a reload, and replaying a snapshot never creates duplicate tasks.',
    'Explore FocusFlow','#case-focusflow',
    ['People can resume a session after refreshing the page.', 'The prototype demonstrates how I handle recovery and reliability.', 'The timer saves an end time so elapsed time stays accurate across reloads.']],
  ['journal', ['gemini','reflection','journal','socratic','deep reflection'],
    'Gemini AI Journal & Reflections is a Google AI Studio app with five specialized reflection modes. Deep Reflection and Socratic Inquiry are two of those modes.',
    'Open the journal case','#case-gemini-journal',
    ['The welcome screen offers a demo session for trying it out.', 'This is one of my interactive AI web prototypes.', 'The project uses Gemini Flash and Cloud Firestore for private journal entries.']],
  ['research', ['adoption','anthropic','openai','enterprise buyers','50 26','year over year','yoy','ramp','providers'],
    'My analysis examined the share of monthly enterprise AI buyers paying both OpenAI and Anthropic. In October 2026 the lower bound was 50.26%, up 48 percentage points since January 2023, across 34 year-over-year comparisons.',
    'View the research chart','#case-adoption-analysis',
    ['The study measures overlap in actual buyer payments.', 'The project is a sample of my empirical analysis work.', 'The October chart shows a possible range from 50.26% to 71.42%.']],
  ['availability', ['remote','availability','available','hire','hiring','contact','email','reach','location','based','time zone','timezone','work from','pilibhit'],
    'I’m based in Pilibhit, Uttar Pradesh, India (IST), and open to remote AI training, LLM evaluation, and product work. You can reach me at mahendrapal1621@gmail.com.',
    'Contact Mahendra','#contact',
    ['Send me the product problem you want to work on.', 'Send the role and its requirements by email or LinkedIn.', 'Share the model, evaluation scope, and quality goals you have in mind.']],
  ['platforms', ['platforms','companies','worked with','work experience','experience','employers','career','organizations','clients'],
    'My evaluation work spans Deccan AI Experts, Meridial Marketplace, Handshake AI, Outlier AI, Uber AI Solutions, CrowdGen (Appen), iMerit Scholars, and TELUS Digital.',
    'See roles and dates','#career',
    ['I have evaluated multi-turn workflows, reasoning, multimodal output, and search quality.', 'The timeline lists each engagement with its dates, role, and contributions.', 'The work ranges from rubric calibration and long-horizon journeys to multimodal QA.']],
  ['deccan', ['deccan','project gab','playground calibration'],
    'Since November 2026, I have been an AI Evaluation Contributor on Project GAB with Deccan AI Experts. After playground calibration, I qualified for production and evaluated multi-turn workflows against structured quality rubrics.','See career timeline','#career'],
  ['meridial', ['meridial','gab evals','long horizon'],
    'Since October 2026, I have evaluated GAB Evals on Meridial Marketplace. I benchmark long-horizon user journeys across production and competitor models for accuracy, safety, and intent satisfaction.','See career timeline','#career'],
  ['handshake', ['handshake','8 dimension','eight dimension'],
    'At Handshake AI (July–October 2026), I evaluated AI agents and red-teamed multilingual reasoning with an eight-dimension rubric. I wrote rationales, built visual and contextual reasoning benchmarks, and reported failure patterns.','See career timeline','#career'],
  ['imerit', ['imerit','imerit scholars','preference data annotations'], 'From March to May 2026, I annotated preference data and ranked model responses as a Generative AI Evaluation Specialist with iMerit Scholars.','See career timeline','#career'],
  ['outlier', ['outlier','uber'],
    'From January through October 2026, I evaluated text, audio, and multimodal outputs for Outlier AI and Uber AI Solutions. I assessed instruction-following, factual accuracy, and visual quality across RLHF and audio evaluation pipelines.','See career timeline','#career'],
  ['appen', ['crowdgen','appen','moderation','frame level','redaction','ocr','phi','pii'],
    'My CrowdGen (Appen) work covers frame-level MOS video ratings on a 1–5 scale, image-caption audits with OCR and PII/PHI redaction checks, misinformation moderation, and Hindi speech transcription. I started in December 2025.','See career timeline','#career'],
  ['telus', ['telus','search relevance','weekly quality','search quality'],
    'At TELUS Digital, I worked as an AI Data Annotator & Search Quality Rater from September 2025 to February 2026. I maintained weekly quality scores above 95% across text, images, search relevance, and content labeling.','See career timeline','#career'],
  ['education', ['education','studied','degree','college','diploma','ignou','nielit','bca','university','qualifications'],
    'I completed the NIELIT Noida O Level Diploma in Information Technology (August 2025–June 2026), covering Python and web technologies. My IGNOU Bachelor of Computer Applications is in progress (July 2026–August 2029).','See education','#education'],
  ['credentials', ['credential','credentials','certificate','certifications','coursera','google prompting','hack2skill','oneforma','model mechanics','introduction to agents','mercor learning'],
    'The gallery links to eight issuer verification pages, including Mercor’s Mastering Model Mechanics and Introduction to Agents, Google prompting courses, Gen AI Academy, OneForma AI Expert Foundations, and EF SET C1 English.','Verify credentials','#credentials'],
  ['languages', ['language skills','languages','bilingual','hindi','native','english','c1','ef set','fluency'],
    'Hindi is my native language. My EF SET English result is 66/100 (C1 Advanced). My evaluation work includes bilingual Hindi/English transcription and multilingual reasoning comparisons.','See the language credential','#credentials'],
  ['multimodal', ['multimodal','video','audio','image quality','transcription','mos','caption'],
    'My multimodal work covers text, image, video, and audio. I have rated video frames on a 1–5 MOS scale, audited captions and OCR, checked PII/PHI redaction, and transcribed Hindi speech.','Explore my capabilities','#capabilities'],
  ['safety', ['red teaming','red team','redteaming','adversarial','safety','guardrails','failure mode','edge cases'],
    'I test multilingual and adversarial edge cases, score outputs against structured rubrics, and document model failures. My Airlock prototype adds a deterministic pre-dispatch safety check for agent actions.','View safety work','#capabilities'],
  ['evaluation', ['rlhf','preference ranking','rubric','rubrics','evaluate models','evaluate llms','llm evaluation','reasoning','evaluate model','quality','evaluation approach'],
    'I compare responses against explicit rubrics for instruction-following, accuracy, safety, and intent satisfaction. My work includes RLHF preference ranking, multi-hop reasoning, detailed rationales, and failure-pattern reports.',
    'Explore evaluation capabilities','#capabilities',
    ['The result gives a product team concrete failure cases to review.', 'I used an eight-dimension rubric for multilingual reasoning comparisons at Handshake AI.', 'I connect rubric scores to observable evidence in the model’s output.']],
  ['tools', ['toolkit','tools','skills','stack','python','sql','mcp','github','bigquery','technical','capabilities'],
    'My toolkit includes Python, SQL, GitHub, and MCP. I use Figma Sites, Supabase, and Google AI Studio for prototypes, alongside rubric design, preference ranking, and multimodal QA for evaluation.','See my toolkit','#toolkit'],
  ['resume', ['resume','cv','résumé'],
    'My résumé is available as a PDF directly from this portfolio. You can download it from the About, hero, or Contact section.','Download résumé PDF','./assets/Mahendra-Pal-Resume.pdf'],
  ['projects', ['projects','portfolio','prototypes','built','build','products','product builder'],
    'My five featured projects are Airlock, Verified AI Roles, FocusFlow, Gemini AI Journal & Reflections, and Multi-Provider AI Adoption Analysis. I also link my analyst portfolio and Teaching Deck Assistant.','Explore selected work','#work',
    ['Airlock and Verified AI Roles are good places to see how I turn a problem into a working product.', 'Each featured project includes a case view and the supplied prototype or research chart.', 'Airlock and FocusFlow show how I approach pre-dispatch safety and recovery behavior.']],
  ['bio', ['about yourself','who are you','your background','tell me about yourself','introduce yourself','your name','who is mahendra','what do you do','who built'],
    'I’m Mahendra Pal, an AI Trainer, LLM Evaluator, and Product Builder. I turn raw data and edge cases into reliable intelligence for Large Language Models through RLHF, red-teaming, multimodal quality work, and interactive prototypes.','Read my bio','#about']
];
export const portfolioTopics = entries.map(([id, aliases, text, label, href, notes = []]) => ({id, aliases, text, label, href, notes}));

const quick = {
  Founder:['What is Airlock?','What products have you built?','Are you available for remote roles?'],
  Recruiter:['Which AI platforms have you worked with?','What are your credentials?','Are you available for remote roles?'],
  'AI Lead':['What is Airlock?','How do you evaluate models?','What multimodal work have you done?']
};
const perspectives=Object.keys(quick);
function normalize(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
export function answerQuestion(question, role='Recruiter') {
  const q=' '+normalize(question)+' ';
  let best=null,score=0;
  for(const row of entries){
    let weight=0;
    for(const term of row[1]){
      const word=normalize(term);
      if(q.includes(' '+word+' ')) weight+=word.split(' ').length**1.5+word.length*.13;
    }
    if(weight>score){score=weight;best=row}
  }
  if(!best)return {text:'My portfolio covers my projects, evaluation work, skills, credentials, and remote availability. For that particular question, you can reach me directly.',label:'Contact Mahendra',href:'#contact'};
  const detail=best[5]?.[Math.max(0,perspectives.indexOf(role))];
  return {text:best[2]+(detail?' '+detail:''),label:best[3],href:best[4]};
}
export function setupMemory() {
  const form=document.querySelector('#memory-form');
  const field=form.elements.question;
  const answer=document.querySelector('#memory-answer');
  const options=document.querySelector('#quick-questions');
  const pills=[...document.querySelectorAll('[data-role]')];
  let role='Recruiter',last='';
  function show(value){
    if(!value.trim())return;
    last=value.trim();field.value=last;
    const result=answerQuestion(last,role);
    const context=document.createElement('small'),paragraph=document.createElement('p'),source=document.createElement('a');
    context.textContent=role+' perspective';paragraph.textContent=result.text;source.textContent=result.label+' →';
    source.href=result.href;source.className='small-action';
    if(result.href==='./assets/Mahendra-Pal-Resume.pdf'){source.download='Mahendra-Pal-Resume.pdf';source.target='_blank';source.rel='noopener'}
    if(result.href.startsWith('https:')){source.target='_blank';source.rel='noopener noreferrer'}
    answer.replaceChildren(context,paragraph,source);answer.hidden=false;
  }
  function select(next){
    role=next;
    for(const p of pills)p.setAttribute('aria-pressed',String(p.dataset.role===role));
    const questions=[...new Set([...quick[role],'What is Airlock?'])];
    options.replaceChildren(...questions.map(q=>{
      const button=document.createElement('button');button.type='button';button.textContent=q;
      button.addEventListener('click',()=>show(q));return button;
    }));
    if(last)show(last);
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(field.value.trim())show(field.value);else field.focus()});
  for(const p of pills)p.addEventListener('click',()=>select(p.dataset.role));
  select(role);
}

