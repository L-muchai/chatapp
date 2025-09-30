package chat

import (
	"fmt"
	"log"
	"net/http"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
	"github.com/MichaelCommitsAt3AM/chat-app/pkg/websocket"
	"github.com/gin-gonic/gin"
	gorilla "github.com/gorilla/websocket"
	"gorm.io/gorm"
)

var upgrader = gorilla.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func WebSocketHandler(hub *websocket.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		token := c.Query("token")
		if token == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
			return
		}

		conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to upgrade"})
			return
		}

		client, err := websocket.NewClient(conn, token, hub) // ✅ fixed
		if err != nil {
			conn.WriteMessage(gorilla.CloseMessage, gorilla.FormatCloseMessage(
				gorilla.ClosePolicyViolation, "invalid token"))
			conn.Close()
			return
		}

		hub.Register <- client

		go client.WritePump()
		go client.ReadPump()
	}
}

// Get all conversations for a user
func GetConversations(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var conversations []models.Conversation
	if err := database.DB.
		Preload("User1").
		Preload("User2").
		Preload("Messages", func(db *gorm.DB) *gorm.DB {
			return db.Order("sent_at DESC").Limit(1)
		}).
		Where("user1_id = ? OR user2_id = ?", userID, userID).
		Order("updated_at DESC").
		Find(&conversations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch conversations"})
		return
	}

	// Debug logging
	log.Printf("DEBUG - Found %d conversations for user %v", len(conversations), userID)
	for i, conv := range conversations {
		log.Printf("DEBUG - Conv[%d]: ID=%d, User1ID=%d, User2ID=%d",
			i, conv.ID, conv.User1ID, conv.User2ID)
		log.Printf("DEBUG - Conv[%d] User1: %+v", i, conv.User1)
		log.Printf("DEBUG - Conv[%d] User2: %+v", i, conv.User2)
	}

	c.JSON(http.StatusOK, conversations)
}

// Get all messages in a conversation
func GetMessages(c *gin.Context) {
	convoID := c.Param("id")

	var messages []models.Message
	if err := database.DB.
		Where("conversation_id = ?", convoID).
		Order("sent_at asc").
		Find(&messages).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch messages"})
		return
	}

	c.JSON(http.StatusOK, messages)
}

// SearchUsersHandler handles searching users by username
func SearchUsersHandler(c *gin.Context) {
	userIDVal, exists := c.Get("userID") // from JWT middleware
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	currentUserID := userIDVal.(uint)

	query := c.Query("q")
	if query == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "missing query"})
		return
	}

	users, err := SearchUsers(query, currentUserID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to search users"})
		return
	}

	// Only return safe fields
	results := make([]gin.H, 0, len(users))
	for _, u := range users {
		results = append(results, gin.H{
			"id":          u.ID,
			"username":    u.Username,
			"displayName": u.DisplayName,
			"avatar":      u.Avatar, // make sure Avatar is a URL or path
			"bio":         u.Bio,
		})
	}

	c.JSON(http.StatusOK, results)
}

// CreateChatHandler starts a new conversation or returns existing one
func CreateChatHandler(c *gin.Context) {
	userIDVal, exists := c.Get("userID") // from JWT middleware
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	currentUserID := userIDVal.(uint)

	var req struct {
		User2ID uint `json:"user2Id" binding:"required,gt=0"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	// Verify user2 exists
	var user2 models.User
	if err := database.DB.First(&user2, req.User2ID).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	convo, err := GetOrCreateConversation(currentUserID, req.User2ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create conversation"})
		return
	}

	// 🔑 Preload users so frontend gets user1/user2 objects
	if err := database.DB.
		Preload("User1").
		Preload("User2").
		First(&convo, convo.ID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load users"})
		return
	}

	// Optionally include the last message or any metadata
	c.JSON(http.StatusOK, convo)
}

// MarkMessagesAsReadHandler marks all messages in a conversation as read
func MarkMessagesAsReadHandler(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	currentUserID := userIDVal.(uint)

	conversationID := c.Param("id")

	// Convert string to uint
	var convoID uint
	if _, err := fmt.Sscanf(conversationID, "%d", &convoID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation ID"})
		return
	}

	if err := MarkMessagesAsRead(currentUserID, convoID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to mark messages as read"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}
