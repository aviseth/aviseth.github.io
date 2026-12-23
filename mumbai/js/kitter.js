// Beside the page: opens the people and motion files and works out what everybody can wear and how each body bends (see build() in shape.js). The page sends the files' bytes and the addresses of the code.
let un; onmessage = async ({ data: m }) => { try { un ||= import(m.unpack); const U = await un;
  if (m.clips) { const o = U.unclip(...U.open(m.clips)); postMessage({ clips: o }, [o.QF.buffer, o.PF.buffer]); }
  if (m.bodies) { const [H, b] = U.open(m.bodies), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); postMessage({ H, b: ab }); const { build } = await import(m.shape), o = build(ab, H, U.binds(H)), T = []; for (const n in o) for (const e of o[n].l) for (const k in e) if (ArrayBuffer.isView(e[k])) T.push(e[k].buffer); postMessage({ o }, [...new Set(T)]); }
} catch (e) { postMessage({ err: String(e) }); } };
