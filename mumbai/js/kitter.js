// Works out what everybody can wear and how each body bends, beside the page: see build() in shape.js.
import { build } from './shape.js';
onmessage = ({ data: m }) => { try { const o = build(m.b, m.H, m.bind), T = []; for (const n in o) for (const e of o[n].l) T.push(e.P.buffer, e.N.buffer, e.V.buffer, e.B.buffer, e.W.buffer, e.G.buffer, e.I.buffer); postMessage({ o }, T); } catch (e) { postMessage({ err: String(e) }); } };
