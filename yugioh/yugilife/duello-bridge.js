/* Connect the pinned Yugilife SVG renderer to the Duello Teca print queue. */
(() => {
  if (window.parent === window) return;

  let exporter = null;
  let requestId = null;
  let lastReady;
  const post = data => window.parent.postMessage(data, location.origin);

  function reportReady() {
    const ready = Boolean(exporter);
    if (ready === lastReady) return;
    lastReady = ready;
    post({type: 'duello-yugilife-ready', ready});
  }

  function reply(result) {
    if (requestId === null) return;
    post({type: 'duello-yugilife-print-result', requestId, ...result});
    requestId = null;
  }

  window.DuelloYugilife = {
    connect(render) {
      exporter = render;
      reportReady();
      return () => {
        exporter = null;
        queueMicrotask(reportReady);
      };
    },
    sendCard(blob, name, dimensions) {
      reply({blob, name, dimensions});
    },
    sendError(error) {
      reply({error});
    }
  };

  window.addEventListener('message', async event => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    const message = event.data;
    if (message?.type !== 'duello-yugilife-print' || typeof message.requestId !== 'string' || requestId !== null) return;

    requestId = message.requestId;
    const render = exporter;
    if (!render) {
      reply({error: 'Apri una carta nell’editor e attendi che l’anteprima sia pronta.'});
      return;
    }
    try {
      await render();
    } finally {
      reply({error: 'L’editor non ha restituito un’immagine da stampare.'});
    }
  });
})();
