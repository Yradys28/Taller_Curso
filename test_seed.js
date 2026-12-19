import('./server/db/seed.js').then(m => {
  'use strict';
  console.log('Module keys:', Object.keys(m));
  if (m.default && typeof m.default.seed === 'function') {
    return m.default.seed().then(() => console.log('seed OK')).catch(e => console.error('seed ERR:', e.message));
  }
  if (typeof m.seed === 'function') {
    return m.seed().then(() => console.log('seed OK')).catch(e => console.error('seed ERR:', e.message));
  }
  console.error('No encontrada la función seed');
}).catch(e => console.error('Import error:', e.message));
