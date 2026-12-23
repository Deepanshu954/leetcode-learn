/** A signed-in visitor: remembers the token cookie, like a browser tab. */
export class Visitor {
  constructor(api) {
    this.api = api;
    this.token = null;
    this.setCookie = null;
  }

  async send(method, path, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.token) headers.Cookie = `token=${this.token}`;
    const started = performance.now();
    try {
      const res = await fetch(this.api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      const cookie = res.headers.get('set-cookie');
      if (cookie) {
        this.setCookie = cookie;
        this.token = /token=([^;]*)/.exec(cookie)[1];
      }
      const text = await res.text();
      let data = text;
      try {
        data = JSON.parse(text);
      } catch {
        /* plain text reply */
      }
      return { status: res.status, data, ms: Math.round(performance.now() - started) };
    } catch (e) {
      return { status: 0, data: `no answer (${e.cause?.code ?? e.message})`, ms: Math.round(performance.now() - started) };
    }
  }

  get = (path) => this.send('GET', path);
  post = (path, body = {}) => this.send('POST', path, body);
  put = (path, body = {}) => this.send('PUT', path, body);
  del = (path) => this.send('DELETE', path);
}

export const state = async (url, change) => (await fetch(`${url}/__state`, change && { method: 'POST', body: JSON.stringify(change) })).json();
