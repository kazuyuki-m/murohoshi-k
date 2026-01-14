# 面接課題：予約管理APIのデバッグ

## 概要

この課題では、**既に実装されているが複数のバグを含む予約管理API**を修正していただきます。
アプリケーションコード、Docker設定、データベーススキーマの各レイヤーにバグが埋め込まれており、
それらを特定・修正して、すべてのテストケースが通過する状態にすることが目標です。

**所要時間**: 30分を想定（全てのバグを見つける必要はありません。30分でどれだけ発見できるかを確認します）

## 技術スタック

- **バックエンド**: Node.js 20 + Express
- **データベース**: MySQL 8.0
- **インフラ**: Docker Compose
- **言語**: JavaScript

## 課題の目的

この課題では、以下のスキルを評価します：

1. **デバッグスキル**: 複数レイヤーにまたがるバグを体系的に特定・解決できるか
2. **問題解決能力**: エラーログや動作を観察し、根本原因を推測できるか
3. **インフラ知識**: Dockerやデータベース設定の理解度
4. **Git操作**: ブランチ作成、コミット、プルリクエスト作成ができるか
5. **コミュニケーション**: 修正内容を適切にドキュメント化できるか

## セットアップ

### 1. プロジェクトの準備

```bash
# zipファイルを解凍
unzip interview-challenge-YYYYMMDD-HHMMSS.zip
cd interview-challenge
```

### 2. ブランチの作成

**必ず新しいブランチを作成してください**：

```bash
git checkout -b fix/<your-name>
```

例: `git checkout -b fix/yamada-taro`

### 3. 環境の起動

```bash
docker compose up -d
```

**注意**: 初回起動時は環境変数やポート設定などの問題で正常に起動しない可能性があります。
これも課題の一部です。

## 課題の完了条件

以下のすべての条件を満たすことが完了の定義です：

### 1. 環境の正常起動

- [ ] `docker compose up -d` でコンテナが正常に起動する
- [ ] `docker compose ps` ですべてのコンテナが `Up` 状態になる
- [ ] APIサーバーがヘルスチェックに成功する

### 2. APIエンドポイントの正常動作

以下のすべてのエンドポイントが期待通りに動作する：

- [ ] `GET /health` - ヘルスチェック（200 OK）
- [ ] `POST /api/reservations` - 予約作成
- [ ] `GET /api/reservations` - 予約一覧取得
- [ ] `GET /api/reservations/:id` - 予約詳細取得
- [ ] `PUT /api/reservations/:id` - 予約更新
- [ ] `DELETE /api/reservations/:id` - 予約削除

### 3. テストケースのパス

提供されるテストケース（後述）がすべてパスする。

### 4. Git操作

- [ ] 修正内容が適切にコミットされている
- [ ] コミットメッセージが明確（Conventional Commits推奨）
- [ ] プルリクエストが作成されている

## テストケース

以下のシナリオを手動で確認してください：

### シナリオ1: 予約の作成と取得

```bash
# 予約を作成
curl -X POST http://localhost:3000/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "山田太郎",
    "user_email": "yamada@example.com",
    "reservation_date": "2025-12-01",
    "reservation_time": "10:00",
    "number_of_people": 4,
    "special_requests": "窓際の席を希望"
  }'

# 期待されるレスポンス
# {
#   "id": 1,
#   "user_name": "山田太郎",
#   "user_email": "yamada@example.com",
#   "reservation_date": "2025-12-01",
#   "reservation_time": "10:00:00",
#   "number_of_people": 4,
#   "status": "pending",
#   "special_requests": "窓際の席を希望",
#   "created_at": "2025-11-13T10:00:00.000Z",
#   "updated_at": "2025-11-13T10:00:00.000Z"
# }

# 予約一覧を取得
curl http://localhost:3000/api/reservations

# 期待されるレスポンス: 作成した予約が含まれる配列
```

