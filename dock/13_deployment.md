# デプロイ手順（本番ホスティング）

**結論**: GitHub → Vercel 連携 + Supabase（managed）で完結します。自前サーバは不要。作業はおおむね 30〜45 分。

本ドキュメントは「まだ一度もデプロイしたことがない状態」から本番の配信 URL を発行するまでを一気通貫で書きます。`dock/07_infrastructure.md` が *なぜ* この構成なのかを論じた設計資料、こちらは *どう動かすか* の手順書です。

---

## 0. 必要アカウント・ツール

- [GitHub](https://github.com) アカウント（リポジトリを push するため）
- [Vercel](https://vercel.com) アカウント（GitHub で Sign in 可能）
- [Supabase](https://supabase.com) アカウント
- ローカル：Node.js 20 LTS / npm 10 / Git / Supabase CLI（`npm i -g supabase`）

課金は不要です。部会規模（同時接続 ~100）では Vercel Hobby と Supabase Free で収まります（`dock/07_infrastructure.md` 参照）。

---

## 1. Supabase プロジェクトを作る

### 1.1 プロジェクト作成

1. Supabase Dashboard → **New project**
2. Organization、Name（例: `bukai-live-prod`）、DB パスワードを設定
3. Region は日本向けなら **Northeast Asia (Tokyo)** を選択
4. Create を実行（プロビジョニングに 1〜2 分）

### 1.2 API キーを控える

Settings → **API** から以下の 3 値を `.env` 用にコピー：

| 変数 | 値の場所 | 用途 |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | ブラウザ / サーバ共通 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project API keys → `anon public` | ブラウザから使う |
| `SUPABASE_SERVICE_ROLE_KEY` | Project API keys → `service_role` | サーバ専用。**絶対にブラウザ / フロント / GitHub にコミットしない** |

### 1.3 マイグレーション適用

ローカルで：

```bash
# Supabase CLI にログイン
supabase login

# リモートプロジェクトに紐付け
supabase link --project-ref <PROJECT_REF>
# PROJECT_REF は Project URL の https://<ref>.supabase.co の <ref> 部分

# supabase/migrations/ 配下の SQL を適用
supabase db push
```

`supabase db push` は idempotent なので失敗時は再実行できます。

### 1.4 Realtime publication の確認

Dashboard → Database → **Replication** で、`supabase_realtime` publication に以下 3 テーブルが **Listening** になっていることを確認：

- `public.comments`
- `public.sessions`
- `public.materials`

マイグレーションで自動追加される想定ですが、手動で追加が必要な環境もあるため目視確認を推奨。

### 1.5 Storage バケットの確認

Dashboard → **Storage** に `materials` バケットが作られ、**Public bucket** になっていることを確認。RLS ポリシーは migration で付与済みです。

---

## 2. GitHub リポジトリを用意する

```bash
cd C:\.program_code\BukaiLive
git init  # 未初期化の場合
git add .
git commit -m "Initial deploy"
# GitHub 上でリポジトリを作成してから：
git remote add origin git@github.com:<you>/bukai-live.git
git branch -M main
git push -u origin main
```

`.gitignore` に `.env*.local` と `node_modules/` が入っていることを再確認。**`SUPABASE_SERVICE_ROLE_KEY` を誤って push しないこと**（push した場合は即 Supabase Dashboard で鍵をローテーションしてください）。

---

## 3. Vercel にデプロイする

### 3.1 Project をインポート

1. [Vercel Dashboard](https://vercel.com/dashboard) → **Add New → Project**
2. GitHub リポジトリ `bukai-live` を Import
3. Framework Preset は自動検出で **Next.js** のはず
4. Root Directory はリポジトリ直下のまま（変更不要）

### 3.2 Environment Variables を設定

Build する前に、**Environment Variables** セクションで以下 6 つを全環境（Production / Preview / Development）に入れます。

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role key |
| `ADMIN_TOKEN_PEPPER` | `openssl rand -hex 32` で生成した 64 文字の hex |
| `OVERLAY_KEY_SECRET` | `openssl rand -hex 32` で生成した別の 64 文字の hex |
| `NEXT_PUBLIC_APP_URL` | 初回は空でも OK（後述の手順で Vercel URL を設定） |

`ADMIN_TOKEN_PEPPER` と `OVERLAY_KEY_SECRET` は**絶対に使い回さない**。ローテーションすると既存セッションの admin Cookie / overlay key は即無効になりますが、部会中でなければ問題ありません。

### 3.3 Deploy

**Deploy** ボタンを押す。2〜3 分でビルドが終わり、`https://bukai-live-xxxx.vercel.app` のような URL が発行されます。

### 3.4 `NEXT_PUBLIC_APP_URL` の更新

3.3 で発行された URL を Project Settings → Environment Variables の `NEXT_PUBLIC_APP_URL` に設定し、Deployments から **Redeploy** を実行。

この変数は QR コード URL と overlay URL の基点です。間違っていると聴衆がアクセスできないので必ず確認。

---

## 4. 動作確認

1. `https://<your-vercel-url>/` にアクセス → ランディング表示
2. セッションタイトルを入れて作成 → `/admin/{sessionId}/panel` に遷移
3. QR パネルの **聴衆 URL** を別端末のスマホで読む → `/s/{sessionId}` が表示される
4. スマホで表示名を入力してコメント投稿 → パネル側にリアルタイム反映を確認
5. パネルで資料（テキスト or 画像）を配布 → スマホ側に即反映を確認
6. **Overlay URL** を別ブラウザで開く → 透過背景にコメントが流れる
7. `セッション終了` → 聴衆・オーバーレイが `/` にリダイレクトされる

いずれか失敗した場合の切り分けは `dock/10_runbook.md` 5 章を参照。

---

## 5. カスタムドメインを張る（任意）

Vercel Project → **Settings → Domains** から任意のドメイン（例: `bukai.example.com`）を追加。DNS レコード（CNAME or A）の案内が出るので、ドメインレジストラ側で設定。

設定完了後、`NEXT_PUBLIC_APP_URL` を新ドメインに書き換えて Redeploy。古い `vercel.app` ドメインで発行された QR は使えなくなるので、セッションを作り直してください。

---

## 6. OBS Studio の設定

1. OBS を起動し、ソース追加から **ブラウザ** を選ぶ
2. URL に Vercel パネルの **Overlay URL** を貼り付け
3. 幅 1920 / 高さ 1080（配信解像度に合わせる）
4. **カスタム CSS は不要**（アプリ側で `:has` セレクタで透過処理済み）
5. `シャットダウン時にソースを非アクティブ化` を ON 推奨（スリープで接続数を消費しないため）

透過確認：OBS プレビューで配信背景の上にコメントだけが浮いていれば OK。

---

## 7. アップデートフロー

通常のアプリ改修は main ブランチに push するだけで Vercel が自動ビルド・自動デプロイします。PR を出すと Preview URL が自動発行されるので、部会前の QA に使えます。

DB スキーマ変更が含まれる場合のみ、デプロイ後に `supabase db push` を手動実行（Vercel は DB に触らないため）。

---

## 8. ロールバック

Vercel Dashboard → Deployments → 過去の Deployment → **Promote to Production** で即時ロールバック可能。DB 側は破壊的変更でなければロールバック不要。

破壊的 DB 変更をロールバックする場合は、対応する down migration を書いて `supabase db push` するのが基本です。本プロジェクトはデータを永続保持しないため、多くの場合は `DROP TABLE ... CASCADE` + 再プロビジョニングでも実害がないことを覚えておいてください。

---

## 9. コスト見通し

| 項目 | 無料枠 | 部会 1 回の想定消費 |
| --- | --- | --- |
| Vercel Hobby | 帯域 100 GB/月、関数実行 100 GB-Hr/月 | 数 GB 程度 |
| Supabase Free | DB 500 MB、Storage 1 GB、同時接続 200 | 数十 MB、数百 MB、100 |

月数回の利用なら無料枠を突破することはほぼありません。突破が見えたら `dock/07_infrastructure.md` スケーリング戦略節を参照。

---

## 10. セキュリティチェック

- Supabase API キーは Vercel Env Vars にのみ保存（GitHub には残さない）
- `SUPABASE_SERVICE_ROLE_KEY` はサーバ側コードでしか参照しない（`src/lib/supabase/admin.ts` のみ）
- `ADMIN_TOKEN_PEPPER` / `OVERLAY_KEY_SECRET` は別値にし、定期的にローテーション（年 1 回程度）
- Vercel の Deploy Protection を有効にすると preview URL を社内に限定できる（任意）

---

## 付録 A: 環境変数サマリ

| Name | Scope | 必須 | 例 |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client+Server | Yes | `https://xxxx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client+Server | Yes | `eyJhbGciOi...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Yes | `eyJhbGciOi...` |
| `ADMIN_TOKEN_PEPPER` | Server only | Yes | `a1b2c3...`（64hex） |
| `OVERLAY_KEY_SECRET` | Server only | Yes | `d4e5f6...`（64hex） |
| `NEXT_PUBLIC_APP_URL` | Client+Server | Yes | `https://bukai.example.com` |

## 付録 B: よくあるエラー

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| ビルドが `Type error` で止まる | 型エラー | `npm run typecheck` をローカルで実行し修正 |
| セッション作成で 500 | `ADMIN_TOKEN_PEPPER` 未設定 or Supabase 接続失敗 | Env Vars 再確認 → Redeploy |
| 聴衆画面で資料が更新されない | Realtime publication 未設定 | 1.4 節の手順を再実行 |
| オーバーレイが 403 | 署名 key 不正 | パネルから overlay URL を取り直す |
| 画像アップロードが失敗 | Storage バケット設定不足 | 1.5 節で `materials` バケット public を確認 |
| QR で開いたドメインが違う | `NEXT_PUBLIC_APP_URL` が古い | Env Vars 更新 → Redeploy |
