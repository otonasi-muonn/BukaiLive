# 📘 ログ設計

> **本プロジェクトはサークル内ツールであり、認証なし・永続化なしの設計のため、本格的なログ集約基盤は不要。**
> Vercel と Supabase が提供する標準ログのみを利用し、テンプレートにある SIEM / Centralized Logging / 異常検知 AI 等は採用しない。
> 個人を識別できる情報を持たないため監査ログも不要。

---

# 0️⃣ 設計前提

| 項目     | 内容                                       |
| ------ | ---------------------------------------- |
| 対象システム | Web アプリ（Next.js）+ Supabase Edge Function |
| ログ方式   | 構造化ログ（JSON）を Edge Function 内のみ採用       |
| 集約方式   | Vercel Logs / Supabase Logs（標準・別基盤なし）   |
| 保持期間   | Vercel: 1 時間（Hobby）／ Supabase: 1 日       |
| 個人情報   | そもそも収集しない                                |

---

# 1️⃣ ログ分類

| 種別                 | 目的                | 出力先                | 採用       |
| ------------------ | ----------------- | ------------------ | -------- |
| Application Log    | デバッグ・障害解析         | Vercel Logs        | ✅ 採用    |
| Access Log         | リクエスト追跡           | Vercel Logs（自動）   | ✅ 自動取得  |
| Audit Log          | セキュリティ監査          | -                  | ❌ 不採用    |
| Security Log       | 異常検知              | Supabase Logs（最小） | △ 一部採用  |
| Business Log       | KPI 分析            | -                  | ❌ 不採用    |
| Infrastructure Log | リソース監視            | Vercel / Supabase  | ✅ 自動取得  |

---

# 2️⃣ ログレベル定義

| レベル   | 用途              | 本番で出力 |
| ----- | --------------- | ----- |
| DEBUG | 開発時の詳細情報        | ❌     |
| INFO  | 主要な操作（セッション作成等） | ✅     |
| WARN  | 想定内の異常（レート制限等） | ✅     |
| ERROR | 処理失敗            | ✅     |
| FATAL | サービス停止級         | ✅     |

---

# 3️⃣ 構造化ログフォーマット（Edge Function のみ）

```json
{
  "timestamp": "2026-04-23T10:00:00Z",
  "level": "WARN",
  "service": "rate-limit-comment",
  "session_id": "abc-123",
  "action": "comment.post",
  "result": "rate_limited",
  "metadata": {
    "ip_hash": "sha256:xxxx"
  }
}
```

---

# 4️⃣ 必須フィールド

| フィールド      | 理由                              |
| ---------- | ------------------------------- |
| timestamp  | 時系列追跡                          |
| level      | 重要度                            |
| service    | どの Edge Function か             |
| session_id | どのセッションでの発生か                  |
| action     | 操作識別（例: `comment.post`）        |

> **user_id / tenant_id / trace_id は採用しない**（ユーザー概念がない・1 セッションで完結する処理のみ）。

---

# 5️⃣ Application Log

### 出力対象

- セッション作成 / 終了
- 資料配布
- コメント削除
- Edge Function 内のエラー

### 出力例

```json
{
  "level": "ERROR",
  "service": "api-sessions",
  "session_id": "abc-123",
  "action": "session.create",
  "message": "Failed to insert session row",
  "error_code": "DB_INSERT_FAILED"
}
```

---

# 6️⃣ Access Log

Vercel が自動で記録するため、別途実装不要。記録される内容：

```json
{
  "timestamp": "...",
  "method": "POST",
  "path": "/api/sessions",
  "status": 200,
  "duration_ms": 120,
  "region": "hnd1",
  "user_agent": "..."
}
```

> Vercel Dashboard で閲覧。1 時間以上保持したい場合は Pro プランか Logflare 等の外部連携が必要だが、本プロジェクトでは不要。

---

# 7️⃣ Audit Log

