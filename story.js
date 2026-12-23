// Story presentation layer for Clayburn County.
// Keeps cinematic dialogue cards distinct from free-play gameplay.
const waitForGame = () => new Promise(resolve => {
  const check = () => window.ready && window.dbg ? resolve() : setTimeout(check, 100);
  check();
});
await waitForGame();

const style = document.createElement('style');
style.textContent = `
#storyStart{padding:11px 22px;background:#c23a25;color:#fff;font-weight:800;font-size:22px;letter-spacing:.04em}
#storyStart:hover{background:#e04a30}
#storyFlag{position:fixed;z-index:8;top:18px;left:50%;transform:translateX(-50%);padding:7px 18px;background:#17110be8;border:1px solid #f2c14a;color:#f6ecd6;font-weight:800;letter-spacing:.16em;font-size:15px;display:none;box-shadow:0 3px 18px #0008;pointer-events:none}
#storyFlag.gameplay{border-color:#86b77b;color:#c7e5b8}
#storyPanel{position:fixed;z-index:10;inset:0;display:none;align-items:center;justify-content:center;padding:7vh 8vw;background:linear-gradient(180deg,#080604d9,#080604a8 28%,#080604a8 72%,#080604e8);color:#f6ecd6;text-align:center}
#storyPanel.show{display:flex}
#storyPanel:before,#storyPanel:after{content:"";position:absolute;left:0;right:0;height:7vh;background:#050403}
#storyPanel:before{top:0}#storyPanel:after{bottom:0}
#storyCard{max-width:850px;position:relative;z-index:1}
#storyEyebrow{font-size:14px;letter-spacing:.3em;color:#f2c14a;font-weight:800;margin-bottom:18px}
#storyCard h2{font:400 clamp(34px,6vw,76px)/1.05 Bevan,Georgia,serif;margin-bottom:20px}
#storyCard p{font-size:clamp(19px,2.2vw,28px);line-height:1.5;color:#eee0c4;white-space:pre-line}
#storyNext{margin-top:30px;padding:12px 28px;background:#f6ecd6;color:#1b120b;font-size:21px;font-weight:800;min-width:190px}
#storyNext:hover{background:#f2c14a}
#storyHint{margin-top:12px;font-size:14px;color:#c7b99e;letter-spacing:.08em}
#storyObjective{position:fixed;z-index:8;left:50%;bottom:25px;transform:translateX(-50%);max-width:min(700px,88vw);padding:10px 18px;background:#17110bd9;border-left:3px solid #f2c14a;text-align:center;font-size:19px;display:none;pointer-events:none}
`;
document.head.append(style);

const menu = document.getElementById('menu');
const row = menu?.querySelector('.row');
if (row) {
  const b = document.createElement('button');
  b.id = 'storyStart';
  b.textContent = 'PLAY STORY';
  b.title = 'Start Dell and Wade’s story campaign';
  row.insertBefore(b, row.firstChild);
  b.addEventListener('click', startStory);
}

const flag = document.createElement('div');
flag.id = 'storyFlag';
flag.textContent = 'CUTSCENE';
document.body.append(flag);
const panel = document.createElement('section');
panel.id = 'storyPanel';
panel.innerHTML = '<div id="storyCard"><div id="storyEyebrow">CLAYBURN COUNTY · 2002</div><h2></h2><p></p><button id="storyNext">CONTINUE</button><div id="storyHint">PRESS ENTER TO CONTINUE</div></div>';
document.body.append(panel);
const objective = document.createElement('div');
objective.id = 'storyObjective';
document.body.append(objective);

const scenes = [
  {k:'THE QUIET YEARS',t:'Dell & Wade',p:'Southeastern United States · 2002\n\nA little cabin, a couple of old vehicles, and a life built one day at a time. Before everything changes, there is still work to do, supper to make, and a home to come back to.'},
  {k:'ACT I · HOME',t:'A life together',p:'Wade and Dell share their days in the countryside. Take on ordinary jobs, visit the town, ride out across the county, and spend time together. Get to know their world before the trouble begins.'}
];
let sceneIndex = 0;
let storyActive = false;
function setFlag(mode) {
  flag.textContent = mode === 'cutscene' ? 'CUTSCENE' : 'GAMEPLAY';
  flag.className = mode;
  flag.style.display = 'block';
}
function showScene(i) {
  sceneIndex = i;
  const s = scenes[i];
  panel.querySelector('#storyEyebrow').textContent = s.k;
  panel.querySelector('h2').textContent = s.t;
  panel.querySelector('p').textContent = s.p;
  panel.querySelector('#storyNext').textContent = i === scenes.length - 1 ? 'BEGIN GAMEPLAY' : 'CONTINUE';
  panel.classList.add('show');
  setFlag('cutscene');
  window.G.busy = true;
  document.exitPointerLock?.();
}
function beginGameplay() {
  panel.classList.remove('show');
  window.G.busy = false;
  setFlag('gameplay');
  objective.textContent = 'ACT I — HOME  |  Spend the day with Dell. Explore the county and take on everyday tasks.';
  objective.style.display = 'block';
  window.G.toast('Story started', 'Live gameplay — explore the county with Dell and Wade', 'good');
}
function startStory() {
  storyActive = true;
  window.G.storyMode = true;
  window.G.storyChapter = 1;
  window.G.saved = false;
  window.dbg.start();
  setTimeout(() => showScene(0), 250);
}
panel.querySelector('#storyNext').addEventListener('click', () => {
  if (sceneIndex < scenes.length - 1) showScene(sceneIndex + 1);
  else beginGameplay();
});
addEventListener('keydown', e => {
  if (!storyActive || !panel.classList.contains('show')) return;
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    panel.querySelector('#storyNext').click();
  }
});
window.addEventListener('beforeunload', () => { if (window.G) window.G.storyMode = false; });
window.ClayburnStory = { start: startStory, showScene, beginGameplay, get active(){return storyActive;} };
