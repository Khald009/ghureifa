window.Icons = (function(){
  const s = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    home: s('<path d="M4 10.6 12 4l8 6.6V19a1 1 0 0 1-1 1h-4.6v-5.2H9.6V20H5a1 1 0 0 1-1-1z"/>'),
    rooms: s('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
    settings: s('<path d="M4.5 8.2h9M17.4 8.2h2.1M4.5 15.8h2.1M10.4 15.8h9.1"/><circle cx="15.4" cy="8.2" r="2.3"/><circle cx="8.4" cy="15.8" r="2.3"/>'),
    search: s('<circle cx="11" cy="11" r="6.2"/><path d="m16 16 3.4 3.4"/>'),
    back: s('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
    chev: s('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
    external: s('<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M18 14.5v4a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V7.5A1.5 1.5 0 0 1 5.5 6h4"/>'),
    youtube: s('<rect x="2.8" y="5.4" width="18.4" height="13.2" rx="4"/><path d="M10.4 9.4v5.2l4.4-2.6z" fill="currentColor" stroke="none"/>'),
    users: s('<circle cx="9.2" cy="8.6" r="3.1"/><path d="M3.8 19.2c.5-3 2.7-4.7 5.4-4.7s4.9 1.7 5.4 4.7"/><path d="M16 6.2a2.7 2.7 0 0 1 0 5.2M17.6 14.9c1.6.6 2.6 2 2.9 4.3"/>'),
    layers: s('<path d="m12 3.8 8 4.3-8 4.3-8-4.3z"/><path d="m4 12.6 8 4.3 8-4.3"/><path d="m4 16.9 8 4.3 8-4.3"/>'),
    palette: s('<path d="M12 20.4a8.4 8.4 0 1 1 8.4-8.4c0 2.2-1.9 3-3.4 3h-1.3a1.9 1.9 0 0 0-1.3 3.3c.6.7.2 2.1-2.4 2.1Z"/><circle cx="8.2" cy="10.4" r="1"/><circle cx="12" cy="7.6" r="1"/><circle cx="15.8" cy="10.4" r="1"/>'),
    info: s('<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2M12 8.1h.01"/>'),
    moon: s('<path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6Z"/>'),
    sun: s('<circle cx="12" cy="12" r="4"/><path d="M12 3v1.8M12 19.2V21M4.4 4.4l1.3 1.3M18.3 18.3l1.3 1.3M3 12h1.8M19.2 12H21M4.4 19.6l1.3-1.3M18.3 5.7l1.3-1.3"/>'),
    coins: s('<ellipse cx="12" cy="7.2" rx="6.4" ry="2.9"/><path d="M5.6 7.2v4.4c0 1.6 2.9 2.9 6.4 2.9s6.4-1.3 6.4-2.9V7.2"/><path d="M5.6 11.6V16c0 1.6 2.9 2.9 6.4 2.9s6.4-1.3 6.4-2.9v-4.4"/>'),
    ytLogo: '<svg viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5.6" fill="#FF0000"/><path d="M11.3 5.9v8.2l7.1-4.1z" fill="#fff"/></svg>',
    play: s('<circle cx="12" cy="12" r="8.6"/><path d="M10.3 8.7v6.6l5.2-3.3z" fill="currentColor" stroke="none"/>'),
    heart: s('<path d="M12 19.6s-6.9-4.1-6.9-8.7A3.9 3.9 0 0 1 12 8.2a3.9 3.9 0 0 1 6.9 2.7c0 4.6-6.9 8.7-6.9 8.7Z"/>'),
    globe: s('<circle cx="12" cy="12" r="8.4"/><path d="M3.6 12h16.8M12 3.6c2.2 2.4 3.3 5.2 3.3 8.4S14.2 18 12 20.4C9.8 18 8.7 15.2 8.7 12S9.8 6 12 3.6Z"/>'),
    leaf: s('<path d="M19.4 4.6c0 7.6-4.4 12.1-10 12.1a4.6 4.6 0 0 1-4.6-4.6c0-5.6 6.9-7.5 14.6-7.5Z"/><path d="M4.6 19.4c1.7-4.4 4.6-7.6 9.2-10"/>'),
    gamepad: s('<path d="M8.2 7.6h7.6a5 5 0 0 1 4.9 4.1l.5 2.6a2.6 2.6 0 0 1-4.6 2.1l-1.4-1.6H8.8l-1.4 1.6a2.6 2.6 0 0 1-4.6-2.1l.5-2.6a5 5 0 0 1 4.9-4.1Z"/><path d="M7.4 11.2v2.4M6.2 12.4h2.4"/><circle cx="16" cy="12.4" r=".9" fill="currentColor" stroke="none"/>'),
    book: s('<path d="M4.5 5.2A1.7 1.7 0 0 1 6.2 3.5H19v15.4H6.2a1.7 1.7 0 0 0-1.7 1.7z"/><path d="M4.5 20.6V5.2"/>'),
    sparkle: s('<path d="M12 4.2l1.7 4.6 4.6 1.7-4.6 1.7L12 16.8l-1.7-4.6L5.7 10.5l4.6-1.7z"/><path d="M18.4 16.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'),
    empty: s('<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M3.5 10.5h17"/><path d="M8 14.5h3"/>'),
    tag: s('<path d="M11.3 3.9H5.4A1.5 1.5 0 0 0 3.9 5.4v5.9c0 .4.2.8.5 1.1l7.6 7.6a1.5 1.5 0 0 0 2.1 0l5.9-5.9a1.5 1.5 0 0 0 0-2.1l-7.6-7.6a1.5 1.5 0 0 0-1.1-.5Z"/><circle cx="8.1" cy="8.1" r="1.2"/>')
  };
})();
