/*
 * Who Fell Off? card for Home Assistant
 * Shows every device that has dropped off (gone unavailable), grouped by room,
 * how long it has been down, and a "flakiest devices" leaderboard from history.
 * by cowboysdude
 *
 * type: custom:who-fell-off-card
 * title: Who Fell Off?        (optional)
 * ignore_label: watchdog_ignore (devices/entities with this label are skipped)
 * history_days: 7              (leaderboard window)
 * min_minutes: 2               (drops shorter than this aren't counted - skips HA restarts)
 * top: 5                       (leaderboard rows)
 * threshold: 0.75              (share of a device's entities that must be unavailable)
 */
const WFO_VERSION = "1.0.0";

class WhoFellOffCard extends HTMLElement {
  setConfig(config) {
    this._c = Object.assign(
      { title: "Who Fell Off?", ignore_label: "watchdog_ignore", history_days: 7, min_minutes: 2, top: 5, threshold: 0.75 },
      config || {}
    );
    this._hist = null;
    this._histAt = 0;
    this._loading = false;
    this._sig = "";
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }

  set hass(hass) {
    this._hass = hass;
    const devs = this._devices();
    const sig = devs.filter((d) => d.down).map((d) => d.did + d.since).join("|") + ":" + devs.length;
    if (sig !== this._sig || !this._rendered) {
      this._sig = sig;
      this._render(devs);
    }
    if (!this._loading && Date.now() - this._histAt > 10 * 60 * 1000) this._loadHistory(devs);
  }

  connectedCallback() {
    this._tick = setInterval(() => this._hass && this._render(this._devices()), 60 * 1000);
  }
  disconnectedCallback() {
    clearInterval(this._tick);
  }

  _devices() {
    const h = this._hass, c = this._c;
    const byDev = {};
    for (const [eid, e] of Object.entries(h.entities || {})) {
      if (!e.device_id || e.hidden) continue;
      if ((e.labels || []).includes(c.ignore_label)) continue;
      const st = h.states[eid];
      if (!st) continue;
      (byDev[e.device_id] = byDev[e.device_id] || []).push({ eid, st });
    }
    const out = [];
    for (const [did, ents] of Object.entries(byDev)) {
      const d = (h.devices || {})[did];
      if (!d || d.disabled_by) continue;
      if ((d.labels || []).includes(c.ignore_label)) continue;
      const un = ents.filter((x) => x.st.state === "unavailable");
      const area = (d.area_id && h.areas && h.areas[d.area_id] && h.areas[d.area_id].name) || "No room";
      out.push({
        did,
        name: d.name_by_user || d.name || did,
        area,
        down: un.length > 0 && un.length / ents.length >= c.threshold,
        since: un.length ? Math.max(...un.map((x) => Date.parse(x.st.last_changed))) : null,
        rep: ents[0].eid,
      });
    }
    return out;
  }

