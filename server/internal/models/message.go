package models

import (
	"time"

	"gorm.io/gorm"
)

type Message struct {
	ID             uint           `gorm:"primaryKey" json:"id"`
	ConversationID uint           `gorm:"not null;index" json:"conversation_id"`
	SenderID       uint           `gorm:"not null" json:"sender_id"`
	ReceiverID     uint           `gorm:"not null" json:"receiver_id"`
	Content        string         `gorm:"type:text;not null" json:"content"`
	SentAt         time.Time      `gorm:"autoCreateTime" json:"sent_at"`
	Delivered      bool           `gorm:"default:false" json:"delivered"`
	Read           bool           `gorm:"default:false" json:"read"`
	DeletedAt      gorm.DeletedAt `gorm:"index" json:"deleted_at"`
}
