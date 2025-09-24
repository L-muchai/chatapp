package models

import (
	"time"

	"gorm.io/gorm"
)

type Message struct {
	ID             uint           `gorm:"primaryKey"`
	ConversationID uint           `gorm:"not null;index"`
	SenderID       uint           `gorm:"not null"`
	ReceiverID     uint           `gorm:"not null"`
	Content        string         `gorm:"type:text;not null"`
	SentAt         time.Time      `gorm:"autoCreateTime"`
	Delivered      bool           `gorm:"default:false"`
	Read           bool           `gorm:"default:false"`
	DeletedAt      gorm.DeletedAt `gorm:"index"`
}
