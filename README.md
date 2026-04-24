# BukaiLive

部会・勉強会向けのライブ配信コンパニオン Web アプリ。配信者が作成したセッションに、聴衆は QR で入って資料を受け取りコメントを投げ、OBS は透過オーバーレイに寄せられたコメントを流す。認証なしで 10 秒で全員の手元に資料が届くことを最優先に設計している。

詳細な設計意図・画面仕様・ERD・権限設計・運用手順は `dock/00`〜`dock/12` を参照してください。この README はあくまで「開発者が迷わず build / deploy するための入口」という位置付けです。

---

## 画面と URL

| URL | 役割 | 認可 |
| --- | --- | --- |
| `/` | ランディング。セッション作成 | 誰でも |
| `/admin/{sessionId}/panel` | 配信者パネル。資料配布 / コメント削除 / QR 共有 / セッション終了 | 作成端末の admin Cookie のみ |
| `/admin/{sessionId}/overlay?key=...` | OBS Browser Source 用透過オーバーレイ | 署名付き key のみ |
| `/s/{sessionId}` | 聴衆画面。資料閲覧とコメント投稿 | 誰でも（表示名入力のみ） |

API は `POST /api/sessions`、`DELETE /api/sessions/{id}`、`POST /api/sessions/{id}/materials`、`POST /api/sessions/{id}/materials/upload-url`、`POST /api/sessions/{id}/comments`、`DELETE /api/comments/{id}?sessionId=...` の 6 本。

---

## 技術スタック

Next.js 15 (App Router, Server Components, Route Handlers) + TypeScript strict、Supabase (Postgres + Realtime + Storage)、Tailwind CSS。認証は capability-based（admin token を HttpOnly Cookie、overlay は HMAC-SHA256 の signed key）。詳細は `dock/02_tech-stack.md` / `dock/04_permission-design.md`。

---

## 前提環境

Node.js 20 LTS 以上、npm 10 以上。Supabase CLI（`npm i -g supabase` もしくは [公式インストール手順](https://supabase.com/docs/guides/cli) の任意の方法）。Git。OBS Studio（本番配信時のみ）。

本番運用の前提は Vercel アカウントと Supabase アカウントを各 1 つずつ。どちらも無料枠で部会 1 回分（同時接続 100 前後）は完全に賄えます（`dock/07_infrastructure.md` に根拠あり）。

---

## ローカル起動（開発者向け）

### 1. 依存インストール

```bash
npm install
```

### 2. Supabase プロジェクトの作成とマイグレーション

[Supabase](https://supabase.com) で空の Project を作る。Project Settings → API から以下の 3 値を控えます。

- Project URL（`https://xxxx.supabase.co`）
- `anon` public key
- `service_role` secret key（**絶対にブラウザに出さない**）

```bash
# ローカル環境を Supabase プロジェクトに紐付け
supabase link --project-ref <YOUR_PROJECT_REF>

# supabase/migrations 配下の SQL を本番 DB に適用
supabase db push
```

ブラウザで Supabase Dashboard → Database → Replication → **`supabase_realtime` publication** に `comments`, `sessions`, `materials` の 3 テーブルが含まれていることを確認してください（マイグレーションで自動追加していますが、念のため目視確認）。

Storage は Dashboard → Storage から `materials` バケットが public で作られていることも確認。

### 3. 環境変数

ルート直下に `.env.local` を作成（`.env.example` があればコピー）：

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...

# セキュリティ（48 文字以上の乱数文字列を推奨）
ADMIN_TOKEN_PEPPER=<openssl rand -hex 32>
OVERLAY_KEY_SECRET=<openssl rand -hex 32>

# 配布ドメイン（ローカルは localhost、本番は Vercel の URL）
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_APP_URL` は QR コードと overlay URL 生成の基点になります。本番デプロイ時は必ず https の正式ドメインに書き換えてください。

### 4. 開発サーバ

```bash
npm run dev       # localhost:3000 で起動
npm run build     # 型検査 + Lint + ビルド
npm run start     # ビルド成果物での実行
npm run typecheck # tsc --noEmit のみ
npm run lint      # ESLint
```

---

## 本番デプロイ（Vercel + Supabase）

Vercel に main ブランチを繋ぐだけの構成で、CI も Vercel 側で完結します。手順の詳細は `dock/13_deployment.md` に分離しました。超要約：

1. GitHub にリポジトリを push
2. Vercel で Project を New → GitHub リポジトリを選択
3. Environment Variables に上の 6 つを登録（`NEXT_PUBLIC_APP_URL` は Vercel が発行するドメインに書き換え）
4. Deploy
5. Custom Domain を張るなら Vercel の Domains 設定から追加し、`NEXT_PUBLIC_APP_URL` も追従

Supabase 側は 1 回 `supabase db push` して migration を反映するだけ。`ADMIN_TOKEN_PEPPER` / `OVERLAY_KEY_SECRET` はリポジトリに残さず Vercel の Environment Variables に直接入れてください。

---

## ディレクトリ構成

```
src/
  app/                       画面（App Router）と API Route Handlers
    admin/[sessionId]/panel/     配信者パネル
    admin/[sessionId]/overlay/   OBS 透過オーバーレイ
    s/[sessionId]/               聴衆画面
    api/sessions/...             REST API
  features/                  機能単位の UI / hooks / server-side API
    session/  material/  comment/  panel/  audience/  overlay/  auth/
  lib/                       共通ユーティリティ
    supabase/     ブラウザ/サーバ/admin クライアント
    crypto.ts     overlay key 署名・検証
    cookies.ts    admin token 発行・検証
    rate-limit.ts DB ベースのレート制限
    validation.ts Zod スキーマ
    constants.ts  上限値定義
  types/                     DB 行型の宣言
supabase/
  migrations/                DDL・RLS・Realtime publication
dock/
  00 〜 13                    設計 / 運用 / デプロイ資料
```

---

## 運用・保守

当日の運用は `dock/10_runbook.md`、チェックリストは `dock/11_operations_checklist.md`、コード側の保守方針は `dock/12_maintenance.md` を参照。

---

## 設計上の重要な前提

- セッションデータは永続保持しない。セッション終了または作成から 24 時間で `cleanup_expired_sessions()` により全削除（DB + Storage）。
- 管理操作（資料配布・コメント削除・セッション終了）は**セッションを作成したブラウザ端末でしかできない**。別端末からの操作は仕様上未対応。
- OBS オーバーレイの URL は HMAC 署名付き key が必要。URL が漏れた場合はセッションを作り直して key を無効化してください。
- Next.js は `15.5.x` 系を前提に書かれています。16 へ上げるときは `next lint` 廃止や App Router の API 変更に追従してください。

---

## ライセンス・内部ツール方針

社内・サークル内利用を想定した内部ツール。公開 OSS として配布する想定はありません。
