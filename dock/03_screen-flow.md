# 🖥️ 画面遷移設計

---

# 0️⃣ 設計前提

| 項目     | 内容                                                                              |
| ------ | ------------------------------------------------------------------------------- |
| 対象ユーザー | 配信者（PC）／ 聴衆（スマホ）／ OBS（プロジェクター出力）                                              |
| デバイス   | 配信者: Desktop（PC ブラウザ） ／ 聴衆: Mobile ／ オーバーレイ: OBS Browser Source（720p 等任意解像度） |
| 認証要否   | なし（URL ベース）。配信者操作のみ admin token で保護                                            |
| 権限制御   | capability-based（admin token の有無で配信者 / 聴衆を区別）                                  |
| MVP範囲  | S-01 / S-02 / S-03 / S-04 のみ                                                   |

---

# 1️⃣ 画面一覧

| ID   | 画面名             | 役割                              | 利用者   | 認証                | 優先度 |
| ---- | --------------- | ------------------------------- | ----- | ----------------- | --- |
| S-01 | ランディング          | 配信者の入口・「セッション作成」ボタン            | 配信者   | 不要                | P0  |
| S-02 | 操作パネル           | 資料配布・コメントモデレーション・QR 表示         | 配信者   | admin token       | P0  |
| S-03 | コメントオーバーレイ      | 透過 HTML、OBS のブラウザソース用          | OBS   | session id + key | P0  |
| S-04 | 聴衆スマホ画面         | 表示名入力 → 資料閲覧＋コメント投稿            | 聴衆    | 不要（URL）           | P0  |
| S-05 | セッション終了確認モーダル   | データ破棄の最終確認                     | 配信者   | admin token       | P0  |

---

# 2️⃣ 全体遷移図

```mermaid
flowchart TD
    LP["S-01 ランディング"]
    PANEL["S-02 操作パネル"]
    OVERLAY["S-03 コメントオーバーレイ<br/>(OBS Browser Source)"]
    AUDIENCE["S-04 聴衆スマホ画面"]
    END["S-05 終了確認モーダル"]

    LP -->|セッション作成| PANEL
    PANEL -->|オーバーレイURLをOBSに登録| OVERLAY
    PANEL -->|QR / URL を聴衆に共有| AUDIENCE
    PANEL -->|セッション終了| END
    END -->|確定| LP
```

---

# 3️⃣ 配信者フロー（S-01 → S-02）

```mermaid
flowchart LR
    Start["ランディング訪問"]
    Create["セッション作成ボタン"]
    Issue["session_id + admin_token 発行<br/>(HttpOnly Cookie)"]
    Panel["操作パネルへ遷移<br/>/admin/{session_id}/panel"]

    Start --> Create
    Create --> Issue
    Issue --> Panel
```

---

# 4️⃣ 聴衆フロー（S-04 詳細）

```mermaid
flowchart TD
    Scan["QR スキャン or URL を開く"]
    Check{localStorage に<br/>表示名あり?}
    NameModal["表示名入力モーダル"]
    SaveLS["localStorage に保存"]
    View["S-04 メイン画面表示"]
    Now{現在配布中の<br/>資料あり?}
    Empty["『配信者が資料を配布するまで<br/>お待ちください』"]
    Show["資料 + コメント一覧表示"]
    Post["コメント投稿"]
    Realtime["他の聴衆/オーバーレイへ即時反映"]

    Scan --> Check
    Check -- なし --> NameModal --> SaveLS --> View
    Check -- あり --> View
    View --> Now
    Now -- なし --> Empty
    Now -- あり --> Show
    Show --> Post --> Realtime
```

---

# 5️⃣ 資料配布フロー（S-02 → S-04）

