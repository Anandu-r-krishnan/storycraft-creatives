/* StoryCraft Creatives — Mac app platform layer.
   Gives the page the same claude.use('desktop') calls it had inside Claude,
   answered by the native Mac shell (mac/main.swift). */
(() => {
  const call = (op, ...a) => window.webkit.messageHandlers.desk.postMessage({ op, a });
  const fs = {
    exists: p => call('exists', p),
    readdir: p => call('readdir', p),
    readFile: (p, enc) => call('readFile', p, enc || 'utf8'),
    writeFile: (p, data, enc) => call('writeFile', p, String(data), enc || 'utf8'),
    mkdir: p => call('mkdir', p),
    stat: p => call('stat', p),
    rename: (a, b) => call('rename', a, b),
    copyFile: (a, b) => call('copyFile', a, b),
    // moves the file to the Bin; needs the Mac app from version 1.0.2 (shell 2)
    rm: async p => {
      try { return await call('remove', p); }
      catch (e) { if (/Unknown call/.test(String(e && e.message || e))) throw new Error('Deleting files needs the newer Mac app. Download the StoryCraft Creatives DMG from the GitHub Releases page and install it once.'); throw e; }
    }
  };
  const desk = {
    platform: 'mac',
    fs,
    shell: { openPath: p => call('openPath', p), showItemInFolder: p => call('showItemInFolder', p) },
    os: { username: () => call('username') },
    permissions: { state: async () => 'granted', request: async () => 'granted' },
    app: { dock: { setIcon: u => call('setIcon', u) }, version: () => call('version'), checkUpdates: () => call('checkUpdates'), rollBack: () => call('rollBack') }
  };
  window.claude = Object.assign(window.claude || {}, {
    use: async name => { if (name === 'desktop') return desk; throw new Error('Not available in the Mac app: ' + name); }
  });
})();
