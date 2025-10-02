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

		client, err := websocket.NewClient(conn, token, hub)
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
// Update GetConversations to include unread count
// Update GetConversations to include unread count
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

	// Build response with unread counts - FIXED VERSION
	type ConversationWithUnread struct {
		models.Conversation
		UnreadCount int64 `json:"unread_count"` // ✅ Ensure this JSON tag is present
	}

	result := make([]ConversationWithUnread, len(conversations))
	for i, conv := range conversations {
		unreadCount, err := CountUnreadMessages(userID.(uint), conv.ID)
		if err != nil {
			log.Printf("WARNING - Failed to count unread messages for conversation %d: %v", conv.ID, err)
			unreadCount = 0
		}

		result[i] = ConversationWithUnread{
			Conversation: conv,
			UnreadCount:  unreadCount,
		}
	}

	log.Printf("DEBUG - Found %d conversations for user %v with unread counts", len(result), userID)
	c.JSON(http.StatusOK, result)
}

// Get all messages in a conversation
func GetMessages(c *gin.Context) {
	userID, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	convoID := c.Param("id")

	log.Printf("DEBUG - GetMessages called for conversation %s by user %v", convoID, userID)

	// First verify the user is part of this conversation
	var conversation models.Conversation
	if err := database.DB.First(&conversation, convoID).Error; err != nil {
		log.Printf("ERROR - Conversation %s not found: %v", convoID, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "conversation not found"})
		return
	}

	// Check if user is part of this conversation
	userIDUint := userID.(uint)
	if conversation.User1ID != userIDUint && conversation.User2ID != userIDUint {
		log.Printf("ERROR - User %d not authorized for conversation %s", userIDUint, convoID)
		c.JSON(http.StatusForbidden, gin.H{"error": "not authorized"})
		return
	}

	var messages []models.Message
	if err := database.DB.
		Where("conversation_id = ?", convoID).
		Order("sent_at ASC").
		Find(&messages).Error; err != nil {
		log.Printf("ERROR - Failed to fetch messages: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch messages"})
		return
	}

	log.Printf("DEBUG - Found %d messages for conversation %s", len(messages), convoID)
	if len(messages) > 0 {
		log.Printf("DEBUG - First message: ID=%d, Content=%s, SenderID=%d",
			messages[0].ID, messages[0].Content, messages[0].SenderID)
	}

	c.JSON(http.StatusOK, messages)
}

// SearchUsersHandler handles searching users by username
func SearchUsersHandler(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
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

	// Return full user objects matching frontend BackendUser type
	c.JSON(http.StatusOK, users)
}

// CreateChatHandler starts a new conversation or returns existing one
func CreateChatHandler(c *gin.Context) {
	userIDVal, exists := c.Get("userID")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}
	currentUserID := userIDVal.(uint)

	var req struct {
		User2ID uint `json:"user2Id" binding:"required,gt=0"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("ERROR - Invalid request body: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request"})
		return
	}

	log.Printf("DEBUG - Creating chat between user %d and user %d", currentUserID, req.User2ID)

	// Verify user2 exists
	var user2 models.User
	if err := database.DB.First(&user2, req.User2ID).Error; err != nil {
		log.Printf("ERROR - User %d not found: %v", req.User2ID, err)
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}

	convo, err := GetOrCreateConversation(currentUserID, req.User2ID)
	if err != nil {
		log.Printf("ERROR - Failed to create conversation: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create conversation"})
		return
	}

	// Preload users so frontend gets user1/user2 objects
	if err := database.DB.
		Preload("User1").
		Preload("User2").
		First(&convo, convo.ID).Error; err != nil {
		log.Printf("ERROR - Failed to load conversation users: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to load users"})
		return
	}

	log.Printf("DEBUG - Created/found conversation: ID=%d", convo.ID)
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

	var convoID uint
	if _, err := fmt.Sscanf(conversationID, "%d", &convoID); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid conversation ID"})
		return
	}

	log.Printf("DEBUG - Marking messages as read for conversation %d by user %d", convoID, currentUserID)

	if err := MarkMessagesAsRead(currentUserID, convoID); err != nil {
		log.Printf("ERROR - Failed to mark messages as read: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to mark messages as read"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"success": true})
}