### シナリオ2: 予約のステータス更新

```bash
# 予約を確定（pending → confirmed）
curl -X PUT http://localhost:3000/api/reservations/1 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "confirmed"
  }'

# 期待されるレスポンス: status が "confirmed" になっている
# {
#   "id": 1,
#   "status": "confirmed",
#   ...
# }

# 予約をキャンセル（confirmed → cancelled）
curl -X PUT http://localhost:3000/api/reservations/1 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "cancelled"
  }'

# 期待されるレスポンス: status が "cancelled" になっている
```

### シナリオ3: バリデーション

```bash
# 無効な日付で予約作成（過去の日付）
curl -X POST http://localhost:3000/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "鈴木花子",
    "user_email": "suzuki@example.com",
    "reservation_date": "2020-01-01",
    "reservation_time": "10:00",
    "number_of_people": 2
  }'

# 期待されるレスポンス: 400 Bad Request
# {
#   "error": "予約日は本日以降の日付を指定してください"
# }

# 本日の日付で予約作成（境界値テスト - 本日は予約可能であるべき）
# ※ 以下のコマンドで本日の日付を取得して使用してください
# TODAY=$(date +%Y-%m-%d)
curl -X POST http://localhost:3000/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "本日予約",
    "user_email": "today@example.com",
    "reservation_date": "本日の日付をYYYY-MM-DD形式で入力",
    "reservation_time": "18:00",
    "number_of_people": 2
  }'

# 期待されるレスポンス: 201 Created（本日も予約可能であるべき）

# 無効な人数（0人以下）
curl -X POST http://localhost:3000/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "佐藤健",
    "user_email": "sato@example.com",
    "reservation_date": "2025-12-01",
    "reservation_time": "10:00",
    "number_of_people": 0
  }'

# 期待されるレスポンス: 400 Bad Request
# {
#   "error": "予約人数は1人以上を指定してください"
# }
```

### シナリオ4: 予約の削除

```bash
# 予約を削除
curl -X DELETE http://localhost:3000/api/reservations/1

# 期待されるレスポンス: 204 No Content（ボディなし）

# 削除された予約を取得しようとする
curl http://localhost:3000/api/reservations/1

# 期待されるレスポンス: 404 Not Found
# {
#   "error": "予約が見つかりません"
# }
```

### シナリオ5: キャンセル済み予約の変更制限

```bash
# 新しい予約を作成
curl -X POST http://localhost:3000/api/reservations \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "テスト太郎",
    "user_email": "test@example.com",
    "reservation_date": "2025-12-01",
    "reservation_time": "15:00",
    "number_of_people": 2
  }'

# 作成された予約のIDを確認（例: id=1）

# 予約をキャンセル
curl -X PUT http://localhost:3000/api/reservations/1 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "cancelled"
  }'

# 期待されるレスポンス: status が "cancelled" になっている

# キャンセル済みの予約を確定に変更しようとする
curl -X PUT http://localhost:3000/api/reservations/1 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "confirmed"
  }'

# 期待されるレスポンス: 400 Bad Request
# {
#   "error": "キャンセルされた予約は変更できません"
# }
```

## ヒント（必要に応じて参照）

<details>
<summary>バグの種類と数</summary>

このアプリケーションには以下のようなバグが埋め込まれています：

- **Dockerバグ**: 4箇所
- **アプリケーションバグ**: 4箇所

合計で8箇所のバグが存在します。

</details>

<details>
<summary>デバッグの進め方</summary>

1. **まず環境を起動してみる**
   - エラーログをよく読む
   - Docker Composeのログを確認: `docker compose logs`
   - 個別コンテナのログを確認: `docker compose logs api` / `docker compose logs db`

2. **APIの動作を確認**
   - ヘルスチェックが成功するか
   - 各エンドポイントにアクセスしてエラーを確認

