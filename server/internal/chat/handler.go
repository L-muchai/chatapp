package chat

import (
	"net/http"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
	"github.com/MichaelCommitsAt3AM/chat-app/pkg/websocket"
	"github.com/gin-gonic/gin"
	gorilla "github.com/gorilla/websocket"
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
	userID, exists := c.Get("userID") // extracted from JWT middleware
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
		return
	}

	var conversations []models.Conversation
	if err := database.DB.
		Where("user1_id = ? OR user2_id = ?", userID, userID).
		Find(&conversations).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to fetch conversations"})
		return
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