```mermaid
flowchart LR
    Compose["S-02 で資料を編集<br/>(テキスト or 画像)"]
    Click["『この内容を配布』ボタン"]
    DB[("Postgres: materials INSERT<br/>+ sessions.current_material_id UPDATE")]
    RT[("Realtime: session:{id} broadcast")]
    Audience["S-04 全聴衆スマホに反映"]
    Overlay["S-03 オーバーレイの<br/>NOW SHOWING 表示更新（任意）"]

    Compose --> Click
    Click --> DB
    DB --> RT
    RT --> Audience
    RT --> Overlay
```

---

# 6️⃣ コメント投稿フロー（S-04 → S-03）

```mermaid
flowchart LR
    Input["S-04 でコメント入力 → 送信"]
    Rate{"レート制限<br/>(1 件/秒/IP)"}
    Reject["エラー表示<br/>『送りすぎです』"]
    Insert[("Postgres: comments INSERT")]
    RT[("Realtime: session:{id}")]
    OverlayShow["S-03 オーバーレイに新着行追加"]
    AudienceShow["S-04 他聴衆のコメント一覧に追加"]
    PanelShow["S-02 配信者パネルにモデレーション用に表示"]

    Input --> Rate
    Rate -- NG --> Reject
    Rate -- OK --> Insert --> RT
    RT --> OverlayShow
    RT --> AudienceShow
    RT --> PanelShow
```

---

# 7️⃣ コメント削除フロー（S-02 → S-03 / S-04）

```mermaid
flowchart LR
    PanelClick["S-02 で × ボタン押下"]
    Auth{"admin token 検証"}
    Reject["403 Forbidden"]
    Delete[("Postgres: comments DELETE")]
    RT[("Realtime: comments DELETE 通知")]
    Remove["S-03 / S-04 から該当行を即削除"]

    PanelClick --> Auth
    Auth -- NG --> Reject
    Auth -- OK --> Delete --> RT --> Remove
```

---

# 8️⃣ エラーフロー

```mermaid
flowchart TD
    Action["任意の操作"]
    API["API 呼び出し"]
    API -->|Success| Ok["UI 更新"]
    API -->|Validation Error| FormError["フォームエラー表示"]
    API -->|Forbidden| AdminOnly["『配信者のみ操作可能』"]
    API -->|Session Not Found| SessionEnded["『セッションは終了しました』<br/>→ ランディングへ"]
    API -->|Network Error| Retry["再接続中... 表示<br/>5 秒後にリトライ"]
```

---

# 9️⃣ 接続切断・再接続

```mermaid
flowchart TD
    Connected["WebSocket 接続中"]
    Lost["接続断検知"]
    Toast["『再接続中…』バナー表示"]
    Retry{"再接続試行<br/>(指数バックオフ)"}
    Restored["接続復帰<br/>差分同期"]
    Failed["3 分後も失敗 → リロード推奨"]

    Connected -->|断線| Lost
    Lost --> Toast --> Retry
    Retry -- 成功 --> Restored
    Retry -- 失敗継続 --> Failed
```

---

# 🔟 モバイル考慮

| 項目        | Desktop（配信者）   | Mobile（聴衆）            |
| --------- | -------------- | --------------------- |
| ナビゲーション   | 単一画面（タブ切替なし） | スクロール 1 画面            |
| 資料表示      | 操作パネル左カラム内    | フルスクリーン              |
| コメント入力    | 右ペインのモデレーション用 | 下部固定の入力欄              |
| 画像拡大      | 対応不要          | タップで全画面ライトボックス       |

---

# 1️⃣1️⃣ URL 設計

```text
/                                # S-01 ランディング
/admin/{session_id}/panel        # S-02 操作パネル（admin token Cookie 必須）
/admin/{session_id}/overlay      # S-03 コメントオーバーレイ（key 付き URL を OBS に登録）
/s/{session_id}                  # S-04 聴衆スマホ画面（QR の遷移先）

# API
POST   /api/sessions              # セッション作成
DELETE /api/sessions/{id}         # セッション終了
POST   /api/sessions/{id}/materials  # 資料配布
DELETE /api/comments/{id}         # コメント削除（admin token 必須）
```
