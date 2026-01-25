package main

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"chat-app/ent"
	"chat-app/ent/chatroom"
	"chat-app/ent/message"
	"chat-app/ent/user"

	_ "github.com/lib/pq"

	"github.com/joho/godotenv"
	"github.com/labstack/echo/v4"
	"github.com/labstack/echo/v4/middleware"
)

var client *ent.Client

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgres://chatuser:chatpass@localhost:5432/chatdb?sslmode=disable"
	}

	var err error
	client, err = ent.Open("postgres", dbURL)
	if err != nil {
		log.Fatalf("failed opening connection to postgres: %v", err)
	}
	defer client.Close()

	if err := client.Schema.Create(context.Background()); err != nil {
		log.Fatalf("failed creating schema resources: %v", err)
	}

	e := echo.New()
	e.Use(middleware.Logger())
	e.Use(middleware.Recover())
	e.Use(middleware.CORSWithConfig(middleware.CORSConfig{
		AllowOrigins: []string{"http://localhost:3000"},
		AllowMethods: []string{http.MethodGet, http.MethodPost, http.MethodPut, http.MethodDelete},
		AllowHeaders: []string{echo.HeaderContentType, echo.HeaderAuthorization},
	}))

	e.POST("/api/signup", signUp)
	e.POST("/api/signin", signIn)
	e.GET("/api/users", getUsers)
	e.GET("/api/users/:id", getUserProfile)
	e.POST("/api/chatrooms", createChatRoom)
	e.GET("/api/chatrooms", getChatRooms)
	e.GET("/api/chatrooms/:id/messages", getMessages)
	e.POST("/api/chatrooms/:id/messages", sendMessage)
	e.Static("/uploads", "uploads")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	e.Logger.Fatal(e.Start(":" + port))
}

func hashPassword(password string) string {
	hash := sha256.Sum256([]byte(password))
	return hex.EncodeToString(hash[:])
}

type SignUpRequest struct {
	Email     string `json:"email"`
	Password  string `json:"password"`
	Name      string `json:"name"`
	Gender    string `json:"gender"`
	Age       int    `json:"age"`
	Profile   string `json:"profile"`
	AvatarURL string `json:"avatar_url"`
}

func signUp(c echo.Context) error {
	var req SignUpRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	if req.Gender != "male" && req.Gender != "female" {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "gender must be male or female"})
	}

	hashedPassword := hashPassword(req.Password)

	u, err := client.User.Create().
		SetEmail(req.Email).
		SetPassword(hashedPassword).
		SetName(req.Name).
		SetGender(user.Gender(req.Gender)).
		SetAge(req.Age).
		SetProfile(req.Profile).
		SetAvatarURL(req.AvatarURL).
		Save(context.Background())

	if err != nil {
		if strings.Contains(err.Error(), "duplicate") || strings.Contains(err.Error(), "unique") {
			return c.JSON(http.StatusConflict, map[string]string{"error": "email already exists"})
		}
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"id":         u.ID,
		"email":      u.Email,
		"name":       u.Name,
		"gender":     u.Gender,
		"age":        u.Age,
		"profile":    u.Profile,
		"avatar_url": u.AvatarURL,
		"created_at": u.CreatedAt,
	})
}

type SignInRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func signIn(c echo.Context) error {
	var req SignInRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	hashedPassword := hashPassword(req.Password)

	u, err := client.User.Query().
		Where(user.EmailEQ(req.Email), user.PasswordEQ(hashedPassword)).
		Only(context.Background())

	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": "invalid credentials"})
	}

	token := base64.StdEncoding.EncodeToString([]byte(fmt.Sprintf("%d:%s", u.ID, u.Email)))

	return c.JSON(http.StatusOK, map[string]interface{}{
		"token": token,
		"user": map[string]interface{}{
			"id":         u.ID,
			"email":      u.Email,
			"name":       u.Name,
			"gender":     u.Gender,
			"age":        u.Age,
			"profile":    u.Profile,
			"avatar_url": u.AvatarURL,
		},
	})
}

