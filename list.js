(function(){
"use strict";
const cfg = window.YC_CONFIG || {};
const demo = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
const sb = demo ? null : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const body = document.getElementById("list-body");
const count = document.getElementById("count");
const msgEl = document.getElementById("list-msg");
function render(rows){
  body.replaceChildren();
  rows.forEach(r => {
    const tr = document.createElement("tr");
    [[r.entry_number,"num"],[r.entry_name,"name"],[r.affiliation,""],[r.grade,""],[r.message,""]].forEach(([v,cls]) => {
      const td = document.createElement("td"); if (cls) td.className = cls; td.textContent = v == null ? "" : v; tr.append(td);
    });
    body.append(tr);
  });
  count.textContent = "現在 " + rows.length + " 名がエントリーしています";
}
(async () => {
  try {
    let rows;
    if (demo) {
      rows = JSON.parse(localStorage.getItem("yc_demo_entries") || "[]").filter(e => !e.cancelled)
        .map(e => ({ entry_number: e.entry_number, entry_name: e.entry_name, affiliation: e.affiliation, grade: e.grade, message: e.message }));
    } else {
      const { data, error } = await sb.from("public_entries").select("entry_number,entry_name,affiliation,grade,message").order("entry_number");
      if (error) throw error;
      rows = data || [];
    }
    render(rows);
  } catch(e) {
    count.textContent = "";
    msgEl.textContent = "読み込めませんでした: " + (e.message || e);
    msgEl.className = "msg error";
  }
})();
})();