> **本プロジェクトでは採用しない。**
>
> 理由：認証なし運用のため、who（操作主体）を識別できず監査ログとして成立しない。
> セッション削除等の重要操作も「admin token を持つ匿名ユーザー」が実行するため記録の意味が薄い。

---

# 8️⃣ セキュリティログ（最小）

Supabase Edge Function 内で以下のみ記録する。

| イベント            | 記録内容                                    | 保持期間     |
| --------------- | --------------------------------------- | -------- |
| admin token 検証失敗 | timestamp, session_id, ip_hash         | 7 日      |
| レート制限発動         | timestamp, session_id, ip_hash, action | 7 日      |

> `ip` は **SHA-256 でハッシュ化**して保存（`ip_hash`）。生 IP は記録しない。

---

# 9️⃣ 分散トレーシング

> **本プロジェクトでは採用しない。**
>
> 理由：マイクロサービス分割していない（Next.js 1 つ + Supabase）ため trace_id を引き継ぐ場面がない。

---

# 🔟 ログ保存構成

```mermaid
flowchart LR
    NEXT["Next.js<br/>(Vercel Function)"]
    EDGE_FN["Supabase<br/>Edge Function"]
    VERCEL_LOG["Vercel Logs<br/>(1時間保持)"]
    SUPABASE_LOG["Supabase Logs<br/>(1日保持)"]
    DASH["Dashboard<br/>(問題時に手動確認)"]

    NEXT --> VERCEL_LOG
    EDGE_FN --> SUPABASE_LOG
    VERCEL_LOG --> DASH
    SUPABASE_LOG --> DASH
```

---

# 11️⃣ 保持ポリシー

| 種類                | 保持期間  | 場所                |
| ----------------- | ----- | ----------------- |
| Vercel Access Log | 1 時間  | Vercel（標準）        |
| Vercel Function Log | 1 時間 | Vercel（標準）        |
| Supabase Logs     | 1 日   | Supabase（Free 標準） |
| セキュリティイベント        | 7 日   | Supabase 内テーブル    |

> 部会は週 1 回開催想定なので、トラブル時に部会直後にチェックすれば十分。

---

# 12️⃣ マスキングポリシー

| 対象             | 方針                       |
| -------------- | ------------------------ |
| パスワード          | -（そもそも扱わない）             |
| トークン           | admin token はログ出力禁止     |
| メール            | -（そもそも扱わない）             |
| IP             | SHA-256 でハッシュ化して保存       |
| 表示名 / コメント本文   | 削除 API 経由のみ記録（通常は保存しない） |

---

# 13️⃣ フェーズ導入

```text
Phase0 (MVP):
- Application Log（Vercel Logs に標準出力）
- Access Log（Vercel 自動）
- セキュリティイベント（admin token 検証失敗・レート制限）

Phase1 (体験向上後):
- 必要があれば Logflare 連携で Vercel Logs を長期保存
- Supabase の Realtime 接続数を Dashboard で定期確認
```

> Phase 2 以降（SIEM 連携 / 異常検知 AI）は本プロジェクトでは想定しない。

---

# 14️⃣ コスト最適化

| 方法            | 内容                                    |
| ------------- | ------------------------------------- |
| DEBUG 無効      | 本番ビルドで `console.debug` を削除          |
| 個人情報を出力しない    | そもそも持たない・最小限のフィールドのみ                |
| ログ集約基盤を導入しない  | Vercel / Supabase 標準で完結              |

---

# 採用しないもの（明示）

| テンプレート項目          | 不採用理由                          |
| ----------------- | ------------------------------ |
| 監査ログ              | ユーザー概念がないため成立しない              |
| 分散トレーシング          | マイクロサービス分割していない              |
| Centralized Logging | この規模では不要                      |
| SIEM 連携           | サークル内ツールには過剰                   |
| 異常検知 AI           | 同上                            |
| BI 連携             | KPI 集計は Supabase Dashboard で十分 |
