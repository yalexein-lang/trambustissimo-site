const CardWorkspace = (() => {
  const cardsPerPage = 9;
  const files = [];
  let mounted = false;
  let loading = false;
  let editorReady = false;
  let printRequest;
  const find = id => document.getElementById(id);

  function show(mode) {
    for (const button of find('studio').querySelectorAll('[data-studio-mode]')) {
      const active = button.dataset.studioMode === mode;
      button.setAttribute('aria-pressed', String(active));
      find(button.getAttribute('aria-controls')).hidden = !active;
    }

    if (mode === 'yugilife') {
      const editor = find('studio-editor');
      if (!editor.hasAttribute('src')) editor.src = editor.dataset.src;
    }
    if (mode === 'original') CardStudio.open();
  }

  function editorStatus(message = '') {
    find('studio-print-current').disabled = !editorReady || Boolean(printRequest);
    find('studio-editor-status').textContent = message;
  }

  function requestEditorCard() {
    if (!editorReady || printRequest) return;
    const requestId = crypto.randomUUID();
    const timeout = setTimeout(() => {
      printRequest = undefined;
      editorStatus('L’editor non ha ancora terminato l’esportazione. Riprova.');
    }, 60_000);
    printRequest = {requestId, timeout};
    editorStatus('Preparazione della carta per la stampa…');
    find('studio-editor').contentWindow.postMessage({type: 'duello-yugilife-print', requestId}, location.origin);
  }

  async function receiveEditorMessage(event) {
    if (event.origin !== location.origin || event.source !== find('studio-editor').contentWindow) return;
    const message = event.data;
    if (message?.type === 'duello-yugilife-ready') {
      editorReady = message.ready === true;
      if (!printRequest) editorStatus(editorReady ? '' : 'Apri una carta per aggiungerla al foglio.');
      return;
    }
    if (message?.type !== 'duello-yugilife-print-result' || !printRequest ||
        message.requestId !== printRequest.requestId) return;

    clearTimeout(printRequest.timeout);
    try {
      if (message.error || !(message.blob instanceof Blob) || message.blob.type !== 'image/svg+xml') {
        throw new Error(typeof message.error === 'string' ? message.error : 'L’immagine non è disponibile.');
      }
      await queueImage(message.blob, typeof message.name === 'string' ? message.name : 'Carta.svg');
      renderFiles();
      if (!find('studio').hidden && !find('studio-yugilife').hidden) show('print');
      editorStatus();
    } catch (error) {
      editorStatus(`Impossibile aggiungere la carta: ${error.message}`);
    } finally {
      printRequest = undefined;
      find('studio-print-current').disabled = !editorReady;
    }
  }

  function renderSheets() {
    const print = find('studio-print-action');
    const clear = find('studio-print-clear');
    const preview = find('studio-print-preview');
    const sheets = document.createDocumentFragment();
    let page;
    let total = 0;
    for (const file of files) {
      for (let copy = 0; copy < file.quantity; copy++) {
        if (total % cardsPerPage === 0) {
          page = document.createElement('div');
          page.className = 'studio-print-page';
          sheets.append(page);
        }
        const card = new Image();
        card.src = file.url;
        card.alt = file.name;
        page.append(card);
        total++;
      }
    }
    preview.replaceChildren(sheets);
    print.disabled = !total || loading;
    clear.disabled = !total || loading;
    find('studio-print-status').textContent = total
      ? `${total} ${total === 1 ? 'carta' : 'carte'} · ${Math.ceil(total / cardsPerPage)} A4`
      : 'Aggiungi un’immagine per preparare il primo foglio.';
  }

  function renderFiles() {
    const list = find('studio-print-files-list');
    list.replaceChildren();
    for (const file of files) {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = file.name;
      const label = document.createElement('label');
      label.textContent = 'Copie';
      const quantity = document.createElement('input');
      quantity.type = 'number';
      quantity.min = '1';
      quantity.max = '99';
      quantity.value = file.quantity;
      quantity.setAttribute('aria-label', `Copie di ${file.name}`);
      quantity.addEventListener('change', () => {
        file.quantity = Math.max(1, Math.min(99, Math.trunc(quantity.valueAsNumber) || 1));
        quantity.value = file.quantity;
        renderSheets();
      });
      label.append(quantity);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary';
      remove.textContent = 'Rimuovi';
      remove.setAttribute('aria-label', `Rimuovi ${file.name}`);
      remove.addEventListener('click', () => {
        files.splice(files.indexOf(file), 1);
        renderFiles();
        URL.revokeObjectURL(file.url);
      });
      row.append(name, label, remove);
      list.append(row);
    }
    renderSheets();
  }

  async function queueImage(blob, name) {
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      files.push({name, url, quantity: 1});
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }

  async function addFiles(input) {
    const selection = Array.from(input.files);
    if (!selection.length) return;
    input.disabled = loading = true;
    find('studio-print-action').disabled = true;
    find('studio-print-clear').disabled = true;
    find('studio-print-status').textContent = 'Caricamento delle immagini…';
    const failed = [];
    for (const file of selection) {
      try {
        await queueImage(file, file.name);
      } catch {
        failed.push(file.name);
      }
    }
    input.value = '';
    input.disabled = loading = false;
    renderFiles();
    if (failed.length) find('studio-print-status').textContent +=
      ` Immagini non leggibili: ${failed.join(', ')}.`;
  }

  async function printSheets() {
    const output = find('studio-print-output');
    const print = find('studio-print-action');
    print.disabled = true;
    output.replaceChildren(...Array.from(find('studio-print-preview').children, page => page.cloneNode(true)));
    try {
      await Promise.all(Array.from(output.querySelectorAll('img'), image => image.decode()));
      document.body.classList.add('studio-printing');
      window.print();
    } catch {
      finishPrinting();
      find('studio-print-status').textContent = 'Impossibile preparare la stampa. Riprova con le immagini originali.';
    }
  }

  function finishPrinting() {
    document.body.classList.remove('studio-printing');
    find('studio-print-output').replaceChildren();
    find('studio-print-action').disabled = !files.length || loading;
  }

  function open() {
    if (mounted) return;
    mounted = true;
    for (const button of find('studio').querySelectorAll('[data-studio-mode]')) {
      button.addEventListener('click', () => show(button.dataset.studioMode));
    }
    const output = document.createElement('div');
    output.id = 'studio-print-output';
    document.body.append(output);
    window.addEventListener('message', receiveEditorMessage);
    window.addEventListener('afterprint', finishPrinting);
    find('studio-print-current').addEventListener('click', requestEditorCard);
    find('studio-print-files').addEventListener('change', event => addFiles(event.currentTarget));
    find('studio-print-clear').addEventListener('click', () => {
      const removed = files.splice(0);
      renderFiles();
      for (const file of removed) URL.revokeObjectURL(file.url);
    });
    find('studio-print-action').addEventListener('click', printSheets);
    show('yugilife');
  }

  return {open};
})();
