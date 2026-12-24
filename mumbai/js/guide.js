// What's on in Mumbai: the pop-up that opens before the first walk. Every card is a picture from the game itself and a button that takes you there.
import * as W from './world.js';
import * as Aq from './aqua.js';
import * as Cf from './cafe.js';
import * as Net from './net.js';
import { spots } from './landmarks.js';
import { fresh } from './purse.js';
const $ = i => document.getElementById(i), KEY = 'mumbai-guide', V = '4'; let X, F, open = false, then = null;
const at = (x, z, yaw, y) => X.api.put(x, y ?? W.height(x, z, 2), z, yaw), go = id => () => X.api.go(id), play = k => () => { X.api.go(k === 'derby' || k === 'baraat' ? 'azadm' : k === 'hang' ? 'dadar' : 'oval'); setTimeout(() => Net.open(k), 900); };
const fest = i => () => { const q = F.Fest.go(i); at(q[0], q[1], q[2]); }, tip = (s, f) => () => { f(); setTimeout(() => X.toast(s, 7000), 1400); };
const door = id => () => { const d = F.Places.door(id); d ? at(d.x + Math.sin(d.r) * 2.1, d.z + Math.cos(d.r) * 2.1, d.r + Math.PI) : F.Places.shots.find(s => s.id === id)?.go(); };
const small = k => () => { const q = F.Do.spot(k); if (q) at(q[0], q[1], q[2]); };
const stand = k => () => { const q = F.Jobs.debug().at[k]; if (q) at(q[0] + Math.sin(q[2]) * 1.6, q[1] + Math.cos(q[2]) * 1.6, q[2] + Math.PI); }, told = id => () => F.Tales.start(id), tale = () => { const s = F.Story.state(); s.on && !s.end ? X.toast('Kahani is on. The next step is in the top line and on your map.', 6000) : F.Story.start(); };
// id (also the picture), title, one line, what the button does
const LIST = [
  ['Eat and drink', 'Walk in, pick from the menu, and it arrives.',
    ['vada', 'Vada pav stall', 'Teekha, medium or meetha. Stalls are on most corners.', () => { const s = W.stalls.filter(s => s.k === 0).sort((a, b) => Math.hypot(a.x - 52, a.z - 350) - Math.hypot(b.x - 52, b.z - 350))[0]; at(s.x + Math.sin(s.yaw) * 2, s.z + Math.cos(s.yaw) * 2, s.yaw + Math.PI); }],
    ['cafe', 'Café Kohinoor', 'An Irani café in Colaba. Sit down, call the waiter, order bun maska.', () => { const s = Cf.spotAt(); at(s.x + Math.sin(s.r) * 2.2, s.z + Math.cos(s.r) * 2.2, s.r + Math.PI); }],
    ['udupi', 'Tiffin Taranga', 'Dosa off the tawa and filter coffee poured from a height.', door('udupi')],
    ['permit', 'Hotel Madhumati', 'A Fort permit room: dim lights, a fish tank and regulars with stories.', door('permit')],
    ['malvani', 'Sindhu Kinara', 'Seafood thali, sol kadhi, and cricket on the TV.', door('malvani')],
    ['roast', 'Aangan Coffee Roastery', 'A Bandra bungalow, a ₹420 pour-over, and one free plug point.', door('roast')],
    ['deli', 'Makkhan Deli Counter', 'Build your own sandwich in Kala Ghoda. The queue is part of it.', door('deli')],
    ['roof', 'Khula Aasmaan', 'A rooftop lounge by Marine Drive, with a DJ and the whole city below.', door('roof')],
    ['karaoke', 'Gaana Gully Karaoke', 'Antakshari: five right answers in a row and they pay you.', door('karaoke')],
    ['bouncers', 'Dhinchak', 'A nightclub. First get past the two men at the door.', door('club')],
    ['cafes', 'Bandra café lane', 'Old bungalows, string lights, a queue for brunch. Take any free chair and order.', go('cafes')],
    ['juhu', 'Juhu Chowpatty', 'Bhel, pav bhaji, and a kala khatta gola that stains your hand.', go('juhu')]],
  ['Get around', 'Press E next to almost anything that moves.',
    ['local', 'The Dadar local', 'Run in with the crowd, or hang from the door if you’re late.', tip('Walk through the station to platform 1. The next train is a minute away.', go('dadar'))],
    ['metro', 'Aqua Line', 'Take the escalator down and ride under the city.', () => { const d = Aq.doors[0]; at(d.x + Math.sin(d.r) * 5, d.z + Math.cos(d.r) * 5, d.r + Math.PI); }],
    ['bus', 'Red bus', 'Wait at a stop, buy a ticket from the conductor, ring the bell to get off.', tip('Press E at the stop to wait for the bus.', () => { const s = W.busStops.slice().sort((a, b) => Math.hypot(a[0] + 98, a[1] - 357) - Math.hypot(b[0] + 98, b[1] - 357))[0]; at(s[0], s[1], s[2]); })],
    ['taxi', 'Kaali-peeli', 'Hail one, name a place, and listen to the driver.', tip('Stand by the road and press E when a taxi comes past.', go('eros'))],
    ['airport', 'The international airport', 'Last stop on the Aqua Line. Weigh a bag, spot planes, pay ₹180 for chai.', tip('Go down and take the Aqua Line towards Airport T2, the last stop.', () => { const d = Aq.doors[0]; at(d.x + Math.sin(d.r) * 5, d.z + Math.cos(d.r) * 5, d.r + Math.PI); })],
    ['ferry', 'Harbour ferry', 'Upper deck, sea breeze, the Gateway from the water.', tip('The ticket booth is to the right of the Gateway, by the sea wall.', go('gateway'))],
    ['buggy', 'Horse buggy', 'Along the tide line at Juhu.', tip('The buggy goes up and down the wet sand. Press E when it is close.', go('juhu'))],
    ['sealink', 'Bandra-Worli Sea Link', 'Pay the toll and drive over the sea. Best at sunset.', tip('Take any car up the ramp. The toll booth is at the start.', go('sealink'))],
    ['drive', 'Drive anything', 'Autos, taxis, buses, bikes. E to get in, H to honk, V for the driver’s seat, and a radio.', go('flora')]],
  ['Kahani', 'Four stories. Walk away from any of them and pick it up later on your phone.',
    ['story', 'Naya in Mumbai', 'Arrive at CSMT with ₹500. Find a room, a job and some friends.', tale],
    ['tiffin', 'Aakhri Local', 'The last train from Dadar, a stranger’s tiffin, and a note inside. Before six in the morning.', told('tiffin')],
    ['seven', 'Building No. 7', 'A smooth builder, a stubborn aunty, and a vote that depends on what you find out.', told('seven')],
    ['take', 'Do Take', 'Body double for a fading star. Take his fall, stop his jeep, keep his secret. Or do not.', told('take')]],
  ['Play', 'Alone or with friends.',
    ['race', 'Race the rich kid', 'Marine Drive to Bandra over the Sea Link, at night. Beat him and drive his father’s car.', () => F.Race.meet()],
    ['tail', 'Follow that taxi', 'Somebody’s phone is in it. Not too close, not too far.', () => { const s = spots.churchgate; X.api.go('churchgate'); setTimeout(() => { F.Race.debug.stand(X.pl); const f = F.Race.debug.fare; if (f?.vis) at(f.x + Math.sin(f.yaw) * 1.9, f.z + Math.cos(f.yaw) * 1.9, f.yaw + Math.PI); }, 700); }],
    ['cricket', 'Gully cricket', 'Six balls. Break a window and see who shouts.', play('cricket')],
    ['kites', 'Kite fights', 'From a terrace. Cut the other kite before it cuts yours.', () => { const s = F.Kite.spot(); at(s[0], s[1], s[2]); }],
    ['derby', 'Pothole derby', 'The maidan opens up. Last scooter upright wins.', play('derby')],
    ['hang', 'Footboard challenge', 'Keep your balance at the door of a moving train.', play('hang')],
    ['auto', 'Auto-wala for a day', 'Pick up fares and earn stars. Smooth driving pays.', tip('Get into any auto and look for people waving.', go('station'))],
    ['dabba', 'Dabbawala for a morning', 'Read the colour codes, take the cycle, be in Fort before 1 pm.', stand('dabba')],
    ['abhi', 'Abhi Ke Abhi', 'Three rush orders on a scooter, in the rain. Keep the soup in the bowl.', stand('abhi')],
    ['portrait', 'Photographer at the Gateway', 'Get the whole family in, and the Gateway straight.', stand('photo')],
    ['match', 'Match at Wankhede', 'Take a seat in a full stadium.', go('wankhede')],
    ['haggle', 'Haggle in Colaba', 'The first price is never the price.', () => { const s = F.Hag.spot(); at(s[0], s[1], s[2]); }]],
  ['Festivals', 'Start one from here, or from Things to do.',
    ['ganpati', 'Ganpati visarjan', 'The procession reaches the sea at Juhu.', fest(1)], ['holi', 'Holi', 'Colour on the Oval Maidan. Wear something old.', fest(2)], ['diwali', 'Diwali night', 'Crackers and rockets on Marine Drive.', fest(3)], ['handi', 'Dahi handi', 'Climb the pyramid at Azad Maidan.', fest(4)], ['baraat', 'Baraat', 'Dance in front of somebody else’s wedding.', play('baraat')]],
  ['City life', 'Things that just happen while you walk.',
    ['phone', 'Your phone', 'Press O. Messages from Maa, city gossip, a camera that stops time, and map pins.', () => F.Phone.show(true)],
    ['hill', 'Gilbert Hill', 'A rock older than the city, up a lane in Andheri. Climb to the garden on top.', go('hill')],
    ['talk', 'Talk to anyone', 'Walk up and press E. Some people will remember you next time.', () => { const L = F.Folk.debug().regs, q = L.filter(q => !q.reg.shut?.includes(X.api.time())).sort((a, b) => Math.hypot(a.x - X.pl.x, a.z - X.pl.z) - Math.hypot(b.x - X.pl.x, b.z - X.pl.z))[0] || L[0]; at(q.x + Math.sin(q.y0) * 2.2, q.z + Math.cos(q.y0) * 2.2, q.y0 + Math.PI); }],
    ['pani', 'Pani puri, against an uncle', 'Twenty-five seconds. He has been doing this since 1987.', small('pani')],
    ['dunk', 'Cutting chai, one biscuit', 'Dunk it. Pull it out in time. That is all there is to it.', small('chai')],
    ['ganna', 'Sugarcane juice', 'Turn the wheel yourself. Not too fast.', small('ganna')],
    ['shoe', 'Shoe-shine', 'Two knocks on the box mean: other foot.', small('shine')],
    ['weigh', 'Weight and fortune', 'The old machine at the station prints both on one ticket.', small('weigh')],
    ['wave', 'Selfie with a wave', 'Marine Drive, your back to the sea. Listen, then click.', small('wave')],
    ['chawl', 'Shanti Niwas chawl', 'Go in, climb the stairs, take chai from aunty, play carrom.', () => { const q = [19, 176]; at(q[0], q[1] + 1.9, Math.PI); }],
    ['kala', 'Kala Ghoda', 'The black horse, the art gallery, second-hand books to bargain for, and your portrait sketched.', go('kala')],
    ['star', 'Spot a star', 'A golden glow, bodyguards, and everyone filming. Ask for a selfie.', tip('Stars turn up every few minutes. Look for the glow and the crowd.', go('regal'))],
    ['film', 'Film shoot', 'Be an extra in a song. They pay in chai money.', () => { const s = F.Shoot.spot(); at(s[0], s[1], s[2]); }],
    ['baarish', 'Baarish', 'A whole monsoon afternoon: floods, a dead taxi, chai from strangers, a paper boat, pakoras.', () => { X.api.go('flora'); setTimeout(() => F.Rain.start(), 900); }],
    ['map', 'The city map', 'Press M. Pinch or scroll, tap a place, go there or pin it.', () => setTimeout(() => X.map?.(), 60)],
    ['rain', 'Monsoon', 'Press X. Streets flood, umbrellas open, potholes hide.', tip('Press X for rain and U for your umbrella.', go('marine'))],
    ['cops', 'The police', 'Ask the way, argue a fine, or get stopped for an offence nobody has heard of.', tip('Walk up to any policeman and press E.', go('churchgate'))],
    ['chase', 'Police chase', 'Drive badly and the caps light up: a constable, a Bullet, a jeep, a nakabandi. Lose them, or have chai at the chowki.', tip('Bump, borrow, use the footpath. Change car or shirt to vanish. More has a switch to turn chases off.', go('eros'))],
    ['izzat', 'Izzat, area by area', 'Help people and pay up, and each area greets you, charges you less and speaks up for you.', () => F.Phone.show(true, 'purse')],
    ['rage', 'Road rage', 'Hit someone’s car and they get out, and get you out too.', tip('You know what to do. Say sorry quickly.', go('flora'))],
    ['secret', 'Thirty secrets', 'Small Mumbai things, hidden all over. The map has hints.', go('csmt')],
    ['pass', 'Mumbai passport', 'Forty stamps to collect. Press J to open it.', () => F.Pass.show(true)],
    ['friends', 'Play together', 'Press P. No account needed, just a strange name.', () => Net.panel()]]];
