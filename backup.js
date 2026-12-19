/* MoveBeat - copia di sicurezza completa in un solo file (.movebeat):
   coreografia + video/canzone + pose + sagoma del ballerino. Si copia con una chiavetta su un altro computer. */
(function (global) {
  'use strict';
  const MAGIC = 'MBK1', enc = new TextEncoder(), dec = new TextDecoder();

  async function pack(id) {
    const choreo = await MoveStore.get(id); if (!choreo) throw new Error('Coreografia non trovata.');
    const media = await MoveStore.getAudio(id), poses = await MoveStore.getPose(id), mask = await MoveStore.getMask(id);
    const parts = [], meta = { choreo, parts: [] };
    const add = (name, blob, extra) => { meta.parts.push(Object.assign({ name, size: blob.size, type: blob.type || '' }, extra || {})); parts.push(blob); };
    if (media) add('media', media);
    if (poses) add('poses', new Blob([enc.encode(JSON.stringify(poses))], { type: 'application/json' }));
    const bg = await MoveStore.getBg(id); if (bg) add('bg', bg);
    const icons = await MoveStore.getIcons(id); if (icons && Object.keys(icons).length) add('icons', new Blob([enc.encode(JSON.stringify(icons))], { type: 'application/json' }));
    if (mask && mask.data) add('mask', new Blob([mask.data]), { w: mask.w, h: mask.h, step: mask.step });
    const head = enc.encode(JSON.stringify(meta)), len = new Uint8Array(4); new DataView(len.buffer).setUint32(0, head.length);
    return new Blob([enc.encode(MAGIC), len, head].concat(parts), { type: 'application/octet-stream' });
  }

  async function unpack(file) {
    const first = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (dec.decode(first.slice(0, 4)) !== MAGIC) throw new Error('Questo non è un file di backup di MoveBeat.');
    const hl = new DataView(first.buffer).getUint32(4);
    const meta = JSON.parse(dec.decode(new Uint8Array(await file.slice(8, 8 + hl).arrayBuffer())));
    const c = meta.choreo; if (!c || !Array.isArray(c.moves)) throw new Error('File di backup rovinato.');
    let off = 8 + hl; const get = {};
    for (const p of meta.parts) { get[p.name] = { blob: file.slice(off, off + p.size, p.type || undefined), p }; off += p.size; }
    c.id = MoveStore.newId(); c.createdAt = Date.now(); c.hasAudio = !!get.media;
    await MoveStore.save(c);
    if (get.media) await MoveStore.saveAudio(c.id, get.media.blob);
    if (get.bg) await MoveStore.saveBg(c.id, get.bg.blob);
    if (get.icons) await MoveStore.saveIcons(c.id, JSON.parse(await get.icons.blob.text()));
    if (get.poses) await MoveStore.savePose(c.id, JSON.parse(await get.poses.blob.text()));
    if (get.mask) { const p = get.mask.p; await MoveStore.saveMask(c.id, { w: p.w, h: p.h, step: p.step, data: new Uint8Array(await get.mask.blob.arrayBuffer()) }); }
    return c;
  }
  global.MoveBackup = { pack, unpack };
})(window);
