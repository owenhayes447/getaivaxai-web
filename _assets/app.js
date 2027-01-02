const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const menu = $('#menu'), toggle = $('#toggle');
function showMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute('aria-expanded', open);
}
document.addEventListener('click', e => showMenu(toggle.contains(e.target) && menu.hidden));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !menu.hidden) { showMenu(false); toggle.focus(); }
});
const names = ['Anonymous Q&A','Quick Poll','Friendship Quiz'];
const types = ['Q&A','Poll','Quiz'];
const images = ['ask','poll','quiz'].map(name => './_assets/'+name+'.svg');
const items = [
  [0,'What’s your favorite winter memory?'],
  [1,'Choose a winter escape','Ski cabin','Sunny beach'],
  [2,'My go-to winter drink?','Hot cocoa','Chai'],
  [0,'What should we try together this winter?'],
  [1,'Friday night plans?','Movie marathon','Karaoke'],
  [2,'What was my first pet?','Cat','Dog'],
  [0,'What was your first impression of me?'],
  [1,'Pick our next road trip','Mountains','Coast'],
  [2,'Which snack would I pack?','Popcorn','Pretzels'],
  [0,'What song reminds you of us?'],
  [1,'Where should we meet for lunch?','Taco truck','Pizza place'],
  [2,'What’s my dream concert seat?','Front row','Balcony']
];
function el(tag,text,parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
if ($('#library')) {
  const search = $('input[type=search]'), cards = $('.cards');
  search.value = params.get('topic') || '';
  let filter = 0;
  ['All',...types].forEach((label,i) => {
    el('button',label,$('.filters')).onclick = () => { filter = i; render(); };
  });
  function render() {
    all('.filters button').forEach((b,i) => b.setAttribute('aria-pressed',i===filter));
    cards.replaceChildren();
    items.forEach(([type,q,...choices],i) => {
      if ((filter && type!==filter-1) || ![names[type],q,...choices].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())) return;
      if ($('#creator') && cards.children.length>=8) return;
      const link = el('a','',cards);
      link.href = './?template='+i;
      const img = el('img','',link);
      img.alt = '';
      img.src = images[type];
      img.className = 'tool'+type;
      el('span',types[type],link);
      el('b',q,link);
    });
    if (!cards.children.length) el('p','No matches. Try another topic or select All.',cards);
  }
  search.oninput = render;
  render();
  const sliders = all('input[type=range]');
  sliders.forEach(s => s.oninput = () => {
    s.previousElementSibling.value = s.value;
    $('#planner strong').textContent = (2+sliders[0].value*sliders[1].value/2)+' minutes';
  });
}
if ($('#creator')) {
  $('aside button').onclick = () => $('aside').hidden = true;
  const tabs = all('.tabs button'), question = $('#prompt'), options = all('#options input');
  const template = items[Number(params.get('template') ?? -1)];
  let type;
  function choose(i,data) {
    type = i;
    tabs.forEach((b,j) => b.setAttribute('aria-pressed',i===j));
    $('h1').textContent = names[i];
    $('#art').src = images[i];
    $('#custom').hidden = !i && !data;
    $('#options').hidden = !i;
    $('select').hidden = i!==2;
    question.value = data?.[1] || (i ? '' : 'Ask me anything!');
    options.forEach((o,j) => {
      o.value = data?.[2+j] || '';
      o.required = !!i;
    });
    question.required = !$('#custom').hidden;
    $('select').selectedIndex = 0;
  }
  tabs.forEach((b,i) => b.onclick = () => choose(i));
  choose(template?.[0] ?? ([1,2].includes(+params.get('tool')) ? +params.get('tool') : 0),template);
  $('form').oninput = e => e.target.setCustomValidity('');
  $('form').onsubmit = e => {
    e.preventDefault();
    for (const field of all('form input:required')) {
      if (!field.value.trim()) {
        field.setCustomValidity('Please enter some text.');
        return field.reportValidity();
      }
    }
    const choices = options.map(o => o.value.trim());
    if (type && choices[0].toLowerCase()===choices[1].toLowerCase()) {
      options[1].setCustomValidity('Choose two different answers.');
      options[1].reportValidity();
      return;
    }
    const activity = [type,$('#nickname').value.trim(),question.value.trim(),choices,$('select').selectedIndex];
    const url = location.href.split(/[?#]/)[0]+'#play='+encodeURIComponent(JSON.stringify(activity));
    const box = panel('Your link is ready');
    el('h2',activity[2],box);
    const field = el('input','',box);
    field.readOnly = true;
    field.setAttribute('aria-label','Activity link');
    field.value = url;
    action('Copy link',b => copy(b,url,field),true);
    el('p','Pass one phone around for a shared round. Other devices keep separate answers. Anyone with this link can read its contents.',box);
    action('Open activity',() => { location.href = url; });
    action('Edit',() => { box.hidden = true; $('#creator').hidden = false; $('#nickname').focus(); });
  };
  function panel(label) {
    $('#creator').hidden = true;
    const box = $('#result');
    box.hidden = false;
    box.replaceChildren();
    el('small',label,box);
    box.tabIndex = -1;
    box.focus({preventScroll:true});
    $('h1').scrollIntoView({block:'center'});
    return box;
  }
  function action(label,fn,primary=false) {
    const b = el('button',label,$('#result'));
    if (primary) b.className = 'primary';
    b.onclick = () => fn(b);
  }
  async function copy(b,text,field) {
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied!'; }
    catch {
      const area = field || el('textarea','',$('#result'));
      area.value = text;
      area.select();
      b.textContent = 'Selected — copy manually';
    }
  }
  function play() {
    let payload;
    try { payload = JSON.parse(decodeURIComponent(location.hash.slice(6))); } catch { payload = null; }
    if (!Array.isArray(payload) || ![0,1,2].includes(payload[0]) ||
      !Array.isArray(payload[3]) || payload[3].length!==2 ||
      ![payload[1],payload[2],...payload[3]].every(s => typeof s==='string' && s.length<=160) ||
      ![0,1].includes(payload[4])) {
      el('p','This link is incomplete. Ask for a new copy.',panel('Invalid activity'));
      action('Start over',() => location.assign('./'));
      return;
    }
    const [mode,name,q,choices,key] = payload, answers = [];
    $('h1').textContent = names[mode];
    $('aside').hidden = true;
    function round() {
      const box = panel('From '+name);
      el('h2',q,box);
      if (!mode) {
        const area = el('textarea','',box);
        area.maxLength = 500;
        area.placeholder = 'Write an anonymous question…';
        area.setAttribute('aria-label','Your question');
        action('Save on this device',() => {
          if (area.value.trim()) save(area.value.trim());
          else area.focus();
        },true);
      } else choices.forEach((c,i) => action(c,() => save(i),true));
      el('p','Answers stay on this page until refresh. Anyone here can view them. To reply remotely, copy your response and send it yourself.',box);
      if (answers.length) action('View results ('+answers.length+')',results);
      action('Create your own',() => location.assign('./'));
    }
    function save(value) {
      answers.push(value);
      const box = panel('Saved on this device');
      const reply = mode ? choices[value] : value;
      el('h2',mode===2 ? (key===value?'Correct!':'The answer is '+choices[key]) : 'Thanks for joining!',box);
      action('Next person',round,true);
      action('View results',results);
      action('Copy my response',b => copy(b,reply));
      el('p','Sharing in a chat may reveal your identity.',box);
    }
    function results() {
      const box = panel('This round');
      el('h2',q,box);
      if (!mode) answers.forEach(a => el('p',a,box));
      else choices.forEach((c,i) => el('p',c+' — '+answers.filter(a => a===i).length+(mode===2 && key===i?' ✓':''),box));
      action('Keep playing',round,true);
      action('Clear round',() => {answers.length=0; round();});
    }
    round();
  }
  if (location.hash.startsWith('#play=')) play();
  window.addEventListener('hashchange',e => {
    if (location.hash.startsWith('#play=')) play();
    else if (e.oldURL.includes('#play=')) location.reload();
  });
}
