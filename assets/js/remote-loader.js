(function (window) {
  'use strict';

  const DATA_URL = 'assets/data/data.json';

  // Fetch directly from the server/repository on every load.
  // No localStorage or browser history is used to store menu data.
  async function loadRemoteData() {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache'
      }
    });
    if (!res.ok) {
      throw new Error(`Failed to load ${DATA_URL} (HTTP ${res.status})`);
    }
    return await res.json();
  }

  window.MenuRemote = {
    DATA_URL,
    loadRemoteData
  };
})(window);
