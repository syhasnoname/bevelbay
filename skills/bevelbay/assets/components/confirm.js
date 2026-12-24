(() => {
  'use strict';
  const ui = window.BevelBay ||= window.RetroUI || {};
  window.RetroUI ||= ui;
  const pending = new WeakMap();

  // The caller owns the text, target record and actual operation.
  ui.confirmAction = async function confirmAction(dialog, {trigger, fallback} = {}) {
    if (dialog.open) throw new Error('Confirmation already open');
    // A native dialog becomes hidden before its queued close event fires.
    // Finish the previous cancellation before reopening. Don't replay an accepted action.
    const closing = pending.get(dialog);
    if (closing && (await closing || dialog.open)) return false;
    const doc = dialog.ownerDocument;
    const beforeOpen = doc.activeElement;
    const opener = trigger || beforeOpen;
    const cancel = dialog.querySelector('button[value="cancel"]:enabled');
    if (!cancel) throw new Error('A confirmation needs a cancel button');

    // Esc may leave a previous submission's returnValue in a reused dialog.
    dialog.returnValue = '';
    const decision = new Promise((resolve, reject) => {
      function closed() {
        resolve(dialog.returnValue === 'confirm');
      }
      dialog.addEventListener('close', closed, {once:true});
      try {
        dialog.showModal();
        cancel.focus();
      } catch (error) {
        dialog.removeEventListener('close', closed);
        reject(error);
      }
    });
    pending.set(dialog, decision);
    try {
      const confirmed = await decision;
      // Native close can restore beforeOpen before this event. Respect a later Tab or click.
      const active = doc.activeElement;
      if (!active || active === doc.body || active === beforeOpen || dialog.contains(active)) {
        if (opener?.isConnected) opener.focus();
        if (doc.activeElement !== opener && fallback?.isConnected) fallback.focus();
      }
      return confirmed;
    } finally {
      pending.delete(dialog);
    }
  };
})();