  async _loadHistory(devs) {
    this._loading = true;
    try {
      const c = this._c;
      const end = new Date();
      const start = new Date(end.getTime() - c.history_days * 86400000);
      const ids = devs.map((d) => d.rep);
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        entity_ids: ids,
        minimal_response: true,
        no_attributes: true,
        significant_changes_only: false,
      });
      const counts = {};
      const minS = c.min_minutes * 60;
      const nowS = end.getTime() / 1000;
      for (const d of devs) {
        const rows = res[d.rep] || [];
        let n = 0, startU = null;
        for (const r of rows) {
          const t = r.lu !== undefined ? r.lu : Date.parse(r.last_updated || r.last_changed) / 1000;
          const s = r.s !== undefined ? r.s : r.state;
          if (s === "unavailable") {
            if (startU === null) startU = t;
          } else if (startU !== null) {
            if (t - startU >= minS) n++;
            startU = null;
          }
        }
        if (startU !== null && nowS - startU >= minS) n++;
        if (n > 0) counts[d.did] = n;
      }
      this._hist = counts;
      this._histAt = Date.now();
      this._render(this._devices());
    } catch (e) {
      console.warn("who-fell-off-card: history load failed", e);
      this._histAt = Date.now();
    }
    this._loading = false;
  }

  _ago(ms) {
    const m = Math.max(0, Math.floor((Date.now() - ms) / 60000));
    if (m < 1) return "just now";
    if (m < 60) return m + " min";
    const h = Math.floor(m / 60);
    if (h < 48) return h + "h " + (m % 60) + "m";
    return Math.floor(h / 24) + " days";
  }

  _esc(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  _render(devs) {
    this._rendered = true;
    const c = this._c;
    const down = devs.filter((d) => d.down).sort((a, b) => a.area.localeCompare(b.area) || a.since - b.since);
    const groups = {};
    for (const d of down) (groups[d.area] = groups[d.area] || []).push(d);

    let body = "";
    if (!down.length) {
      body = `<div class="allgood"><ha-icon icon="mdi:check-network"></ha-icon><div><b>Everybody's here.</b><span>All ${devs.length} devices online</span></div></div>`;
    } else {
      for (const [area, list] of Object.entries(groups)) {
        body += `<div class="area">${this._esc(area)}</div>`;
        for (const d of list) {
          body += `<div class="row" data-did="${d.did}"><span class="dot"></span><span class="nm">${this._esc(d.name)}</span><span class="ago">down ${this._ago(d.since)}</span></div>`;
        }
      }
    }

    let board = "";
    if (this._hist === null) {
      board = `<div class="muted">Checking the last ${c.history_days} days…</div>`;
    } else {
      const byId = Object.fromEntries(devs.map((d) => [d.did, d]));
      const ranked = Object.entries(this._hist).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, c.top);
      if (!ranked.length) board = `<div class="muted">No drop-offs in the last ${c.history_days} days. Rock solid.</div>`;
      else {
        const max = ranked[0][1];
        board = ranked
          .map(([id, n], i) => `<div class="lb" data-did="${id}"><span class="rk">${i + 1}</span><span class="nm">${this._esc(byId[id].name)}<i style="width:${Math.max(6, (n / max) * 100)}%"></i></span><span class="ct">${n}×</span></div>`)
          .join("");
      }
    }

    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 16px; overflow: hidden; }
        .hdr { display:flex; align-items:center; gap:10px; margin-bottom:12px; }
        .hdr ha-icon { color: var(--primary-color); }
        .t { font-size: 1.25em; font-weight: 600; flex:1; }
        .badge { padding: 3px 10px; border-radius: 999px; font-size: .85em; font-weight: 600; }
        .ok { background: rgba(76,175,80,.18); color: var(--success-color, #4caf50); }
        .bad { background: rgba(244,67,54,.18); color: var(--error-color, #f44336); }
        .allgood { display:flex; gap:12px; align-items:center; padding: 10px 4px; }
        .allgood ha-icon { --mdc-icon-size: 36px; color: var(--success-color, #4caf50); }
        .allgood div { display:flex; flex-direction:column; }
        .allgood span, .muted { color: var(--secondary-text-color); font-size:.9em; }
        .area { margin: 10px 0 4px; font-size:.8em; letter-spacing:.06em; text-transform:uppercase; color: var(--secondary-text-color); }
        .row, .lb { display:flex; align-items:center; gap:10px; padding: 8px 6px; border-radius: 10px; cursor:pointer; }
        .row:hover, .lb:hover { background: var(--secondary-background-color); }
        .dot { width:10px; height:10px; border-radius:50%; background: var(--error-color, #f44336); box-shadow: 0 0 0 0 rgba(244,67,54,.7); animation: pulse 1.8s infinite; flex:none; }
        @keyframes pulse { 70% { box-shadow: 0 0 0 9px rgba(244,67,54,0);} 100% { box-shadow: 0 0 0 0 rgba(244,67,54,0);} }
        .nm { flex:1; position:relative; }
        .ago { color: var(--error-color, #f44336); font-size:.9em; white-space:nowrap; }
        .sec { margin: 16px 0 6px; padding-top: 12px; border-top: 1px solid var(--divider-color); font-weight:600; display:flex; gap:8px; align-items:center; }
        .sec span { font-weight:400; color: var(--secondary-text-color); font-size:.85em; }
        .rk { width: 22px; height:22px; border-radius:50%; background: var(--secondary-background-color); display:grid; place-items:center; font-size:.8em; flex:none; }
        .lb .nm i { display:block; height:4px; margin-top:4px; border-radius:2px; background: var(--warning-color, #ff9800); opacity:.8; }
        .ct { font-weight:600; color: var(--warning-color, #ff9800); }
      </style>
      <ha-card>
        <div class="hdr"><ha-icon icon="mdi:lan-disconnect"></ha-icon><span class="t">${this._esc(c.title)}</span>
          <span class="badge ${down.length ? "bad" : "ok"}">${down.length ? down.length + " down" : "all online"}</span></div>
        ${body}
        <div class="sec"><ha-icon icon="mdi:podium"></ha-icon>Flakiest devices <span>· last ${c.history_days} days</span></div>
        ${board}
      </ha-card>`;

    this.shadowRoot.querySelectorAll("[data-did]").forEach((el) =>
      el.addEventListener("click", () => {
        history.pushState(null, "", "/config/devices/device/" + el.dataset.did);
        window.dispatchEvent(new CustomEvent("location-changed"));
      })
    );
  }

  getCardSize() {
    return 5;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }
  static getStubConfig() {
    return {};
  }
}

customElements.define("who-fell-off-card", WhoFellOffCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "who-fell-off-card",
  name: "Who Fell Off?",
  description: "Shows devices that dropped off the network, by room, with a flakiest-devices leaderboard.",
});
console.info(`%c WHO-FELL-OFF-CARD %c v${WFO_VERSION} `, "background:#f44336;color:#fff", "background:#333;color:#fff");
