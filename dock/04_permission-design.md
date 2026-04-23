# 🔐 権限設計

> **本プロジェクトは認証なし運用のため、テンプレートの RBAC / ABAC / Hybrid モデルは採用しない。**
> 配信者と聴衆の 2 区分を **capability-based**（能力ベース：admin token を持っているかどうか）で識別する最小モデルを採用する。

---

# 0️⃣ 設計前提

| 項目      | 内容                                                             |
| ------- | -------------------------------------------------------------- |
| 権限モデル   | **capability-based**（admin token の有無で配信者 / 聴衆を判定）             |
| マルチテナント | なし                                                             |
| 認証方式    | なし（ユーザーアカウントを作らない）                                            |
| スコープ単位  | セッション単位（session_id）                                            |
| MVP 方針  | 「セッション作成者だけが操作パネルを使える」が成立すれば十分                                |

---

# 1️⃣ 用語定義

| 用語              | 意味                                                                         |
| --------------- | -------------------------------------------------------------------------- |
| Session         | 1 回の部会に対応する動的リソース。作成時に `session_id` と `admin_token` を発行                  |
| admin token     | セッション作成時に発行されるランダム文字列（128bit）。HttpOnly Cookie に保存                       |
| Audience        | URL を知っているだけで参加できる聴衆。クッキーは持たない                                            |
| Display name    | 聴衆が初回参加時に自由入力する表示名。クライアント localStorage 保存・サーバーは保持しない                    |

---

# 2️⃣ 役割（2 つのみ）

| 役割        | 識別方法                                            | できること                                                                  |
| --------- | ----------------------------------------------- | ---------------------------------------------------------------------- |
| **配信者**   | HttpOnly Cookie の admin token がそのセッションに紐づくか検証 | セッション作成・終了、資料配布、コメント削除、セッション内全操作                                       |
| **聴衆**    | session_id を含む URL にアクセスしているだけ                 | 資料閲覧、コメント投稿、リアクション送信                                                   |

> **匿名性の注意**：聴衆は表示名を自由に決められるため、なりすましは原理的に防げない。配信者がモデレーションで対応する。

---

# 3️⃣ 権限判定ロジック

```pseudo
function authorize(action, session_id, request):
    # 1. セッション存在確認
    if not session_exists(session_id):
        return 404 NotFound

    # 2. 聴衆操作（誰でも可）
    if action in [READ_MATERIAL, POST_COMMENT, ADD_REACTION]:
        return ALLOW

    # 3. 配信者操作（admin token 必須）
    if action in [PUSH_MATERIAL, DELETE_COMMENT, END_SESSION]:
        token = request.cookies["admin_token"]
        if token == sessions.admin_token_hash[session_id]:
            return ALLOW
        else:
            return 403 Forbidden

    return 403 Forbidden
```

---

# 4️⃣ アクション一覧と必要権限

| アクション               | 配信者 | 聴衆 | 備考                                                |
| ------------------- | --- | -- | ------------------------------------------------- |
| セッション作成             | ✅   | ✅  | 誰でも作成可能（作成者がそのセッションの配信者になる）                       |
| セッション終了             | ✅   | ❌  | admin token 必須                                    |
| 資料配布（テキスト/画像）       | ✅   | ❌  | admin token 必須                                    |
| 配布履歴閲覧（操作パネル）       | ✅   | ❌  |                                                   |
| 現在の資料閲覧（聴衆画面）       | ✅   | ✅  |                                                   |
| コメント投稿              | ✅   | ✅  | レート制限（1 件/秒/IP）                                  |
| コメント削除              | ✅   | ❌  | admin token 必須                                    |
| リアクション送信            | ✅   | ✅  |                                                   |
| 接続人数表示              | ✅   | ❌  | 配信者のみダッシュボードに表示                                  |

---

# 5️⃣ admin token のライフサイクル

```mermaid
flowchart LR
    Create["POST /api/sessions"]
    Issue["32byte ランダム生成<br/>+ ハッシュを DB 保存"]
    Cookie["HttpOnly Cookie 発行<br/>(SameSite=Strict, Secure)"]
    Use["以後の admin API でクッキー検証"]
    End["DELETE /api/sessions/{id}"]
    Destroy["セッション削除 → トークン失効"]

    Create --> Issue --> Cookie --> Use --> End --> Destroy
```

- **Cookie 設定**：`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/admin/{session_id}`
- **DB 保存**：トークンは Argon2 ハッシュで保存（生のトークンは Cookie のみに存在）
- **有効期限**：セッション終了時 or 24 時間後（自動 cleanup）

---

# 6️⃣ オーバーレイ URL の保護

オーバーレイ URL（`/admin/{session_id}/overlay`）は OBS のブラウザソースから読み込まれるため Cookie が送られない。代わりに **URL パラメータに署名付きキー**を付与する。

```text
/admin/{session_id}/overlay?key={short_signed_token}
```

- `short_signed_token` は admin token から派生した HMAC（読み取り専用権限）
- 漏洩しても閲覧のみ可能（コメント削除等の書き込みはできない）

---

# 7️⃣ レート制限

| 対象          | 制限                  | 実装                            |
| ----------- | ------------------- | ----------------------------- |
| コメント投稿      | 1 件 / 秒 / IP       | Supabase Edge Function でチェック |
| 資料配布        | 制限なし（配信者のみ）        | -                             |
| セッション作成     | 5 件 / 時間 / IP      | スパム対策                        |

---

# 8️⃣ フロントエンド制御

| パターン  | 用途                               |
| ----- | -------------------------------- |
| 非表示   | 聴衆画面に削除ボタンを出さない                |
| 無効化   | ネットワーク断時に投稿ボタンを `disabled`     |
| 警告    | レート制限超過時に「送りすぎです」トースト           |

> **最終判定は必ずサーバー側で実行**（Edge Function / Route Handler）。フロントの制御は UX 用途のみ。

---

# 9️⃣ ログ（権限関連）

権限関連のログは原則記録しない（個人を識別する情報がないため）。例外は以下のみ。

| イベント               | 記録内容                            | 保持期間 |
| ------------------ | ------------------------------- | ---- |
| admin token 検証失敗   | 時刻・session_id・IP（匿名化）           | 7 日  |
| レート制限発動            | 時刻・session_id・IP（匿名化）           | 7 日  |

詳細は `08_logging.md` 参照。

---

# 🔟 採用しない理由まとめ

| テンプレート項目              | 不採用理由                                  |
| --------------------- | -------------------------------------- |
| RBAC（ロール階層）           | 役割が「配信者」「聴衆」の 2 つだけなので階層不要              |
| ABAC（属性ベースポリシー）       | 動的ポリシーが必要な場面がない                       |
| マルチテナント境界             | 1 セッションが 1 テナントに相当・SQL の WHERE 句で十分 |
| 監査ログ（audit_logs テーブル） | 永続化しないため監査対象がない                       |
| Identity Provider 分離  | 認証なし運用                                |
