import {setupButterflies} from './butterflies.js';
setupButterflies();
const themeButton=document.querySelector('[data-theme-toggle]');
function reflectTheme(){
  const light=document.documentElement.dataset.theme==='light';
  themeButton.setAttribute('aria-pressed',String(light));
  themeButton.setAttribute('aria-label',light?'Switch to dark aurora theme':'Switch to light theme');
  themeButton.title=themeButton.getAttribute('aria-label');
  themeButton.querySelector('[data-sun]').hidden=light;themeButton.querySelector('[data-moon]').hidden=!light;
  document.querySelector('meta[name=theme-color]').content=light?'#f1f4fb':'#080c1b';
}
themeButton.addEventListener('click',()=>{const value=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=value;try{localStorage.setItem('mp-theme',value)}catch{}reflectTheme()});
reflectTheme();

const form=document.getElementById('contact-form'),toast=form.querySelector('.form-toast');
const fields=['name','email','message'];
function errorFor(field){
  const value=field.value.trim();
  if(!value)return {name:'Enter your name.',email:'Enter a reply email.',message:'Write your message.'}[field.name];
  if(field.name==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))return 'Enter a valid email address.';
  return '';
}
function validate(field){
  const message=errorFor(field);document.getElementById('error-'+field.name).textContent=message;field.setAttribute('aria-invalid',String(Boolean(message)));return !message;
}
let sending=false,key='',snapshot='';
for(const name of fields){
  const f=form.elements.namedItem(name);
  f.addEventListener('blur',()=>validate(f));
  f.addEventListener('input',()=>{if(f.hasAttribute('aria-invalid')||f.name==='email')validate(f);toast.textContent=''});
}
form.addEventListener('submit',async event=>{
  event.preventDefault();if(sending)return;
  const invalid=fields.map(n=>form.elements.namedItem(n)).filter(f=>!validate(f));if(invalid.length){invalid[0].focus();return}
  const data=Object.fromEntries(new FormData(form)),current=JSON.stringify(data);
  if(snapshot!==current){key=crypto.randomUUID();snapshot=current}
  sending=true;const btn=form.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Sending…';toast.textContent='';toast.classList.remove('success');
  try{
    const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:key})});
    if(!res.ok){if(res.status===429)throw Error('Please wait a little before sending another message.');throw Error('Your message could not be sent. Try again or use the email link.')}
    const result=await res.json();if(result.received!==true)throw Error('Delivery could not be confirmed. Please try again.');
    form.reset();key='';snapshot='';toast.classList.add('success');toast.textContent='Message received in Mahendra’s portfolio inbox.';
    for(const n of fields)form.elements.namedItem(n).removeAttribute('aria-invalid');
  }catch(error){toast.textContent=error instanceof TypeError?'Could not connect. Your message is still here. Please try again.':error.message}
  finally{sending=false;btn.disabled=false;btn.textContent='Send message'}
});
