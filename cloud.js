// =========================================================
// SALARY SAFETY TOWN — SUPABASE CLOUD SYNC & AUTH MODULE
// =========================================================

(function () {
  const CFG_STORAGE_KEY = 'salary_safety_town_supabase_cfg_v1';
  const TABLE_NAME = 'salary_town_data';

  let client = null;
  let currentUser = null;
  let pushTimer = null;
  let isSyncing = false;

  // Callbacks registered by app.js
  let getLocalStore = () => ({ months: {} });
  let applyCloudStore = () => {};

  function getSavedConfig() {
    const fileCfg = window.SUPABASE_CONFIG || {};
    if (fileCfg.url && fileCfg.anonKey) {
      return { url: fileCfg.url.trim(), anonKey: fileCfg.anonKey.trim(), fromFile: true };
    }
    try {
      const raw = localStorage.getItem(CFG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.url && parsed.anonKey) {
          return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim(), fromFile: false };
        }
      }
    } catch (_) {}
    return { url: '', anonKey: '', fromFile: false };
  }

  function saveConfig(url, anonKey) {
    try {
      localStorage.setItem(CFG_STORAGE_KEY, JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() }));
    } catch (_) {}
  }

  function setCloudButtonState(status, text) {
    const btn = document.getElementById('btn-cloud-sync');
    if (!btn) return;
    btn.classList.remove('cloud-online', 'cloud-syncing', 'cloud-error');
    if (status === 'online') btn.classList.add('cloud-online');
    if (status === 'syncing') btn.classList.add('cloud-syncing');
    if (status === 'error') btn.classList.add('cloud-error');
    btn.textContent = text;
  }

  function setModalMessage(msg, type = 'info') {
    const box = document.getElementById('cloud-msg-box');
    if (!box) return;
    if (!msg) {
      box.className = 'cloud-msg hidden';
      box.textContent = '';
      return;
    }
    box.className = `cloud-msg cloud-msg-${type}`;
    box.textContent = msg;
  }

  function updateModalUI() {
    const cfg = getSavedConfig();
    const urlInput = document.getElementById('sb-url');
    const keyInput = document.getElementById('sb-key');
    const cfgFields = document.getElementById('cloud-config-fields');
    const setupGuide = document.getElementById('cloud-setup-guide');

    if (urlInput && !urlInput.value && cfg.url) urlInput.value = cfg.url;
    if (keyInput && !keyInput.value && cfg.anonKey) keyInput.value = cfg.anonKey;

    // Nếu đã cấu hình sẵn cả url & anonKey trong supabase-config.js,
    // ẩn hoàn toàn ô nhập URL/Key và hướng dẫn tạo project để người dùng chỉ cần đăng nhập!
    if (cfg.fromFile) {
      if (cfgFields) cfgFields.style.display = 'none';
      if (setupGuide) setupGuide.style.display = 'none';
    } else {
      if (cfgFields) cfgFields.style.display = '';
      if (setupGuide) setupGuide.style.display = '';
    }

    const authSection = document.getElementById('cloud-auth-section');
    const loggedInSection = document.getElementById('cloud-loggedin-section');
    const emailLabel = document.getElementById('cloud-user-email');
    const lastSyncLabel = document.getElementById('cloud-last-sync');

    if (currentUser) {
      authSection.classList.add('hidden');
      loggedInSection.classList.remove('hidden');
      emailLabel.textContent = currentUser.email || currentUser.id;
      if (!lastSyncLabel.textContent) lastSyncLabel.textContent = 'Sẵn sàng đồng bộ tự động';
    } else {
      authSection.classList.remove('hidden');
      loggedInSection.classList.add('hidden');
    }
  }

  function initClient(url, anonKey) {
    if (typeof window.supabase === 'undefined' || !window.supabase.createClient) {
      setModalMessage('Không tải được thư viện Supabase (kiểm tra kết nối mạng).', 'error');
      setCloudButtonState('error', '☁ Offline');
      return null;
    }
    if (!url || !anonKey) return null;
    try {
      client = window.supabase.createClient(url, anonKey);
      return client;
    } catch (err) {
      setModalMessage('Project URL hoặc Anon Key không hợp lệ: ' + err.message, 'error');
      return null;
    }
  }

  async function pullFromCloud(pushIfEmpty = true) {
    if (!client || !currentUser) return;
    isSyncing = true;
    setCloudButtonState('syncing', '☁ Đang tải...');
    try {
      const { data, error } = await client
        .from(TABLE_NAME)
        .select('data, updated_at')
        .eq('user_id', currentUser.id)
        .maybeSingle();

      if (error) throw error;

      if (data && data.data && data.data.months && Object.keys(data.data.months).length > 0) {
        applyCloudStore(data.data);
        const ts = data.updated_at ? new Date(data.updated_at).toLocaleTimeString('vi-VN') : '';
        const lbl = document.getElementById('cloud-last-sync');
        if (lbl) lbl.textContent = `Đã tải từ Cloud lúc ${ts}`;
        setCloudButtonState('online', '☁ Đã đồng bộ');
        setModalMessage('✅ Đã tải dữ liệu mới nhất từ Supabase Cloud!', 'success');
      } else if (pushIfEmpty) {
        // First time login on this account: upload current local town data
        await pushToCloudNow();
      } else {
        setCloudButtonState('online', '☁ Đã đồng bộ');
      }
    } catch (err) {
      setCloudButtonState('error', '☁ Lỗi đồng bộ');
      setModalMessage('Lỗi đọc Cloud (hãy chắc chắn bạn đã chạy file supabase_setup.sql): ' + err.message, 'error');
    } finally {
      isSyncing = false;
    }
  }

  async function pushToCloudNow() {
    if (!client || !currentUser) return;
    isSyncing = true;
    setCloudButtonState('syncing', '☁ Đang lưu...');
    try {
      const payload = {
        user_id: currentUser.id,
        data: getLocalStore(),
        updated_at: new Date().toISOString()
      };
      const { error } = await client
        .from(TABLE_NAME)
        .upsert(payload, { onConflict: 'user_id' });

      if (error) throw error;

      const ts = new Date().toLocaleTimeString('vi-VN');
      const lbl = document.getElementById('cloud-last-sync');
      if (lbl) lbl.textContent = `Đã lưu lên Cloud lúc ${ts}`;
      setCloudButtonState('online', '☁ Đã đồng bộ');
    } catch (err) {
      setCloudButtonState('error', '☁ Lỗi lưu');
      setModalMessage('Lỗi lưu Cloud: ' + err.message, 'error');
    } finally {
      isSyncing = false;
    }
  }

  function schedulePush() {
    if (!client || !currentUser) return;
    setCloudButtonState('syncing', '☁ Đang lưu...');
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushToCloudNow();
    }, 650);
  }

  function ensureClientFromInputs() {
    const cfg = getSavedConfig();
    if (cfg.fromFile) {
      return client || initClient(cfg.url, cfg.anonKey);
    }
    const url = document.getElementById('sb-url').value.trim();
    const key = document.getElementById('sb-key').value.trim();
    if (!url || !key) {
      setModalMessage('Vui lòng nhập Supabase Project URL và Publishable/Anon Key trước.', 'error');
      return null;
    }
    saveConfig(url, key);
    return initClient(url, key);
  }

  async function handleAuth(mode) {
    setModalMessage('');
    const sb = ensureClientFromInputs();
    if (!sb) return;

    const email = document.getElementById('sb-email').value.trim();
    const password = document.getElementById('sb-password').value;
    if (!email || !password) {
      setModalMessage('Vui lòng nhập đầy đủ Email và Mật khẩu.', 'error');
      return;
    }
    if (password.length < 6) {
      setModalMessage('Mật khẩu cần ít nhất 6 ký tự.', 'error');
      return;
    }

    setCloudButtonState('syncing', '☁ Đang kết nối...');
    try {
      const res = mode === 'signup'
        ? await sb.auth.signUp({ email, password })
        : await sb.auth.signInWithPassword({ email, password });

      if (res.error) throw res.error;

      if (mode === 'signup' && !res.data.session) {
        setModalMessage('📧 Đăng ký thành công! Hãy kiểm tra email để xác nhận tài khoản rồi đăng nhập lại (hoặc tắt "Confirm email" trong Supabase Auth Settings).', 'success');
        setCloudButtonState('offline', '☁ Cloud');
        return;
      }

      currentUser = res.data.user;
      updateModalUI();
      await pullFromCloud(true);
    } catch (err) {
      setCloudButtonState('error', '☁ Lỗi đăng nhập');
      setModalMessage(err.message || 'Đăng nhập thất bại.', 'error');
    }
  }

  async function handleSignOut() {
    if (client) {
      try { await client.auth.signOut(); } catch (_) {}
    }
    currentUser = null;
    setCloudButtonState('offline', '☁ Cloud');
    setModalMessage('Đã đăng xuất. Dữ liệu vẫn được giữ trên máy cục bộ.', 'info');
    updateModalUI();
  }

  function bindModalEvents() {
    const btnSignIn = document.getElementById('btn-sb-signin');
    const btnSignUp = document.getElementById('btn-sb-signup');
    const btnSignOut = document.getElementById('btn-sb-signout');
    const btnPull = document.getElementById('btn-sb-pull');
    const btnPush = document.getElementById('btn-sb-push');
    const btnCopySql = document.getElementById('btn-copy-sql');

    if (btnSignIn) btnSignIn.addEventListener('click', () => handleAuth('signin'));
    if (btnSignUp) btnSignUp.addEventListener('click', () => handleAuth('signup'));
    if (btnSignOut) btnSignOut.addEventListener('click', handleSignOut);
    if (btnPull) btnPull.addEventListener('click', () => pullFromCloud(false));
    if (btnPush) btnPush.addEventListener('click', async () => {
      await pushToCloudNow();
      setModalMessage('✅ Đã đẩy dữ liệu từ máy này lên Cloud!', 'success');
    });

    if (btnCopySql) {
      btnCopySql.addEventListener('click', async () => {
        const sqlText = document.getElementById('sb-sql-snippet').textContent;
        try {
          await navigator.clipboard.writeText(sqlText);
          btnCopySql.textContent = '✔ Đã copy SQL!';
          setTimeout(() => (btnCopySql.textContent = '📋 Copy SQL'), 1800);
        } catch (_) {}
      });
    }
  }

  async function init(options) {
    getLocalStore = options.getLocalStore;
    applyCloudStore = options.applyCloudStore;
    bindModalEvents();

    const cfg = getSavedConfig();
    updateModalUI();

    if (cfg.url && cfg.anonKey) {
      const sb = initClient(cfg.url, cfg.anonKey);
      if (sb) {
        try {
          const { data } = await sb.auth.getSession();
          if (data && data.session && data.session.user) {
            currentUser = data.session.user;
            updateModalUI();
            await pullFromCloud(true);
          }
        } catch (_) {}
      }
    }
  }

  window.CloudSync = {
    init,
    schedulePush,
    pushToCloudNow,
    pullFromCloud,
    isLoggedIn: () => Boolean(currentUser)
  };
})();
