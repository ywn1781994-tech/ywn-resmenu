(function (window) {
  'use strict';

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function commitFile(cfg, path, base64Content, message) {
    const { owner, repo, branch = 'main', token } = cfg;
    if (!owner || !repo || !token) throw new Error('Missing GitHub owner, repo, or token');

    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${path}`;
    const headers = {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    };

    let sha = '';
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}&t=${Date.now()}`, {
      headers,
      cache: 'no-store'
    });
    if (getRes.ok) {
      const getJson = await getRes.json();
      sha = getJson.sha || '';
    }

    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: Object.assign({}, headers, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        message,
        content: base64Content,
        branch,
        sha: sha || undefined
      })
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`GitHub PUT failed (${putRes.status}): ${errText}`);
    }
    return await putRes.json();
  }

  async function commitDataJson(cfg, dataObj, adminPin) {
    const updatedAt = new Date().toISOString();
    const payloadObj = Object.assign({}, dataObj, {
      updatedAt,
      adminPin: adminPin || dataObj.adminPin || '1234'
    });
    const content = utf8ToBase64(JSON.stringify(payloadObj, null, 2));
    const result = await commitFile(
      cfg,
      cfg.path || 'assets/data/data.json',
      content,
      `chore(menu): update data.json (${updatedAt})`
    );
    return {
      updatedAt,
      sha: result.content && result.content.sha ? result.content.sha : '',
      data: payloadObj
    };
  }

  // Upload a base64 image directly to assets/images/<filename> in GitHub repo
  async function uploadImageToRepo(cfg, filename, dataUrl) {
    const base64Only = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    const path = `assets/images/${filename}`;
    await commitFile(cfg, path, base64Only, `chore(menu): upload image ${filename}`);
    return path;
  }

  window.addEventListener('admin:unlocked', () => {
    const panel = document.getElementById('ghSyncPanel');
    if (panel) panel.style.display = 'block';
  });

  window.GitHubMenuSync = {
    commitDataJson,
    uploadImageToRepo
  };
})(window);
