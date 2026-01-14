#!/bin/bash

# 予約管理APIの動作確認テストスクリプト

set -e

API_BASE_URL="http://localhost:3000"
API_ENDPOINT="${API_BASE_URL}/api/reservations"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PASS_COUNT=0
FAIL_COUNT=0

echo "========================================="
echo "予約管理API テストスクリプト"
echo "========================================="
echo ""

# ヘルパー関数
print_test() {
  echo -e "${YELLOW}テスト: $1${NC}"
}

print_pass() {
  echo -e "${GREEN}✓ PASS${NC}"
  ((PASS_COUNT++))
  echo ""
}

print_fail() {
  echo -e "${RED}✗ FAIL: $1${NC}"
  ((FAIL_COUNT++))
  echo ""
}

# テスト1: ヘルスチェック
print_test "ヘルスチェック (GET /health)"
RESPONSE=$(curl -s -w "\n%{http_code}" "${API_BASE_URL}/health")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "200" ]; then
  print_pass
else
  print_fail "Expected 200, got ${HTTP_CODE}"
fi

# テスト2: 予約一覧取得
print_test "予約一覧取得 (GET /api/reservations)"
RESPONSE=$(curl -s -w "\n%{http_code}" "${API_ENDPOINT}")
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
  print_pass
else
  print_fail "Expected 200, got ${HTTP_CODE}"
fi

# テスト3: 予約作成（正常系）
print_test "予約作成 - 正常系 (POST /api/reservations)"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "${API_ENDPOINT}" \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "テストユーザー",
    "user_email": "test@example.com",
    "reservation_date": "2025-12-31",
    "reservation_time": "18:00",
    "number_of_people": 4,
    "special_requests": "テスト予約"
  }')
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | sed '$d')

if [ "$HTTP_CODE" = "201" ]; then
  RESERVATION_ID=$(echo "$BODY" | grep -o '"id":[0-9]*' | grep -o '[0-9]*')
  echo "作成された予約ID: ${RESERVATION_ID}"
  print_pass
else
  print_fail "Expected 201, got ${HTTP_CODE}"
fi

# テスト4: 予約作成（バリデーションエラー - 過去の日付）
print_test "予約作成 - 過去の日付 (POST /api/reservations)"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "${API_ENDPOINT}" \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "テストユーザー2",
    "user_email": "test2@example.com",
    "reservation_date": "2020-01-01",
    "reservation_time": "10:00",
    "number_of_people": 2
  }')
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "400" ]; then
  print_pass
else
  print_fail "Expected 400, got ${HTTP_CODE}"
fi

# テスト5: 予約作成（バリデーションエラー - 人数0）
print_test "予約作成 - 人数0 (POST /api/reservations)"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST "${API_ENDPOINT}" \
  -H "Content-Type: application/json" \
  -d '{
    "user_name": "テストユーザー3",
    "user_email": "test3@example.com",
    "reservation_date": "2025-12-31",
    "reservation_time": "10:00",
    "number_of_people": 0
  }')
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "400" ]; then
  print_pass
else
  print_fail "Expected 400, got ${HTTP_CODE}"
fi

# テスト6: 予約詳細取得
if [ -n "$RESERVATION_ID" ]; then
  print_test "予約詳細取得 (GET /api/reservations/${RESERVATION_ID})"
  RESPONSE=$(curl -s -w "\n%{http_code}" "${API_ENDPOINT}/${RESERVATION_ID}")
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

  if [ "$HTTP_CODE" = "200" ]; then
    print_pass
  else
    print_fail "Expected 200, got ${HTTP_CODE}"
  fi
fi

# テスト7: 予約更新（ステータス変更）
if [ -n "$RESERVATION_ID" ]; then
  print_test "予約更新 - ステータス変更 (PUT /api/reservations/${RESERVATION_ID})"
  RESPONSE=$(curl -s -w "\n%{http_code}" -X PUT "${API_ENDPOINT}/${RESERVATION_ID}" \
    -H "Content-Type: application/json" \
    -d '{"status": "confirmed"}')
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

  if [ "$HTTP_CODE" = "200" ]; then
    print_pass
  else
    print_fail "Expected 200, got ${HTTP_CODE}"
  fi
fi

# テスト8: 予約削除
if [ -n "$RESERVATION_ID" ]; then
  print_test "予約削除 (DELETE /api/reservations/${RESERVATION_ID})"
  RESPONSE=$(curl -s -w "\n%{http_code}" -X DELETE "${API_ENDPOINT}/${RESERVATION_ID}")
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

  if [ "$HTTP_CODE" = "204" ]; then
    print_pass
  else
    print_fail "Expected 204, got ${HTTP_CODE}"
  fi
fi

# テスト9: 削除後の取得（404確認）
if [ -n "$RESERVATION_ID" ]; then
  print_test "削除後の取得 - 404確認 (GET /api/reservations/${RESERVATION_ID})"
  RESPONSE=$(curl -s -w "\n%{http_code}" "${API_ENDPOINT}/${RESERVATION_ID}")
  HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

  if [ "$HTTP_CODE" = "404" ]; then
    print_pass
  else
    print_fail "Expected 404, got ${HTTP_CODE}"
  fi
fi

# 結果サマリー
echo "========================================="
echo "テスト結果サマリー"
echo "========================================="
echo -e "${GREEN}PASS: ${PASS_COUNT}${NC}"
echo -e "${RED}FAIL: ${FAIL_COUNT}${NC}"
echo ""

if [ "$FAIL_COUNT" -eq 0 ]; then
  echo -e "${GREEN}すべてのテストがパスしました！🎉${NC}"
  exit 0
else
  echo -e "${RED}一部のテストが失敗しました。${NC}"
  exit 1
fi
