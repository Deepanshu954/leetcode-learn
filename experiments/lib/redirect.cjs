// Loaded with `node -r` before the backend. The project's own files stay as they are; only the
// addresses of outside services change, so nothing can reach a real database, judge or account.
const http = require('node:http');
const https = require('node:https');
const Module = require('node:module');

const { JUDGE_URL, SERVICES_URL, LOCAL_REDIS_URL } = process.env;

const load = Module._load;
Module._load = function (name, parent, isMain) {
  const loaded = load.call(this, name, parent, isMain);
  if (name === 'redis') return { ...loaded, createClient: () => loaded.createClient({ url: LOCAL_REDIS_URL }) };
  if (name === 'axios' && !loaded.redirected) {
    loaded.redirected = true;
    loaded.interceptors.request.use((config) => {
      const url = new URL(config.url);
      if (!url.hostname.includes('judge0')) throw new Error(`Unexpected request to ${url.hostname}`);
      for (const header of Object.keys(config.headers)) if (header.startsWith('x-rapidapi')) delete config.headers[header];
      return { ...config, url: JUDGE_URL + url.pathname };
    });
  }
  return loaded;
};

https.request = (options, onResponse) => {
  if (options.hostname !== 'api.cloudinary.com') throw new Error(`Unexpected request to ${options.hostname}`);
  const { hostname, port } = new URL(SERVICES_URL);
  return http.request({ method: options.method, path: options.path, headers: options.headers, hostname, port }, onResponse);
};

const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input.url ?? String(input));
  if (url.hostname !== 'generativelanguage.googleapis.com') throw new Error(`Unexpected request to ${url.hostname}`);
  return realFetch(SERVICES_URL + url.pathname, init);
};
