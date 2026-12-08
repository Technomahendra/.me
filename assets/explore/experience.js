import { createCampus } from './plaza.js';
import { createFilm } from './film.js';

const stylesheet = new URL('experience.css', import.meta.url).href;
const icons = {
  close: '<path d="m5 5 10 10M15 5 5 15"/>',
  play: '<path d="m6 3 10 7-10 7z"/>',
  pause: '<path d="M7 4v12m6-12v12"/>',
  audio: '<path d="M2 8h4l4-4v12l-4-4H2zM13 7q4 3 0 6m2-9q7 6 0 12"/>'
};
function icon(name) { return '<svg viewBox="0 0 20 20" aria-hidden="true">'+icons[name]+'</svg>'; }
function button(label, attributes = '') {
  return '<button type="button" class="exp-control" '+attributes+'>'+label+'</button>';
}
let active;
function shell(type, title, markup) {
  if (active) active.close();
  if (!document.querySelector('link[data-experience-style]')) {
    const link = Object.assign(document.createElement('link'), {rel:'stylesheet',href:stylesheet});
    link.setAttribute('data-experience-style',''); document.head.append(link);
  }
  const prior = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'experience';dialog.dataset.experience=type;
  dialog.setAttribute('aria-labelledby','experience-title');
  dialog.innerHTML = '<canvas aria-hidden="true"></canvas><div class="exp-hud"><div class="exp-top"><div class="exp-context"><span class="exp-author">Mahendra Pal</span><h2 id="experience-title">'+title+'</h2></div>'+button(icon('close')+(type==='film'?'Skip film':'Exit explore'),'data-exit')+'</div>'+markup+'</div>';
  document.body.append(dialog);
  const controller = new AbortController();
  const surface = {dialog, signal:controller.signal, canvas:dialog.querySelector('canvas'), afterClose:null, cleanup:null};
  let closed = false;
  function dispose() {
    if (closed) return;
    closed = true;
    controller.abort();
    surface.cleanup?.();
    dialog.remove();
    if (active === surface) active = null;
    if (surface.afterClose) surface.afterClose();
    else if (prior?.isConnected) prior.focus({preventScroll:true});
  }
  surface.close = () => {if(dialog.open)dialog.close();dispose();};
  dialog.addEventListener('close',dispose,{once:true});
  dialog.addEventListener('cancel',event=>{event.preventDefault();surface.close();});
  dialog.querySelector('[data-exit]').addEventListener('click',surface.close);
  active = surface;
  dialog.showModal();
  dialog.querySelector('[data-exit]').focus({preventScroll:true});
  return surface;
}
export function openFilm(options = {}) {
  const surface = shell('film','Portfolio film',
    '<div class="exp-film-credit"><strong>Mahendra Pal.</strong><span>AI Trainer &amp; LLM Evaluator</span></div><div class="exp-bottom"><div class="exp-controlset">'+
    button(icon('pause')+'<span>Pause</span>','data-pause')+
    button(icon('audio')+'<span>Sound off</span>','data-sound aria-pressed="false"')+
    '</div></div><div class="exp-film-position" aria-hidden="true"><i></i></div>');
  surface.cleanup = createFilm(surface,options);
}
export function openExplore() {
  const surface = shell('explore','Explore the portfolio',
    '<div class="exp-bottom"><div><p class="exp-walktext exp-desk-copy">WASD or arrow keys to walk. Drag to look. Enter a doorway with E.</p><p class="exp-walktext exp-touch-copy">Use the pad to walk. Drag to look. Tap a doorway to enter.</p>'+
    button('Enter','data-enter hidden')+
    '</div><div class="exp-keys" aria-label="Walking controls">'+
    [['w','↑','Forward'],['a','←','Left'],['s','↓','Backward'],['d','→','Right']].map(([key,symbol,label])=>'<button type="button" aria-label="Walk '+label.toLowerCase()+'" data-step="'+key+'">'+symbol+'</button>').join('')+'</div></div>');
  surface.cleanup = createCampus(surface);
}
