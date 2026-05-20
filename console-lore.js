// console-lore.js — Hidden messages in browser devtools for ARG players
(function() {
  const S = 'color:#cc0000;font-family:monospace;font-size:13px;';
  const D = 'color:#440000;font-family:monospace;font-size:11px;';
  const W = 'color:#ffffff;background:#cc0000;padding:2px 6px;font-family:monospace;font-weight:bold;';
  console.log('%c WNCORE NODE 09 — TERMINAL ACCESS DETECTED ', W);
  console.log('%cYou opened this. That means something.', S);
  console.log('%cMost people never look here.', D);
  console.log('%cIf you found 88.7 already, you know what to do next.', D);
  console.log('%c— signal_kage', S);
  console.log('%c[ENCRYPTED FRAGMENT]: 0x4B414745 0x2D 0x4E494E45', D);
  const vc = parseInt(localStorage.getItem('_w_vc') || '0');
  if (vc >= 5) {
    console.log('%c[CLASSIFIED] You have been here ' + vc + ' times. We counted.', S);
    console.log('%cThe blank zone is at coordinates you already passed.', D);
  }
  if (vc >= 3) {
    console.log('%c[DEAD SIGNAL] /dead-channel.html — do not share this.', 'color:#220000;font-family:monospace;font-size:10px;');
  }
  // Page-aware lore messages
  const _pageMessages = {
    'chapters.html':         '// you are reading the novel. She wrote it before.',
    'characters.html':       '// dossiers. Some of these people no longer exist.',
    'gallery.html':          '// the images are not all from cameras.',
    'newspaper.html':        '// the signal chronicle rewrites itself at 03:00.',
    'transmission-log.html': '// some of these transmissions predate the archive.',
    'classified.html':       '// how did you find this?',
    'stories.html':          '// Simulunas happened first. Another Sky was the answer.',
  };
  const _page = location.pathname.split('/').pop();
  if (_pageMessages[_page]) {
    console.log('%c' + _pageMessages[_page], 'color:#220000;font-family:monospace;font-size:10px;');
  }
})();
