package chat

import (
	"fmt"
	"log"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
	"github.com/MichaelCommitsAt3AM/chat-app/pkg/websocket"
)

// Find or create a conversation between 2 users
func GetOrCreateConversation(user1ID, user2ID uint) (*models.Conversation, error) {
	// Validate user IDs
	if user1ID == 0 || user2ID == 0 {
		return nil, fmt.Errorf("invalid user IDs: user1=%d, user2=%d", user1ID, user2ID)
	}

	if user1ID == user2ID {
		return nil, fmt.Errorf("cannot create conversation with yourself")
	}

	var convo models.Conversation

	err := database.DB.Where(
		"(user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)",
		user1ID, user2ID, user2ID, user1ID,
	).First(&convo).Error

	if err == nil {
		return &convo, nil
	}

	convo = models.Conversation{
		User1ID: user1ID,
		User2ID: user2ID,
	}
	if err := database.DB.Create(&convo).Error; err != nil {
		return nil, err
	}
	return &convo, nil
}

// SaveMessage saves a message and returns complete info for WebSocket
func SaveMessage(senderID, receiverID uint, content string) (*websocket.SavedMessage, error) {
	// Validate IDs before attempting to create conversation
	if senderID == 0 || receiverID == 0 {
		log.Printf("ERROR - Invalid user IDs: sender=%d, receiver=%d", senderID, receiverID)
		return nil, fmt.Errorf("invalid user IDs: sender=%d, receiver=%d", senderID, receiverID)
	}

	log.Printf("DEBUG - SaveMessage: sender=%d, receiver=%d, content=%s", senderID, receiverID, content)

	convo, err := GetOrCreateConversation(senderID, receiverID)
	if err != nil {
		log.Printf("ERROR - Failed to get/create conversation: %v", err)
		return nil, fmt.Errorf("failed to get/create conversation: %w", err)
	}

	log.Printf("DEBUG - Using conversation ID: %d", convo.ID)

	msg := models.Message{
		ConversationID: convo.ID,
		SenderID:       senderID,
		ReceiverID:     receiverID,
		Content:        content,
	}

	if err := database.DB.Create(&msg).Error; err != nil {
		log.Printf("ERROR - Failed to create message: %v", err)
		return nil, err
	}

	// Update conversation's UpdatedAt timestamp
	if err := database.DB.Model(&convo).Update("updated_at", database.DB.NowFunc()).Error; err != nil {
		log.Printf("WARNING - Failed to update conversation timestamp: %v", err)
	}

	log.Printf("DEBUG - Message saved: ID=%d, ConversationID=%d", msg.ID, msg.ConversationID)

	// Return complete message info for WebSocket
	return &websocket.SavedMessage{
		ID:             msg.ID,
		SenderID:       msg.SenderID,
		ReceiverID:     msg.ReceiverID,
		Content:        msg.Content,
		ConversationID: msg.ConversationID,
	}, nil
}

// CountUnreadMessages for given user.
func CountUnreadMessages(userID, conversationID uint) (int64, error) {
	var count int64
	err := database.DB.
		Model(&models.Message{}).
		Where("receiver_id = ? AND conversation_id = ? AND read = ?", userID, conversationID, false).
		Count(&count).Error
	return count, err
}

// MarkMessagesAsRead for the given user.
func MarkMessagesAsRead(userID, conversationID uint) error {
	return database.DB.Model(&models.Message{}).
		Where("receiver_id = ? AND conversation_id = ? AND read = ?", userID, conversationID, false).
		Update("read", true).Error
}

// SearchUsers finds users by username (case-insensitive, partial match)
func SearchUsers(query string, currentUserID uint) ([]models.User, error) {
	var users []models.User

	// Prevent searching yourself and limit results for performance
	err := database.DB.
		Where("id != ? AND username ILIKE ?", currentUserID, "%"+query+"%").
		Limit(20).
		Find(&users).Error

	return users, err
}

func GetUserByUsername(username string) (*models.User, error) {
	var user models.User
	if err := database.DB.Where("username = ?", username).First(&user).Error; err != nil {
		return nil, err
	}
	return &user, nil
}