func getUserFromToken(c echo.Context) (*ent.User, error) {
	auth := c.Request().Header.Get("Authorization")
	if auth == "" {
		return nil, fmt.Errorf("no authorization header")
	}

	token := strings.TrimPrefix(auth, "Bearer ")
	decoded, err := base64.StdEncoding.DecodeString(token)
	if err != nil {
		return nil, fmt.Errorf("invalid token")
	}

	parts := strings.Split(string(decoded), ":")
	if len(parts) != 2 {
		return nil, fmt.Errorf("invalid token format")
	}

	userID, err := strconv.Atoi(parts[0])
	if err != nil {
		return nil, fmt.Errorf("invalid user id")
	}

	u, err := client.User.Get(context.Background(), userID)
	if err != nil {
		return nil, fmt.Errorf("user not found")
	}

	return u, nil
}

func getUsers(c echo.Context) error {
	currentUser, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	var targetGender user.Gender
	if currentUser.Gender == user.GenderMale {
		targetGender = user.GenderFemale
	} else {
		targetGender = user.GenderMale
	}

	users, err := client.User.Query().
		Where(user.GenderEQ(targetGender)).
		All(context.Background())

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	result := make([]map[string]interface{}, len(users))
	for i, u := range users {
		result[i] = map[string]interface{}{
			"id":         u.ID,
			"name":       u.Name,
			"gender":     u.Gender,
			"age":        u.Age,
			"avatar_url": u.AvatarURL,
		}
	}

	return c.JSON(http.StatusOK, result)
}

func getUserProfile(c echo.Context) error {
	_, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid id"})
	}

	u, err := client.User.Get(context.Background(), id)
	if err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "user not found"})
	}

	return c.JSON(http.StatusOK, map[string]interface{}{
		"id":         u.ID,
		"name":       u.Name,
		"gender":     u.Gender,
		"age":        u.Age,
		"profile":    u.Profile,
		"avatar_url": u.AvatarURL,
		"created_at": u.CreatedAt,
	})
}

type CreateChatRoomRequest struct {
	TargetUserID int `json:"target_user_id"`
}

func createChatRoom(c echo.Context) error {
	currentUser, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	var req CreateChatRoomRequest
	if err := c.Bind(&req); err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
	}

	user1ID := currentUser.ID
	user2ID := req.TargetUserID
	if user1ID > user2ID {
		user1ID, user2ID = user2ID, user1ID
	}

	existing, err := client.ChatRoom.Query().
		Where(chatroom.User1IDEQ(user1ID), chatroom.User2IDEQ(user2ID)).
		Only(context.Background())

	if err == nil {
		return c.JSON(http.StatusOK, map[string]interface{}{
			"id":         existing.ID,
			"user1_id":   existing.User1ID,
			"user2_id":   existing.User2ID,
			"created_at": existing.CreatedAt,
		})
	}

	room, err := client.ChatRoom.Create().
		SetUser1ID(user1ID).
		SetUser2ID(user2ID).
		Save(context.Background())

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"id":         room.ID,
		"user1_id":   room.User1ID,
		"user2_id":   room.User2ID,
		"created_at": room.CreatedAt,
	})
}

func getChatRooms(c echo.Context) error {
	currentUser, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	rooms, err := client.ChatRoom.Query().
		Where(
			chatroom.Or(
				chatroom.User1IDEQ(currentUser.ID),
				chatroom.User2IDEQ(currentUser.ID),
			),
		).
		All(context.Background())

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	result := make([]map[string]interface{}, len(rooms))
	for i, room := range rooms {
		var partnerID int
		if room.User1ID == currentUser.ID {
			partnerID = room.User2ID
		} else {
			partnerID = room.User1ID
		}

		partner, _ := client.User.Get(context.Background(), partnerID)
		partnerName := ""
		partnerAvatar := ""
		if partner != nil {
			partnerName = partner.Name
			partnerAvatar = partner.AvatarURL
		}

		result[i] = map[string]interface{}{
			"id":             room.ID,
			"partner_id":     partnerID,
			"partner_name":   partnerName,
			"partner_avatar": partnerAvatar,
			"created_at":     room.CreatedAt,
		}
	}

	return c.JSON(http.StatusOK, result)
}

