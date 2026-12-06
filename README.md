# Youth Cup エントリーフォーム（完成品）

CIQ と同じ構成（GitHub Pages + Supabase）で動くエントリーフォーム一式です。
コードは完成しています。あと必要なのは、自分のアカウントで置き場所を作って
設定値を2つ入れることだけです。

## 入っているもの
- `entry.html` / `js/entry.js` — メール認証（6桁コード）→ 入力 → 受付番号発行
- `my-entry.html` / `js/my-entry.js` — 自分のエントリー確認とキャンセル
- `supabase/schema.sql` — テーブル・RLS・公開リスト用ビュー
- `js/config.js` — Supabase の URL と anon key を入れる場所

設定が空の間は**デモモード**で動き、その場でデザインと流れを確認できます
（データはブラウザ内だけに保存され、本番データにはなりません）。

## 公開手順

### 1. Supabase
1. supabase.com でプロジェクト `youth-cup` を作る
2. SQL Editor に `supabase/schema.sql` を貼って Run
3. **先にカスタムSMTPを設定する**（Authentication → Emails → SMTP Settings）
   ※ 2026年6月以降に作った無料プロジェクトは、SMTP設定前はメールテンプレートが
   編集できない（Sourceボタンが押せない）仕様になっている。順番が逆だと詰まる
4. Authentication → Emails の **Magic Link** と **Confirm sign up** の両方の本文を
   Source から編集し、`{{ .Token }}` を入れてリンク式ではなくコード式にする
5. Authentication → Sign In / Providers → Email で OTP の桁数を **6** にする
6. Settings → API の Project URL と anon public key を控える

### 2. 設定を入れる
`js/config.js` の `SUPABASE_URL` と `SUPABASE_ANON_KEY` に 5 の値を入れる。
（anon key は公開用です。service_role key は絶対に入れないでください）

### 3. GitHub Pages
1. GitHub で Public リポジトリを作り、このフォルダの中身をアップロードする
   （zip を解凍して中身をドラッグ＆ドロップでOK）
2. Settings → Pages → Deploy from a branch / `main` / root を選ぶ
3. `https://<ユーザー名>.github.io/<リポジトリ名>/entry.html` が公開URLになる

### 4. 本番前に必ずやること
- [ ] **カスタムSMTPが設定済みか確認する** — テンプレート編集の前提でもある（手順1-3）。
      未設定だと参加者に認証コードが届かない
- [ ] 自分のメールでテストエントリーし、受付番号が発行されること、
      マイエントリーでキャンセルできることを確認する
- [ ] Supabase の無料プロジェクトは1週間アクセスがないと一時停止します。
      エントリー開始の直前にダッシュボードを開いて復帰しているか確認する

## Unity 連携
Supabase の Table Editor で entries を開き、CSV でエクスポートすると
`entry_number`（エントリーナンバー）・姓＋名（氏名）・affiliation（所属）・
grade（学年）がそのまま名簿になり、既存の CSV → Unity の流れに乗ります。

## 今回入れていないもの
- Cloudflare Turnstile（bot対策）— 検証には Edge Function が必要になるため
  v1 では見送り。Supabase 側のOTP再送制限（60秒）で最低限は担保しています。
  必要になったら後付けできます
- 受付用QRコードのメール送信 — CIQ にある機能ですが、メール送信基盤
  （カスタムSMTP＋テンプレート整備）が前提になるため v1 では未実装です。
  受付番号の表示とマイエントリーで代替しています

## 大会後の個人結果（マイページ）
- `supabase/schema.sql` に results テーブルが含まれます（公開フラグ付き、本人のみ閲覧可）
- 大会後、運営が結果CSV（形式は `supabase/results_sample.csv`）を作り、
  Supabase の Table Editor → results → Import data から取り込み、
  確認できたら `published` を true にすると、マイページに本人の結果だけ表示されます
- 表示項目: 1R得点・1R順位・近似値（解答と誤差）・到達ラウンド・各ラウンドの詳細・Semi-Final順位（9名中、得点→正解数→1R順位で決定）
- 取り込むCSVは、今の流れ（Unity → CSV → Excel）で作った結果表から書き出せます
