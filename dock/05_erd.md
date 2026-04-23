# 🗄️ DB 設計

> **本プロジェクトはセッション終了時に全データを破棄する揮発的設計。**
> 監査ログ・マルチテナント・Vector DB・RAG はスコープ外のためテンプレートから削除。

---

# 0️⃣ 設計観点

| 項目        | 内容                                             |
| --------- | ---------------------------------------------- |
| DBMS      | PostgreSQL（Supabase 提供）                       |
| 権限モデル     | capability-based（admin token のハッシュを sessions に保持） |
| ID 戦略     | UUID v4（Supabase デフォルト）                       |
| 論理削除      | なし（物理削除のみ・セッション終了時に CASCADE で全消去）            |
| 監査ログ      | なし                                             |
| Realtime  | comments / sessions の変更をクライアント購読              |

---

# 1️⃣ テーブル一覧

| ドメイン  | テーブル名      | 役割                          | Phase | 備考                |
| ----- | ---------- | --------------------------- | ----- | ----------------- |
| セッション | sessions   | 部会セッション本体・admin token ハッシュ保持 | P0    |                   |
| 資料    | materials  | 配布された資料（テキスト / 画像）          | P0    |                   |
| コメント  | comments   | 聴衆からのコメント                  | P0    | Realtime 購読対象     |
| 反応    | reactions  | リアクション（👏 等）の集計             | P1    | カウンタ更新型           |

---

# 2️⃣ ERD

```mermaid
erDiagram

    sessions {
        uuid id PK
        text title
        text admin_token_hash
        uuid current_material_id FK
        boolean is_active
        timestamptz created_at
        timestamptz expires_at
    }

    materials {
        uuid id PK
        uuid session_id FK
        text type "text|image"
        text title
        text body
        text image_path
        int display_order
        timestamptz created_at
    }

    comments {
        uuid id PK
        uuid session_id FK
        uuid material_id FK
        text display_name
        text body
        timestamptz created_at
    }

    reactions {
        uuid id PK
        uuid session_id FK
        text reaction_type "clap|sparkle|party"
        int count
        timestamptz updated_at
    }

    sessions ||--o{ materials : "配布"
    sessions ||--o{ comments  : "投稿先"
    sessions ||--o{ reactions : "集計"
    materials ||--o{ comments : "対象"
```

> **CASCADE 設定**：すべての子テーブルは `ON DELETE CASCADE` で `sessions.id` を参照。`DELETE FROM sessions WHERE id = ?` 1 文で全関連データが消える。

---

# 3️⃣ カラム定義

## sessions

| カラム                  | 型             | 制約                     | 説明                                |
| -------------------- | ------------- | ---------------------- | --------------------------------- |
| id                   | UUID          | PK / DEFAULT gen_random_uuid() |                                   |
| title                | TEXT          | NOT NULL               | 部会名（例: "2026年4月第3週部会"）            |
| admin_token_hash     | TEXT          | NOT NULL               | Argon2 ハッシュ（admin token 検証用）     |
| current_material_id  | UUID          | FK → materials(id) NULL | 現在配布中の資料                          |
| is_active            | BOOLEAN       | NOT NULL DEFAULT true  | false でセッション終了扱い                  |
| created_at           | TIMESTAMPTZ   | NOT NULL DEFAULT now() |                                   |
| expires_at           | TIMESTAMPTZ   | NOT NULL               | 24 時間後・自動 cleanup 対象              |

**インデックス**: `id` (PK), `expires_at` (cleanup 用)

---

## materials

| カラム          | 型             | 制約                                          | 説明                          |
| ------------ | ------------- | ------------------------------------------- | --------------------------- |
| id           | UUID          | PK / DEFAULT gen_random_uuid()              |                             |
| session_id   | UUID          | FK → sessions(id) ON DELETE CASCADE NOT NULL |                             |
| type         | TEXT          | NOT NULL CHECK (type IN ('text','image'))   |                             |
| title        | TEXT          | NULL                                        | 資料タイトル                      |
| body         | TEXT          | NULL                                        | type='text' 時の本文 / 'image' 時のキャプション |
| image_path   | TEXT          | NULL                                        | type='image' 時の Supabase Storage パス |
| display_order | INT          | NOT NULL DEFAULT 0                          | 配布順                         |
| created_at   | TIMESTAMPTZ   | NOT NULL DEFAULT now()                      |                             |

