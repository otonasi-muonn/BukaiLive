# インフラ設計

> **本プロジェクトは Vercel + Supabase の 2 サービスのみで完結する。**
> テンプレートが想定する VPC / WAF / Edge Functions（独自実装）/ Identity 分離は過剰なため不採用。
> マネージドサービスに任せる方針で、運用工数とコストを最小化する。

---

# システム構成

```mermaid
flowchart LR
    subgraph CLIENT["クライアント"]
        BROWSER_PC["配信者ブラウザ<br/>(操作パネル / オーバーレイ)"]
        OBS["OBS Studio<br/>Browser Source"]
        SP["聴衆スマホ<br/>ブラウザ"]
    end

    subgraph VERCEL["Vercel (Edge Network)"]
        EDGE["Edge / CDN<br/>静的アセット配信"]
        SSR["Next.js<br/>(SSR + Route Handlers)"]
    end

    subgraph SUPABASE["Supabase (managed)"]
        PG[("PostgreSQL<br/>sessions / materials / comments")]
        RT["Realtime<br/>WebSocket"]
        STORAGE["Storage<br/>画像ファイル"]
        EDGE_FN["Edge Functions<br/>レート制限 / cleanup"]
    end

    BROWSER_PC --> EDGE
    OBS --> EDGE
    SP --> EDGE
    EDGE --> SSR
    SSR --> PG
    SSR --> EDGE_FN
    BROWSER_PC -. WebSocket .-> RT
    OBS -. WebSocket .-> RT
    SP -. WebSocket .-> RT
    RT --> PG
    SSR --> STORAGE
    SP --> STORAGE
    EDGE_FN --> PG
    EDGE_FN --> STORAGE
```

---

# サービス構成

## 1️⃣ Vercel（フロント＋エッジ）

| 機能           | 用途                                             |
| ------------ | ---------------------------------------------- |
| Edge Network | 静的アセット配信（CSS/JS/画像）・地理的最適化・TLS 終端           |
| Serverless   | Next.js の SSR と API Route Handler を実行         |
| Preview 環境   | PR ごとに自動でプレビュー URL 発行（QA 用）                  |
| Analytics    | アクセス数・Web Vitals・エラー率（無料枠で十分）                |
| Logs         | リクエスト / 関数実行ログを 1 時間保持（無料枠）                  |

**料金**: Hobby プラン（無料）で運用。月間 100GB 帯域・100 GB-Hours 関数実行まで無料。

---

## 2️⃣ Supabase（バックエンド）

| 機能              | 用途                                                                   |
| --------------- | -------------------------------------------------------------------- |
| PostgreSQL      | sessions / materials / comments / reactions テーブルを保持                  |
| Realtime        | comments テーブルの INSERT / DELETE をクライアントへ WebSocket で broadcast        |
| Storage         | 配布画像のバイナリ保存（CDN 配信付き）                                                |
| Edge Functions  | レート制限（コメント投稿）・cleanup（期限切れセッション削除）                                  |
| Dashboard       | スキーマ管理・SQL Editor・ログ閲覧                                              |
| Auth            | **使わない**（テンプレートに含まれるが本プロジェクトでは無効化）                                  |

**料金**: Free プラン（無料）で運用。DB 500MB / Storage 1GB / 同時接続 200 / Edge Functions 500K invocations まで無料。

---

# 設計意図

## なぜ Vercel + Supabase の 2 サービスのみなのか

- **チーム規模 2 名・運用工数を最小化**したいため、自前でインフラを組むメリットがない
- 無料枠でサークル規模（同時接続最大 100）を十分カバーできる
- どちらも **Next.js / TypeScript エコシステムでの実績が豊富**で、ドキュメント・サンプルコードが充実

## なぜ独自 Edge Function（Cloudflare Workers 等）を使わないのか

- Supabase の Edge Function（Deno ランタイム）で十分要件を満たす
- Postgres と同一プロジェクト内で動作するためレイテンシが小さい
- ベンダー数を増やすと運用が複雑化

## なぜ VPC / WAF を組まないのか

- Vercel / Supabase が DDoS 対策・TLS 終端・基本的な攻撃防御を提供
- サークル内ツールであり攻撃表面が小さい
- VPC 構成を組むコストとメリットが釣り合わない

## なぜ Container / Kubernetes を使わないのか

- サーバーコードを書かない方針（バックエンドは Supabase に集約）
- Next.js は Vercel の Serverless Function として実行されるため Container 不要

---

# スケーリング戦略

> **基本方針**: 本プロジェクトの想定規模では水平スケールは不要。無料枠を超える前提があれば以下を検討する。

| 課題                          | 対策                                                |
| --------------------------- | ------------------------------------------------- |
| 同時接続が 200 を超える              | Supabase Pro プラン（$25/月）にアップグレード（同時接続 500）       |
| Storage が 1GB を超える          | Supabase Pro プラン（100GB まで）or 古いセッション画像の自動削除      |
| Vercel の関数実行時間制限（Hobby 10s） | Pro プラン（$20/月）で 60s まで延長 / または重い処理を Edge Function へ |
| DB が 500MB を超える             | 期限切れセッションの cleanup 頻度を上げる・Pro プランで 8GB まで       |

---

# 監視・アラート

| 項目        | ツール                  | 通知                          |
| --------- | -------------------- | --------------------------- |
| エラー率      | Vercel Analytics    | しきい値超過時に Slack（Vercel 標準連携） |
| DB 容量     | Supabase Dashboard  | 80% 到達時に手動チェック              |
| 同時接続数     | Supabase Dashboard  | 部会開催時のみ手動確認                 |
| デプロイ通知    | Vercel → GitHub     | PR / main push で自動通知        |

> 本格的な監視（Datadog / NewRelic 等）は不要。サークル内ツールなので部会開催時に動いていれば十分。

---

# バックアップ戦略

- **DB バックアップ**: 不要（永続化しないため）
- **Storage バックアップ**: 不要（セッション終了時に削除）
- **コード**: GitHub にプッシュ
- **Supabase スキーマ**: `supabase/migrations/` で git 管理

---

# 採用しないもの

| テンプレート項目                  | 不採用理由                                |
| ------------------------- | ------------------------------------ |
| WAF                       | Vercel / Supabase 標準で十分              |
| 独自 VPC                    | マネージドサービスに任せる                       |
| Identity Layer 分離         | 認証なし運用                              |
| Vector DB                 | AI / 類似検索スコープ外                      |
| Cache (Redis / MemoryDB)  | この規模では不要                            |
| BigQuery / ClickHouse     | 分析基盤不要                              |
| Container (ECS/K8s)       | Vercel Serverless で完結                |
| Auto Scaling 設計           | Vercel / Supabase が自動                |
