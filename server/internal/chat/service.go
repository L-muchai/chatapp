package chat

import (
	"fmt"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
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

// Save message in conversation
func SaveMessage(senderID, receiverID uint, content string) (*models.Message, error) {
	// Validate IDs before attempting to create conversation
	if senderID == 0 || receiverID == 0 {
		return nil, fmt.Errorf("invalid user IDs: sender=%d, receiver=%d", senderID, receiverID)
	}

	convo, err := GetOrCreateConversation(senderID, receiverID)
	if err != nil {
		return nil, fmt.Errorf("failed to get/create conversation: %w", err)
	}

	msg := models.Message{
		ConversationID: convo.ID,
		SenderID:       senderID,
		ReceiverID:     receiverID,
		Content:        content,
	}

	if err := database.DB.Create(&msg).Error; err != nil {
		return nil, err
	}

	return &msg, nil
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
