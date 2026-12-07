(function(){
"use strict";
const cfg = window.YC_CONFIG || {};
const demo = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
const sb = demo ? null : window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
if (cfg.ENTRIES_OPEN === false) {
  document.querySelector(".steps").classList.add("hidden");
  ["screen-email","screen-code","screen-form","screen-done"].forEach(id => { const el = $(id); if (el) el.classList.add("hidden"); });
  $("screen-closed").classList.remove("hidden");
  return;
}
let verifiedEmail = "", demoCode = "", resendTimer = null;

function msg(el, text, kind){ el.textContent = text; el.className = "msg " + (kind || ""); }
function setLoading(btn, on, label){
  if (on){ btn.dataset.label = btn.textContent; btn.disabled = true;
    btn.innerHTML = ""; const s = document.createElement("span"); s.className = "spinner";
    btn.append(s, document.createTextNode(label || "処理中…"));
  } else { btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent; }
}
function showScreen(n){
  [1,2,3,4].forEach(i => {
    $("screen-" + ["email","code","form","done"][i-1]).classList.toggle("hidden", i !== n);
    const ind = $("step-ind-" + i);
    ind.classList.toggle("active", i === n);
    ind.classList.toggle("done", i < n);
    ind.querySelector(".dot").textContent = i < n ? "✓" : String(i);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
if (demo) msg($("email-msg"), "デモモード：認証コードは次の画面に表示されます。", "warn");

async function sendCode(){
  const email = $("email").value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
    msg($("email-msg"), "メールアドレスの形式を確認してください。", "error"); return;
  }
  const btn = $("send-btn"); setLoading(btn, true, "送信中…");
  try {
    if (demo){ demoCode = String(Math.floor(100000 + Math.random()*900000)); }
    else {
      const { error } = await sb.auth.signInWithOtp({ email, options:{ shouldCreateUser:true } });
      if (error) throw error;
    }
    $("sent-email").textContent = email;
    $("demo-hint").textContent = demo ? ("デモ用コード: " + demoCode) : "";
    msg($("code-msg"), "", "");
    showScreen(2);
    startResendCooldown();
    $("code").focus();
  } catch(e){
    msg($("email-msg"), "送信できませんでした：" + (e.message || e), "error");
  } finally { setLoading(btn, false); }
}
function startResendCooldown(){
  const btn = $("resend-btn"); let left = 60;
  btn.disabled = true; btn.textContent = "コードを再送する（" + left + "秒後に可能）";
  clearInterval(resendTimer);
  resendTimer = setInterval(() => {
    left--;
    if (left <= 0){ clearInterval(resendTimer); btn.disabled = false; btn.textContent = "コードを再送する"; }
    else btn.textContent = "コードを再送する（" + left + "秒後に可能）";
  }, 1000);
}
$("send-btn").addEventListener("click", sendCode);
$("email").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); sendCode(); } });

$("resend-btn").addEventListener("click", async () => {
  const email = $("sent-email").textContent;
  const btn = $("resend-btn"); btn.disabled = true;
  try {
    if (demo){ demoCode = String(Math.floor(100000 + Math.random()*900000)); $("demo-hint").textContent = "デモ用コード: " + demoCode; }
    else {
      const { error } = await sb.auth.signInWithOtp({ email, options:{ shouldCreateUser:true } });
      if (error) throw error;
    }
    msg($("code-msg"), "認証コードを再送しました。最新のメールを確認してください。", "ok");
    startResendCooldown();
  } catch(e){
    msg($("code-msg"), "再送できませんでした：" + (e.message || e), "error");
    btn.disabled = false;
  }
});
$("back-btn").addEventListener("click", () => { clearInterval(resendTimer); showScreen(1); });

$("verify-btn").addEventListener("click", async () => {
  const email = $("sent-email").textContent, code = $("code").value.trim();
  if (!/^\d{6}$/.test(code)){ msg($("code-msg"), "6桁のコードを入力してください。", "error"); return; }
  const btn = $("verify-btn"); setLoading(btn, true, "認証中…");
  try {
    if (demo){ if (code !== demoCode) throw new Error("コードが違います。"); }
    else {
      const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
      if (error) throw error;
    }
    verifiedEmail = email;
    $("verified-email").textContent = email;
    showScreen(3);
  } catch(e){
    msg($("code-msg"), "認証できませんでした。コードが正しいか、有効期限（1時間）が切れていないか確認してください。\n詳細：" + (e.message || e), "error");
  } finally { setLoading(btn, false); }
});
$("code").addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); $("verify-btn").click(); } });

const fields = [["family-name","姓"],["first-name","名"],["family-kana","セイ"],["first-kana","メイ"],["affiliation","所属"],["grade","学年"],["entry-name","エントリーネーム"],["message","意気込み"]];
$("confirm-box").addEventListener("toggle", () => {
  const dl = $("confirm-list"); dl.innerHTML = "";
  fields.forEach(([id,label]) => {
    const dt = document.createElement("dt"); dt.textContent = label;
    const dd = document.createElement("dd"); dd.textContent = $(id).value || "（未入力）";
    dl.append(dt, dd);
  });
});

$("form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const v = id => $(id).value.trim();
  if (!v("family-name") || !v("first-name") || !v("family-kana") || !v("first-kana") || !v("affiliation") || !v("grade") || !v("entry-name"))
    return msg($("status-msg"), "必須項目（＊）が未入力です。", "error");
  if (!/^[ァ-ヴー]+$/.test(v("family-kana")) || !/^[ァ-ヴー]+$/.test(v("first-kana")))
    return msg($("status-msg"), "セイ・メイは全角カタカナで入力してください。", "error");
  if (!$("eligibility").checked) return msg($("status-msg"), "参加資格の確認にチェックしてください。", "error");
  const btn = $("submit-btn"); setLoading(btn, true, "送信中…");
  const row = { email: verifiedEmail, family_name: v("family-name"), first_name: v("first-name"),
    family_kana: v("family-kana"), first_kana: v("first-kana"), affiliation: v("affiliation"),
    grade: v("grade"), entry_name: v("entry-name"), message: v("message"), inquiry: v("inquiry"),
    eligibility_confirmed: true };
  try {
    let number;
    if (demo){
      const list = JSON.parse(localStorage.getItem("yc_demo_entries") || "[]");
      number = list.length + 1; list.push({ ...row, entry_number: number, created_at: new Date().toISOString(), cancelled: false });
      localStorage.setItem("yc_demo_entries", JSON.stringify(list));
    } else {
      const { data: userData } = await sb.auth.getUser();
      const { data, error } = await sb.from("entries").insert({ ...row, user_id: userData?.user?.id || null }).select("entry_number").single();
      if (error) throw error; number = data.entry_number;
    }
    $("r-number").textContent = number;
    if (demo) $("r-note").textContent = "この番号はこのブラウザ内だけの仮番号です。本番ではSupabaseから発行されます。";
    showScreen(4);
  } catch(e){
    msg($("status-msg"), "エントリーできませんでした：" + (e.message || e) + "（同じメールで登録済みの場合はマイエントリーを確認してください）", "error");
    setLoading(btn, false);
  }
});
})();
