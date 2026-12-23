// Every spoken line. The voice pack is generated from this file.
export const T = { // tag used when a voice service understands delivery cues
  fear: 'shouting', fight: 'angry', near: 'shouting', insult: 'angry', mad: 'angry', report: 'in a hurry tone', plead: 'painful', down: 'painful', cop: 'shouting', copfight: 'shouting', outlaw: 'angry', hflee: 'shouting', hhurt: 'painful', hfight: 'angry', hkill: '', helpme: 'shouting', ally: 'shouting' };
export const LINES = {
  greet: ["Mornin'.", "How do.", "Hey there, neighbor.", "Fine day, ain't it?", "Well, howdy.", "You keepin' out of trouble?", "Good to see you."],
  eve: ["Evenin'.", "Gettin' dark. Mind the deer.", "Quiet night."],
  known: ["Hey, {n}. Good to see you again.", "{n}! How's the truck runnin'?", "Back again, {n}?"],
  mad: ["You got some nerve, {n}.", "I remember what you did, {n}.", "Keep walkin'."],
  insult: ["Excuse me?", "Your mama raise you like that?", "Say that again.", "I ain't got time for this."],
  fear: ["Oh Lord, there's a gun!", "Run!", "Somebody call the sheriff!", "Don't shoot! Please!"],
  fight: ["Alright, that's it!", "You picked the wrong holler!", "Come on then!", "I'll knock your teeth out!"],
  near: ["Watch where you're drivin'!", "You tryin' to kill me?", "Slow down, fool!"],
  aim: ["Whoa now. Easy with that.", "Put that thing away.", "I don't want no trouble."],
  report: ["Sheriff? You better get out here.", "I seen the whole thing!"],
  hat: ["Nice day to be alive.", "Corn's comin' in good this year.", "Fish are bitin' off the dock.", "Rudd's boys been camped up on the ridge again.", "Somebody hit my mailbox. Third time.", "They say Otis is cookin' again up Still Hollow.", "River's low this fall.", "Church potluck Sunday.", "My cousin rolled his truck on Ridge Road."],
  chatA: ["Heard Rudd's bunch is back.", "You see the price of feed?", "Truck's leakin' again.", "Tobacco's about ready to cut."],
  chatB: ["Mm-hm. Bad news, that lot.", "Highway robbery.", "Told you to sell it.", "I'll bring the boys Saturday."],
  plead: ["Please. Please don't.", "I'm hit. Oh God, I'm hit.", "Somebody help me.", "It hurts. It hurts bad."],
  down: ["Alright! Alright, I'm done!", "Enough! You win!", "Stay back!"],
  ally: ["Leave 'em be!", "I got your back, {n}!"],
  cop: ["Hands where I can see 'em!", "Clayburn County Sheriff! Don't move!", "You're done runnin'. Hold still."],
  copfight: ["Shots fired!", "Drop the weapon!", "Officer needs help!"],
  outlaw: ["He's over there!", "Get around him!", "I'm gonna gut you!", "Cover me!"],
};
export const HERO = { // spoken by both Wade and Dell
  hello: ["Howdy.", "Mornin'.", "How's it goin'?", "Good to see you.", "Take care now."],
  taunt: ["What are you lookin' at?", "Move it, hayseed.", "You smell like the back end of a mule.", "Your truck's as ugly as you are."],
  hhurt: ["I'm hit!", "That's gonna leave a mark.", "Gotta find cover.", "I'm bleedin' bad."],
  hfight: ["Come here!", "That all you got?", "Stay down!", "You had enough?"],
  hkill: ["Shouldn't have come to this.", "One less.", "Lord forgive me."],
  come: ["Right behind you.", "Lead on.", "Let's go."], wait: ["I'll hang back.", "Holler if you need me."], ride: ["Shotgun.", "Try not to wreck it."],
  cofight: ["I got this one!", "On your left!", "Watch out!", "Keep hittin' him!"], hold: ["I got him! Hit him!", "Hold still, you!", "He's all yours!"], check: ["You alright?", "Still breathin'?", "That was too close."], reload: ["Reloadin'!"],
  misc: ["Where to?", "I'll bring her home.", "Alive?", "Easy, girl. Easy. Let's get you home."] };
export const STORY = [ // voice, line
  ['m2', "Keep your voice down. Got eight cases ready to go."], ['m2', "Boat landing, other end of the county. Break my jars and it comes out of your cut."], ['m2', "Somebody tipped off the law! Shake 'em before the landing!"],
  ['f0', "My mare Duchess jumped the fence last night. Storm spooked her."], ['f0', "She runs the river bottom west of the bridge. Walk up slow or she'll bolt."], ['f0', "There she is! I could kiss you. Tell you what, borrow a saddle horse any time."],
  ['m0', "Saturday boys run the Ridge loop. Two hundred to the winner."], ['m0', "No rules except don't cry about it. Line up at the general store."],
  ['m1', "Cole Rudd and his bunch are camped on the east ridge."], ['m1', "They robbed the feed store and shot a man in Harlan. County pays three hundred."], ['m1', "If he lets you."], ['m1', "All five. I'll be damned. County owes you a drink."], ['m2', "Law dog! Light him up, boys!"]];
export const SPK = { 'Otis Rayburn': 'm2', 'June Maddox': 'f0', 'Rusty Pike': 'm0', 'Sheriff Amos Creed': 'm1', 'Cole Rudd': 'm2', 'Wade Harlow': 'wade', 'Dell Harlow': 'dell', 'Harlan Pruitt': 'm2', 'Pastor Bell': 'm1', 'Dot Whitley': 'f1' };
export const EFF = { hurt: 4, pain: 3, scream: 2, effort: 3, death: 2 };
export const VOICES = ['wade', 'dell', 'm0', 'm1', 'm2', 'f0', 'f1'];
export function all() { const o = []; for (const v of VOICES) { if (v === 'wade' || v === 'dell') { for (const k in HERO) for (const l of HERO[k]) o.push([v, l, T[k] || '']); } else for (const k in LINES) { if ((k === 'cop' || k === 'copfight') && v !== 'm1' && v !== 'm0') continue; if (k === 'outlaw' && v[0] !== 'm') continue; for (const l of LINES[k]) for (const n of l.includes('{n}') ? ['Wade', 'Dell'] : ['']) o.push([v, l.replace('{n}', n), T[k] || '']); } } for (const [v, l] of STORY) o.push([v, l, '']); return o; }