func getMessages(c echo.Context) error {
	currentUser, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	roomID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid room id"})
	}

	room, err := client.ChatRoom.Get(context.Background(), roomID)
	if err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "room not found"})
	}

	if room.User1ID != currentUser.ID && room.User2ID != currentUser.ID {
		return c.JSON(http.StatusForbidden, map[string]string{"error": "access denied"})
	}

	messages, err := client.Message.Query().
		Where(message.HasChatRoomWith(chatroom.IDEQ(roomID))).
		WithSender().
		Order(ent.Asc(message.FieldCreatedAt)).
		All(context.Background())

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	result := make([]map[string]interface{}, len(messages))
	for i, msg := range messages {
		senderName := ""
		senderAvatar := ""
		if msg.Edges.Sender != nil {
			senderName = msg.Edges.Sender.Name
			senderAvatar = msg.Edges.Sender.AvatarURL
		}

		result[i] = map[string]interface{}{
			"id":            msg.ID,
			"message_type":  msg.MessageType,
			"content":       msg.Content,
			"sender_id":     msg.SenderID,
			"sender_name":   senderName,
			"sender_avatar": senderAvatar,
			"is_mine":       msg.SenderID == currentUser.ID,
			"created_at":    msg.CreatedAt,
		}
	}

	return c.JSON(http.StatusOK, result)
}

type SendMessageRequest struct {
	MessageType string `json:"message_type"`
	Content     string `json:"content"`
}

func sendMessage(c echo.Context) error {
	currentUser, err := getUserFromToken(c)
	if err != nil {
		return c.JSON(http.StatusUnauthorized, map[string]string{"error": err.Error()})
	}

	roomID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid room id"})
	}

	room, err := client.ChatRoom.Get(context.Background(), roomID)
	if err != nil {
		return c.JSON(http.StatusNotFound, map[string]string{"error": "room not found"})
	}

	if room.User1ID != currentUser.ID && room.User2ID != currentUser.ID {
		return c.JSON(http.StatusForbidden, map[string]string{"error": "access denied"})
	}

	contentType := c.Request().Header.Get("Content-Type")

	var msgType message.MessageType
	var content string

	if strings.HasPrefix(contentType, "multipart/form-data") {
		file, err := c.FormFile("image")
		if err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "no image file"})
		}

		src, err := file.Open()
		if err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "failed to open file"})
		}
		defer src.Close()

		os.MkdirAll("uploads", 0755)
		filename := fmt.Sprintf("%d_%d_%s", roomID, time.Now().UnixNano(), file.Filename)
		dst, err := os.Create(fmt.Sprintf("uploads/%s", filename))
		if err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "failed to save file"})
		}
		defer dst.Close()

		if _, err = io.Copy(dst, src); err != nil {
			return c.JSON(http.StatusInternalServerError, map[string]string{"error": "failed to save file"})
		}

		msgType = message.MessageTypeImage
		content = fmt.Sprintf("/uploads/%s", filename)
	} else {
		var req SendMessageRequest
		if err := json.NewDecoder(c.Request().Body).Decode(&req); err != nil {
			return c.JSON(http.StatusBadRequest, map[string]string{"error": "invalid request"})
		}

		if req.MessageType == "image" {
			msgType = message.MessageTypeImage
		} else {
			msgType = message.MessageTypeText
		}
		content = req.Content
	}

	msg, err := client.Message.Create().
		SetMessageType(msgType).
		SetContent(content).
		SetSenderID(currentUser.ID).
		SetChatRoom(room).
		Save(context.Background())

	if err != nil {
		return c.JSON(http.StatusInternalServerError, map[string]string{"error": err.Error()})
	}

	return c.JSON(http.StatusCreated, map[string]interface{}{
		"id":           msg.ID,
		"message_type": msg.MessageType,
		"content":      msg.Content,
		"sender_id":    msg.SenderID,
		"is_mine":      true,
		"created_at":   msg.CreatedAt,
	})
}
