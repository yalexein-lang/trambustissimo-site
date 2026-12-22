(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DuelloCollectionText = api;
})(globalThis, function () {
  'use strict';

  function cardId(value) {
    const id = String(value ?? '');
    return /^\d{1,12}$/.test(id) ? id.padStart(8, '0') : null;
  }

  function format({ ids = [], slots = [], prints = {}, lookup, language = 'cardmarket' }) {
    const counts = new Map(), used = new Map(), names = new Map(), missing = [];
    for (const raw of ids) {
      const id = cardId(raw);
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    const available = new Map(counts);
    if (Array.isArray(slots)) for (const [index, raw] of slots.entries()) {
      const id = cardId(raw), record = prints?.[index];
      if (!id || !available.has(id) || (used.get(id) || 0) >= available.get(id)) continue;
      used.set(id, (used.get(id) || 0) + 1);
      if (!record || cardId(record.id) !== id) continue;
      const quantity = Math.min(999, Math.max(1, Math.floor(Number(record.quantity) || 1)));
      counts.set(id, counts.get(id) + quantity - 1);
    }
    let total = 0;
    for (const [id, quantity] of counts) {
      total += quantity;
      const card = id && lookup?.(id);
      const name = String((language === 'italian' ? card?.name : card?.englishName) || '')
        .replace(/[\r\n]+/g, ' ').trim();
      if (!name) {
        missing.push({ id, quantity });
        continue;
      }
      names.set(name, (names.get(name) || 0) + quantity);
    }
    return {
      text: [...names].map(([name, quantity]) => quantity + 'x ' + name).join('\n'),
      total,
      distinct: names.size,
      missing
    };
  }

  return { format };
});
