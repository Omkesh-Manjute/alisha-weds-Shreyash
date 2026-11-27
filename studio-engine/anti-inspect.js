/**
 * Royal E-Invites — Browser Deterrent & Asset Protection Guard
 * Discourages casual view-source, right-click save, and shortcut DevTools inspection on protected previews/cards.
 * Note: Strong template & payment protection is enforced server-side via Cloud Functions (`functions/index.js`).
 */
(function () {
  'use strict';

  function isFormControl(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  document.addEventListener('contextmenu', function (e) {
    if (!isFormControl(e.target)) {
      e.preventDefault();
    }
  });

  document.addEventListener('dragstart', function (e) {
    if (!isFormControl(e.target)) {
      e.preventDefault();
    }
  });

  document.addEventListener('keydown', function (e) {
    const key = (e.key || '').toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (key === 'F12') {
      e.preventDefault();
      return false;
    }
    if (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) {
      e.preventDefault();
      return false;
    }
    if (ctrlOrMeta && (key === 'U' || key === 'S')) {
      e.preventDefault();
      return false;
    }
  });
})();
