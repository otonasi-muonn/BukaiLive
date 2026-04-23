# BukaiLive 保守ガイド

## 1. 保守対象

- Next.js アプリ（`src/`）
- Supabase スキーマ（`supabase/migrations/`）
- 運用ドキュメント（`dock/`）

## 2. 定常保守タスク

### 毎回の部会前

- 依存更新有無を確認（脆弱性対応）
- 本番URLで最小導線テスト
  - セッション作成
  - コメント投稿
  - オーバーレイ反映
  - セッション終了

### 月次

- Supabase 使用量確認（DB / Storage / Realtime）
- Vercel エラーログ傾向確認
- `dock/09_schedule_and_issues.md` の課題棚卸し

## 3. 変更管理

- DB変更は migration を必ず追加
- API契約変更時は README と Runbook を同時更新
- 破壊的変更は事前にロールバック手順を定義

## 4. 障害時調査順序

1. 影響範囲を確認（全員/一部、配信者/聴衆）
2. API レスポンスコード確認（404/403/429/500）
3. Vercel Logs → Supabase Logs の順で確認
4. 再現条件と暫定回避策を記録

## 5. よくある保守作業

### 依存更新

1. `package.json` 更新
2. ローカル検証（lint/typecheck/build）
3. 問題なければデプロイ

### スキーマ追加

1. `supabase/migrations/` にSQL追加
2. `src/lib/supabase/types.ts` を追従更新
3. 影響API・UIを更新

## 6. データ取り扱い

- セッションは終了時に削除される設計
- Storage のセッション配下ファイルも終了時削除
- 個人情報は保持しない前提（表示名のみ）

## 7. バックアップ/復元方針

- 永続データを持たないため復元対象はコードのみ
- 障害時は「新規セッション作成で復旧」が基本

## 8. 今後の拡張時注意

- 認証導入時は permission 設計を再定義
- 永続化導入時はログ・監査設計も再設計
- 接続増加時は Supabase/Vercel プラン見直し

