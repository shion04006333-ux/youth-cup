(function(){
"use strict";
const cfg = window.YC_CONFIG || {};
const demo =!cfg.SUPABASE_URL ||!cfg.SUPABASE_ANON_KEY;
const sb = demo? null: window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
let email = "", demoCode = "", current = null;
function msg(el,t,k){ el.textContent=t; el.className="msg "+(k||"");}
if (demo) msg($("login-msg"), "コードは画面に表示されます。デモのエントリーはこのブラウザで登録した分だけ表示されます。", "warn");
$("send-btn").addEventListener("click", async () => {
email = $("email").value.trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return msg($("login-msg"), "メールアドレスを確認してください。", "error");
try {
if (demo) { demoCode = String(Math.floor(100000+Math.random()*900000)); $("demo-hint").textContent = "デモ用コード: " + demoCode;}
else { const { error} = await sb.auth.signInWithOtp({ email, options:{ shouldCreateUser:false}}); if (error) throw error;}
$("code-area").classList.remove("hidden"); msg($("login-msg"), "コードを送信しました。", "ok");
} catch(e){ msg($("login-msg"), "送信できませんでした: " + (e.message||e), "error");}
});
$("verify-btn").addEventListener("click", async () => {
const code = $("code").value.trim();
try {
if (demo) { if (code!== demoCode) throw new Error("デモコードが違います。");}
else { const { error} = await sb.auth.verifyOtp({ email, token:code, type:"email"}); if (error) throw error;}
await load();
} catch(e){ msg($("login-msg"), "認証できませんでした: " + (e.message||e), "error");}
});
async function load(){
$("verified-email").textContent = email;
$("login-section").classList.add("hidden"); $("entry-area").classList.remove("hidden");
if (demo) {
const list = JSON.parse(localStorage.getItem("yc_demo_entries")||"[]");
current = list.find(e => e.email === email &&!e.cancelled) || null;
} else {
const { data, error} = await sb.from("entries").select("*").eq("email", email).eq("cancelled", false).order("created_at",{ascending:false}).limit(1);
if (error) { msg($("entry-msg"), "取得できませんでした: " + error.message, "error"); return;}
current = data && data[0] || null;
}
if (!current) { $("entry-detail").textContent = "このメールアドレスのエントリーは見つかりませんでした。"; $("cancel-btn").classList.add("hidden"); return;}
const rows = [["受付番号", current.entry_number],["氏名", current.family_name+" "+current.first_name],["所属", current.affiliation],["学年", current.grade],["エントリーネーム", current.entry_name],["意気込み", current.message||""]];
const dl = document.createElement("dl"); dl.style.cssText="display:grid;grid-template-columns:110px 1fr;gap:6px 10px";
rows.forEach(([k,v])=>{ const dt=document.createElement("dt"); dt.textContent=k; dt.style.color="var(--muted)"; const dd=document.createElement("dd"); dd.textContent=v; dd.style.margin="0"; dl.append(dt,dd);});
$("entry-detail").replaceChildren(dl);
loadResults();
}

async function loadResults(){
const area = $("result-area"); if (!area) return;
area.innerHTML = "";
const h = document.createElement("h3"); h.textContent = "あなたの結果"; area.append(h);
let r = null;
if (demo) {
r = { r1_score:91, r1_rank:1, approx_answer:"12345", approx_error:3, stage_reached:"Final", r2_detail:"Group 1 勝ち抜け", r3_detail:"Course B 勝ち抜け", sf_rank:1, sf_detail:"12pt", final_detail:"10○2× 優勝", _sample:true };
} else {
const { data } = await sb.from("results").select("*").eq("email", email).eq("published", true).limit(1);
r = data && data[0] || null;
}
if (!r) {
const note = document.createElement("p"); note.style.color = "var(--muted)"; note.style.fontSize = "13px";
note.textContent = "結果はまだ公開されていません。大会後にここで自分の結果が見られます。";
area.append(note); return;
}
const rows = [["1st Round 得点", r.r1_score != null ? r.r1_score + "点" : ""],["1st Round 順位", r.r1_rank != null ? r.r1_rank + "位" : ""],["近似値", r.approx_answer ? ("解答 " + r.approx_answer + (r.approx_error != null ? "（誤差 " + r.approx_error + "）" : "")) : ""],["到達ラウンド", r.stage_reached || ""],["2nd Round", r.r2_detail || ""],["3rd Round", r.r3_detail || ""],["Semi-Final", ((r.sf_rank != null ? r.sf_rank + "位" : "") + (r.sf_detail ? (r.sf_rank != null ? "（" : "") + r.sf_detail + (r.sf_rank != null ? "）" : "") : ""))],["Final", r.final_detail || ""]].filter(([,v]) => v !== "");
const dl = document.createElement("dl"); dl.style.cssText = "display:grid;grid-template-columns:110px 1fr;gap:6px 10px";
rows.forEach(([k,v]) => { const dt=document.createElement("dt"); dt.textContent=k; dt.style.color="var(--muted)"; const dd=document.createElement("dd"); dd.textContent=v; dd.style.margin="0"; dl.append(dt,dd); });
area.append(dl);
if (r._sample) { const s=document.createElement("p"); s.style.color="var(--muted)"; s.style.fontSize="12px"; s.textContent="※ デモ用のサンプル表示です。"; area.append(s); }
}

$("cancel-btn").addEventListener("click", async () => {
if (!current) return;
if (!confirm("エントリーをキャンセルします。よろしいですか？")) return;
try {
if (demo) {
const list = JSON.parse(localStorage.getItem("yc_demo_entries")||"[]");
const t = list.find(e => e.entry_number === current.entry_number); if (t) t.cancelled = true;
localStorage.setItem("yc_demo_entries", JSON.stringify(list));
} else {
const { error} = await sb.from("entries").update({ cancelled:true, cancelled_at:new Date().toISOString()}).eq("entry_number", current.entry_number);
if (error) throw error;
}
msg($("entry-msg"), "キャンセルしました。再エントリーは通常と同じ手順でできます。", "ok");
$("cancel-btn").classList.add("hidden");
} catch(e){ msg($("entry-msg"), "キャンセルできませんでした: " + (e.message||e), "error");}
});
})();