**インデックス**: `id` (PK), `(session_id, display_order)` (履歴表示用)

**制約**:
- `type='text'` のとき `body IS NOT NULL`
- `type='image'` のとき `image_path IS NOT NULL`

---

## comments

| カラム          | 型             | 制約                                            | 説明                  |
| ------------ | ------------- | --------------------------------------------- | ------------------- |
| id           | UUID          | PK / DEFAULT gen_random_uuid()                |                     |
| session_id   | UUID          | FK → sessions(id) ON DELETE CASCADE NOT NULL  |                     |
| material_id  | UUID          | FK → materials(id) ON DELETE SET NULL         | 紐づく資料（任意）           |
| display_name | TEXT          | NOT NULL CHECK (length(display_name) <= 30)   | 表示名（自由入力）          |
| body         | TEXT          | NOT NULL CHECK (length(body) BETWEEN 1 AND 200) | コメント本文              |
| created_at   | TIMESTAMPTZ   | NOT NULL DEFAULT now()                        |                     |

**インデックス**: `id` (PK), `(session_id, created_at DESC)` (新着順取得)

**Realtime**: このテーブルの INSERT / DELETE をクライアントが購読する。

---

## reactions（Phase 1）

| カラム            | 型             | 制約                                                                | 説明                 |
| -------------- | ------------- | ----------------------------------------------------------------- | ------------------ |
| id             | UUID          | PK / DEFAULT gen_random_uuid()                                    |                    |
| session_id     | UUID          | FK → sessions(id) ON DELETE CASCADE NOT NULL                      |                    |
| reaction_type  | TEXT          | NOT NULL CHECK (reaction_type IN ('clap','sparkle','party','heart')) |                    |
| count          | INT           | NOT NULL DEFAULT 0                                                | 累計回数               |
| updated_at     | TIMESTAMPTZ   | NOT NULL DEFAULT now()                                            |                    |

**ユニーク制約**: `(session_id, reaction_type)` で 1 セッション 1 種類 1 行

**運用**: 聴衆がボタン押下 → `UPDATE reactions SET count = count + 1` → Realtime でアニメーション再生

---

# 4️⃣ Row Level Security (RLS)

Supabase の RLS を使い、クライアントから直接 DB アクセスする際の安全性を担保する。

| テーブル      | SELECT                          | INSERT                       | UPDATE / DELETE                   |
| --------- | ------------------------------- | ---------------------------- | --------------------------------- |
| sessions  | session_id を知っていれば可             | 拒否（API 経由のみ）                | 拒否（admin API 経由のみ）                |
| materials | session_id を知っていれば可             | 拒否（admin API 経由のみ）          | 拒否（admin API 経由のみ）                |
| comments  | session_id を知っていれば可             | session_id を知っていれば可（レート制限あり） | DELETE は admin API のみ・UPDATE は禁止 |
| reactions | session_id を知っていれば可             | 拒否（API 経由のみ）                | INCREMENT のみ（Edge Function 経由）   |

> 配信者操作（admin API）は Service Role Key を使うサーバーサイドからのみ呼ばれるので RLS をバイパス。

---

# 5️⃣ クリーンアップ戦略

```sql
-- 期限切れセッションを 1 時間ごとに削除（pg_cron + Supabase Edge Function）
DELETE FROM sessions WHERE expires_at < now();
-- CASCADE で materials / comments / reactions も自動削除
-- Storage 内の画像ファイルは Edge Function で別途削除
```

---

# 6️⃣ マイグレーション運用

- Supabase CLI のマイグレーションファイル（`supabase/migrations/`）で git 管理
- 命名: `YYYYMMDDHHMMSS_description.sql`
- 例: `20260423120000_create_sessions.sql`

---

# 7️⃣ 採用しないもの

| テンプレート項目          | 不採用理由                                |
| ----------------- | ------------------------------------ |
| users テーブル        | 認証なし                                 |
| roles / user_roles | 役割が 2 つだけ（capability-based で十分）      |
| groups / group_members | 組織概念なし                              |
| logs / audit_logs | 監査対象なし（永続化しないため）                    |
| custom_attributes | 拡張属性が必要な場面なし                        |
| notifications     | 通知機能スコープ外                           |
| Vector DB / embeddings | AI / 類似検索スコープ外                      |