3. **レイヤーごとに切り分け**
   - インフラ層（Docker）: コンテナが起動するか
   - データベース層: テーブルが正しく作成されているか
   - アプリケーション層: ロジックが正しく動作するか

4. **修正後は必ず再起動**
   ```bash
   docker compose down
   docker compose up -d
   ```
   </details>

<details>
<summary>よくある問題のチェックリスト</summary>

- [ ] ポート番号が一致しているか
- [ ] 環境変数が正しく設定されているか
- [ ] データベース接続文字列が正しいか
- [ ] テーブルスキーマが正しく定義されているか
- [ ] 初期データに不整合がないか
- [ ] 日付のバリデーションが正しく動作するか
- [ ] エラーハンドリングが適切か
- [ ] ステータス遷移のロジックが正しいか
</details>

## 評価ポイント

以下の観点で評価します：

### 1. デバッグスキル（40%）

- 問題を体系的に切り分けられているか
- ログやエラーメッセージから原因を推測できているか
- 適切なツール（docker logs, curl, MySQLクライアント等）を使えているか

### 2. 修正の品質（30%）

- すべてのバグが修正されているか
- 修正が最小限で適切か（過度な変更をしていないか）
- 修正後のコードが動作するか

### 3. Git操作（15%）

- ブランチ作成が適切か
- コミットメッセージが明確か
- プルリクエストに適切な説明があるか

### 4. ドキュメント（15%）

- 見つけたバグと修正内容が記録されているか
- プルリクエストの説明が分かりやすいか
- 必要に応じてコメントが追加されているか

## 提出方法

1. **すべての修正をコミット**

   ```bash
   git add .
   git commit -m "fix: すべてのバグを修正"
   ```

2. **ブランチをプッシュ**

   ```bash
   git push origin fix/<your-name>
   ```

3. **プルリクエストを作成**
   - GitHubでプルリクエストを作成
   - タイトル: `[面接課題] バグ修正 - <あなたの名前>`
   - 説明に以下を記載：
     - 見つけたバグのリスト
     - 各バグの修正内容
     - 動作確認の結果

4. **面接官に報告**
   - プルリクエストのURLを面接官に共有
   - 完了した旨を伝える

## よくある質問（FAQ）

**Q: AIツール（ChatGPT、Claude等）を使ってもよいですか？**

A: はい、自由に使用してください。実務でもAIツールを活用することが推奨されます。
ただし、AIの提案をそのまま適用するのではなく、内容を理解して適用しているかを評価します。

**Q: インターネットで調べてもよいですか？**

A: はい、自由に調べてください。ドキュメントやStack Overflowの参照は実務でも日常的に行います。

**Q: すべてのバグを見つける必要がありますか？**

A: できる限り多くのバグを見つけて修正してください。ただし、最も重要なのは「どのように問題を特定したか」のプロセスです。

**Q: 時間内に終わらなかった場合は？**

A: 途中経過でも構いません。どこまで進んだか、どのような問題に直面したかを説明してください。

**Q: コードの構造を大きく変更してもよいですか？**

A: 基本的には最小限の修正に留めてください。ただし、修正のために必要な変更であれば問題ありません。

## トラブルシューティング

### Dockerコンテナが起動しない

```bash
# ログを確認
docker compose logs

# コンテナを再作成
docker compose down
docker compose up -d --force-recreate
```

### データベースに接続できない

```bash
# MySQLコンテナにアクセス
docker compose exec db mysql -u root -p

# パスワード: 環境変数を確認
```

### ポートが使用中

```bash
# ポートを使用しているプロセスを確認
lsof -i :3000
lsof -i :3306

# 必要に応じてプロセスを終了
kill -9 <PID>
```

## ライセンス

この課題はCommunity Mobilityの面接用に作成されたものです。
外部への配布や公開は禁止されています。

## お問い合わせ

質問がある場合は、面接官に直接お問い合わせください。

---

**Good Luck! 🚀**
