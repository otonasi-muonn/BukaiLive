# 📁 ディレクトリ構成

---

# 0️⃣ 設計前提

| 項目      | 内容                                                                |
| ------- | ----------------------------------------------------------------- |
| リポジトリ構成 | **Polyrepo**（単一 Next.js アプリのみ・モノレポ不要）                            |
| アーキテクチャ | Next.js App Router + Feature ベース                                  |
| デプロイ単位  | 単一サービス（Vercel に Next.js 1 つ + Supabase 1 プロジェクト）                |
| 言語      | TypeScript                                                        |
| MVP 方針  | 最小限のディレクトリで開始・必要に応じて分割                                          |

---

# 1️⃣ 全体構成

```text
bukai-live/
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── page.tsx               # S-01 ランディング
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── s/
│   │   │   └── [sessionId]/
│   │   │       ├── page.tsx       # S-04 聴衆スマホ画面
│   │   │       └── layout.tsx
│   │   ├── admin/
│   │   │   └── [sessionId]/
│   │   │       ├── panel/
│   │   │       │   └── page.tsx   # S-02 操作パネル
│   │   │       └── overlay/
│   │   │           └── page.tsx   # S-03 コメントオーバーレイ
│   │   └── api/
│   │       ├── sessions/
│   │       │   ├── route.ts                  # POST /api/sessions
│   │       │   └── [id]/
│   │       │       ├── route.ts              # DELETE /api/sessions/{id}
│   │       │       └── materials/route.ts    # POST 資料配布
│   │       └── comments/
│   │           └── [id]/route.ts             # DELETE コメント削除
│   ├── features/                  # 機能単位モジュール
│   │   ├── session/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── api.ts
│   │   │   └── types.ts
│   │   ├── material/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── api.ts
│   │   ├── comment/
│   │   │   ├── components/
│   │   │   │   ├── CommentList.tsx
│   │   │   │   ├── CommentInput.tsx
│   │   │   │   └── OverlayChat.tsx
│   │   │   ├── hooks/
│   │   │   │   └── useRealtimeComments.ts
│   │   │   └── api.ts
│   │   ├── overlay/
│   │   │   └── components/
│   │   ├── panel/
│   │   │   └── components/
│   │   │       ├── MaterialComposer.tsx
│   │   │       ├── CommentModerator.tsx
│   │   │       └── QrPanel.tsx
│   │   └── audience/
│   │       └── components/
│   │           ├── DisplayNameModal.tsx
│   │           └── MaterialViewer.tsx
│   ├── components/                # 横断的に使う UI（shadcn/ui 含む）
│   │   ├── ui/                    # shadcn/ui コンポーネント
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── ...
│   │   └── shared/
│   │       └── ErrorBoundary.tsx
│   ├── lib/                       # 横断ヘルパー
│   │   ├── supabase/
│   │   │   ├── client.ts          # Browser Client
│   │   │   ├── server.ts          # Server Client (Service Role)
│   │   │   └── types.ts           # 自動生成された DB 型
│   │   ├── qr.ts                  # QR コード生成
│   │   ├── token.ts               # admin token 生成・検証
│   │   └── rate-limit.ts          # レート制限
│   └── types/                     # グローバル型定義
│       └── index.ts
├── supabase/
│   ├── migrations/                # SQL マイグレーション
│   │   └── 20260423120000_init.sql
│   ├── functions/                 # Edge Functions
│   │   ├── cleanup-expired/
│   │   └── rate-limit-comment/
│   └── config.toml
├── public/                        # 静的アセット
│   └── favicon.ico
├── docs/                          # 設計ドキュメント（本リポジトリ）
│   ├── 00_designdoc.md
│   ├── 01_feature-list.md
│   └── ...
├── .env.local                     # 環境変数（git 除外）
├── .env.example                   # 環境変数テンプレート
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

# 2️⃣ 主要ディレクトリの役割

| ディレクトリ              | 役割                                                                       |
| ------------------- | ------------------------------------------------------------------------ |
| `src/app/`          | Next.js App Router のページとレイアウト・API Route                                 |
| `src/features/`     | ドメイン単位のコンポーネント・hook・API ラッパー（**コードの主戦場**）                              |
| `src/components/ui/` | shadcn/ui で生成した汎用 UI 部品                                                |
| `src/lib/`          | Supabase クライアント・ユーティリティ・横断ヘルパー                                          |
| `supabase/`         | DB スキーマ・Edge Function（Supabase CLI 管理）                                  |
| `docs/`             | 本ドキュメント類                                                                |

---

# 3️⃣ Feature ベース構成の方針

各 feature は以下の構成を踏襲する：

```text
features/{domain}/
├── components/      # この feature 専用の UI
├── hooks/           # この feature 専用の React Hook
├── api.ts           # Supabase へのアクセス関数
└── types.ts         # この feature 内の型定義
```

> 横断的なコンポーネントだけ `src/components/` に置く。「複数 feature で使う」が判断基準。

---

# 4️⃣ ファイル命名規則

| 対象            | 規則                  | 例                                |
| ------------- | ------------------- | -------------------------------- |
| React コンポーネント | PascalCase          | `MaterialComposer.tsx`           |
| hook          | camelCase + `use` 接頭 | `useRealtimeComments.ts`         |
| ユーティリティ       | camelCase           | `qr.ts`, `token.ts`              |
| 型             | PascalCase          | `Session`, `Material`, `Comment` |
| マイグレーション      | timestamp + snake   | `20260423120000_init.sql`        |

---

# 5️⃣ 環境変数

```text
# .env.example
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...      # サーバーサイドのみ
ADMIN_TOKEN_PEPPER=random-secret-here  # admin token ハッシュの pepper
NEXT_PUBLIC_APP_URL=https://bukai.vercel.app
```

---

# 6️⃣ テスト構成（Phase 1 以降）

```text
tests/
├── unit/             # Vitest による hook / util テスト
│   └── token.test.ts
└── e2e/              # Playwright によるシナリオテスト
    └── session-flow.spec.ts
```

> MVP 段階では手動 QA のみ。本番投入後に追加。

---

# 7️⃣ 採用しないもの

| テンプレート項目                  | 不採用理由                                  |
| ------------------------- | -------------------------------------- |
| Monorepo（apps/ packages/） | 単一アプリのため不要                            |
| Clean Architecture / DDD  | この規模では Feature ベースで十分                  |
| マイクロサービス分割                | アプリ実体が 1 つ                            |
| `infra/terraform/`        | IaC 不要（Vercel / Supabase 管理画面で完結）      |
| `embeddings/` / `rag/`    | AI / Vector DB スコープ外                  |
