# Chat Application

Golang + Ent + Atlas + Echo + Next.js を使用したチャットアプリケーション

## 技術スタック

- **Backend**: Go, Ent (ORM), Atlas (マイグレーション), Echo (Web Framework), dotenv
- **Frontend**: Next.js, React, fetch API
- **Database**: PostgreSQL (Docker Compose)

## セットアップ

### 1. PostgreSQLの起動
```
docker compose up -d
```

### 2. バックエンドの起動
```
cd backend
go mod tidy
go run -mod=mod entgo.io/ent/cmd/ent generate ./ent/schema
go run main.go
```

### 3. フロントエンドの起動
```
cd frontend
npm install
npm run dev
```

## アクセス
- Frontend: http://localhost:3000
- Backend API: http://localhost:8080

---

## curlによる検証手順

### Step 1: ダミーユーザーの作成

#### 男性ユーザー1を作成
```
curl -X POST http://localhost:8080/api/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"taro@example.com","password":"password123","name":"Taro Yamada","gender":"male","age":28,"profile":"Hello! I am Taro. I love hiking and photography."}'
```

#### 男性ユーザー2を作成
```
curl -X POST http://localhost:8080/api/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"jiro@example.com","password":"password123","name":"Jiro Suzuki","gender":"male","age":32,"profile":"Nice to meet you! I enjoy cooking and traveling."}'
```

#### 女性ユーザー1を作成
```
curl -X POST http://localhost:8080/api/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"hanako@example.com","password":"password123","name":"Hanako Tanaka","gender":"female","age":25,"profile":"Hi! I love reading books and watching movies."}'
```

#### 女性ユーザー2を作成
```
curl -X POST http://localhost:8080/api/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"yuki@example.com","password":"password123","name":"Yuki Sato","gender":"female","age":27,"profile":"Hello everyone! I am interested in art and music."}'
```

### Step 2: サインインテスト

```
curl -X POST http://localhost:8080/api/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"taro@example.com","password":"password123"}'
```

### Step 3: ユーザー一覧の取得（男性→女性一覧）

```
curl -X GET http://localhost:8080/api/users \
  -H "Authorization: Bearer MTp0YXJvQGV4YW1wbGUuY29t"
```

### Step 4: ユーザーの詳細プロフィールを取得

```
curl -X GET http://localhost:8080/api/users/3 \
  -H "Authorization: Bearer MTp0YXJvQGV4YW1wbGUuY29t"
```

### Step 5: チャットルームの作成

```
curl -X POST http://localhost:8080/api/chatrooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer MTp0YXJvQGV4YW1wbGUuY29t" \
  -d '{"target_user_id":3}'
```

### Step 6: メッセージの送信

```
curl -X POST http://localhost:8080/api/chatrooms/1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer MTp0YXJvQGV4YW1wbGUuY29t" \
  -d '{"message_type":"text","content":"Hello Hanako! How are you?"}'
```

```
curl -X POST http://localhost:8080/api/chatrooms/1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer MzpoYW5ha29AZXhhbXBsZS5jb20=" \
  -d '{"message_type":"text","content":"Hi Taro! I am fine, thank you!"}'
```

### Step 7: メッセージ一覧の取得

```
curl -X GET http://localhost:8080/api/chatrooms/1/messages \
  -H "Authorization: Bearer MTp0YXJvQGV4YW1wbGUuY29t"
```
