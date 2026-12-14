const D = require("better-sqlite3");
const d = new D("database/kener.sqlite.db");
const settings = JSON.stringify({ uptime_formula_numerator: "up + maintenance", uptime_formula_denominator: "up + maintenance + down + degraded" });
const extra = [
  ["api", "API Gateway", "Public REST API serving all client applications.", "https://kener.ing/logo96.png"],
  ["web", "Web Dashboard", "Customer-facing web dashboard and login.", "https://kener.ing/logo96.png"],
];
const insM = d.prepare("INSERT OR IGNORE INTO monitors (tag,name,description,image,cron,default_status,status,category_name,monitor_type,type_data,day_degraded_minimum_count,day_down_minimum_count,include_degraded_in_downtime,is_hidden,monitor_settings_json,confirmation_threshold) VALUES (?,?,?,?,?,'UP','ACTIVE','Home','NONE','',1,1,'NO','NO',?,1)");
const insP = d.prepare("INSERT OR IGNORE INTO pages_monitors (page_id,monitor_tag,monitor_settings_json,position) VALUES (1,?,'',?)");
extra.forEach((e, i) => { insM.run(e[0], e[1], e[2], e[3], "* * * * *", settings); insP.run(e[0], i + 2); });
const insD = d.prepare("INSERT OR REPLACE INTO monitoring_data (monitor_tag,timestamp,status,latency,type,error_message,raw_status) VALUES (?,?,?,?,'realtime',NULL,?)");
const now = Math.floor(Date.now() / 60000) * 60;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
d.transaction(() => {
  for (const tag of ["earth", "kener", "api", "web"]) {
    for (let h = 90 * 24; h >= 0; h--) {
      const ts = now - h * 3600;
      const r = rnd();
      let st = "UP";
      if (h > 2 && r > 0.995) st = "DOWN";
      else if (r > 0.98) st = "DEGRADED";
      if (tag === "api" && h < 3) st = "DEGRADED";
      const lat = Math.round(80 + rnd() * 160 + (st === "DEGRADED" ? 600 : 0));
      insD.run(tag, ts, st, st === "DOWN" ? 0 : lat, st);
    }
  }
})();
console.log("seeded", d.prepare("select count(*) c from monitoring_data").get().c);