export const cards = LIST.flatMap(g => g.slice(2));
export function init(x, mods) { X = x; F = mods; $('g-x').onclick = () => show(false); $('g-open').onclick = () => show(true, $('start').hidden ? null : () => $('play').click()); const h = $('g-hud'); if (h) h.onclick = () => show(true); addEventListener('keydown', e => { if (e.code === 'Escape' && open) { show(false); e.stopPropagation(); } }); }
export const seen = () => { /* the first walk begins in the street, not in a catalogue */ if (fresh) return true; try { return localStorage.getItem(KEY) === V; } catch { return false; } };
/** Opens the guide; f runs when it closes. */
export function show(v, f) {
  open = v; const el = $('guide'); if (f) then = f; if (v && !$('g-list').childElementCount) draw(); el.hidden = !v; if (v) { document.exitPointerLock?.(); el.scrollTop = 0; $('g-x').textContent = then ? 'Start walking' : 'Back to the street'; $('g-x').focus({ preventScroll: true }); return; }
  try { localStorage.setItem(KEY, V); } catch { } const t = then; then = null; t?.(); $('view').focus?.();
}
export const isOpen = () => open;
function draw() {
  const L = $('g-list'), T = $('g-tabs'), mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
  LIST.forEach((g, i) => { const s = mk('section'), h = mk('h3', '', g[0]), b = mk('button', '', g[0]); s.id = 'g-' + i; b.onclick = () => s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); T.append(b); const r = mk('div', 'g-row'); s.append(h, mk('p', '', g[1]), r); L.append(s);
    for (const c of g.slice(2)) { const a = mk('button', 'g-card'), im = mk('img'); im.src = window.__u?.(`tex/guide/${c[0]}.webp`) ?? `tex/guide/${c[0]}.webp`; im.alt = ''; im.loading = 'lazy'; im.width = 480; im.height = 300; im.onerror = () => { im.style.display = 'none'; }; const t = mk('span', 'g-t'); t.append(mk('b', '', c[1]), mk('span', '', c[2])); a.append(im, t); a.onclick = () => { const f = c[3], w = then; then = null; show(false); w?.(); X.api.dip(() => { try { if (!['pass', 'friends', 'map', 'tiffin', 'seven', 'take'].includes(c[0])) X.api.out(); f(); } catch (e) { console.warn('guide', c[0], e.message); } }); }; r.append(a); } });
}
export const debug = LIST;
