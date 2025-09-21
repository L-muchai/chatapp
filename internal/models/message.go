package models

import (
	"time"

	"gorm.io/gorm"
)

type Message struct {
	ID         uint           `gorm:"primaryKey"`         // unique message ID
	SenderID   uint           `gorm:"not null"`           // sender user ID
	ReceiverID uint           `gorm:"not null"`           // receiver user ID
	Content    string         `gorm:"type:text;not null"` // message content
	SentAt     time.Time      `gorm:"autoCreateTime"`     // timestamp when message was sent
	Delivered  bool           `gorm:"default:false"`      // whether the message has been delivered
	Read       bool           `gorm:"default:false"`      // whether the receiver has read the message
	DeletedAt  gorm.DeletedAt `gorm:"index"`              // soft delete for messages
}
