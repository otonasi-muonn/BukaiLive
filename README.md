# BukaiLive

`dock/` の設計資料を実装へ落とし込んだ、部会ライブ配信向け Web アプリです。  
配信者はセッションを作成し、聴衆はスマホで資料閲覧・コメント投稿、OBS は透過オーバーレイを表示します。

## MVP 機能

- セッション作成（admin token を HttpOnly Cookie で配布）
- 配信者パネル（資料配布、コメント削除、QR/URL共有、セッション終了）
- 聴衆画面（表示名入力、資料閲覧、コメント投稿）
- OBS オーバーレイ（署名付き key 必須）
- セッション終了時のデータ破棄（DB + Storage）

## 技術構成

- Next.js 15 (App Router) + TypeScript
- Supabase (Postgres / Realtime / Storage)
- Tailwind CSS

## コード方針

- SOLID: 機能ごとに責務を分離（`src/features/*`）
- KISS/YAGNI: MVPで必要な最小機能のみ実装
- DRY: 型・ユーティリティは `src/lib` と `src/types` に集約
- 最小驚き: API/URLは `dock` の設計どおりに統一
- 明示的依存: 環境変数と型を明示し、暗黙依存を避ける

## セットアップ

1. 依存関係インストール

```bash
npm install
```

2. 環境変数準備

`.env.example` を `.env.local` にコピーし、値を設定:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_TOKEN_PEPPER=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

3. Supabase マイグレーション適用

```bash
supabase db push
```

## 実行コマンド

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
```

`next lint` は Next.js 16 で削除予定のため、本プロジェクトは ESLint CLI (`eslint.config.mjs`) を使用します。

## 画面 / URL

- `/` : ランディング（セッション作成）
- `/admin/{sessionId}/panel` : 配信者パネル（Cookie 検証必須）
- `/admin/{sessionId}/overlay?key=...` : OBS オーバーレイ
- `/s/{sessionId}` : 聴衆画面

## API

- `POST /api/sessions` : セッション作成
- `DELETE /api/sessions/{id}` : セッション終了
- `POST /api/sessions/{id}/materials/upload-url` : 画像アップロード用 signed URL 発行
- `POST /api/sessions/{id}/materials` : 資料配布
- `POST /api/sessions/{id}/comments` : コメント投稿
- `DELETE /api/comments/{id}?sessionId=...` : コメント削除

## ディレクトリ概要

```text
src/
  app/                       # 画面とAPI
  features/                  # session/material/comment等の機能単位コード
  lib/                       # 共通ユーティリティ（supabase, auth, validation）
supabase/
  migrations/                # DBスキーマ
dock/
  10_runbook.md              # 当日運用手順
  11_operations_checklist.md # 運用チェックリスト
  12_maintenance.md          # 保守ガイド
```

## 既知の運用上の注意

- `dock/` 設計どおり、セッションデータは永続保持しません。
- 管理操作はセッション作成端末の Cookie に依存します。
- 本実行環境では `pwsh` 不在のため、CLI から lint/build 実行が失敗する場合があります。
- Next.js は `15.5.15` 以上を維持し、脆弱性パッチラインを継続利用してください。

