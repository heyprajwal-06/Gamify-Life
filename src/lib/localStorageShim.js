// Stand-in for Claude's window.storage API, backed by the browser's localStorage.
// Same method shapes (get/set/delete/list) so the app code doesn't need to change.
function installLocalStorageShim() {
  if (typeof window === "undefined") return;
  if (window.storage) return; // already present (e.g. running inside Claude)

  const PREFIX = "lifeaudit_kv:";

  window.storage = {
    async get(key) {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) throw new Error("Key not found: " + key);
      return { key, value: raw, shared: false };
    },
    async set(key, value) {
      localStorage.setItem(PREFIX + key, value);
      return { key, value, shared: false };
    },
    async delete(key) {
      const existed = localStorage.getItem(PREFIX + key) !== null;
      localStorage.removeItem(PREFIX + key);
      return { key, deleted: existed, shared: false };
    },
    async list(prefix = "") {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX + prefix)) keys.push(k.slice(PREFIX.length));
      }
      return { keys, prefix, shared: false };
    },
  };
}

installLocalStorageShim();
