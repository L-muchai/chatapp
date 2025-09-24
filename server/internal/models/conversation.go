package models

import (
	"time"

	"gorm.io/gorm"
)

type Conversation struct {
	ID        uint           `gorm:"primaryKey"`
	User1ID   uint           `gorm:"not null"` // participant 1
	User2ID   uint           `gorm:"not null"` // participant 2
	CreatedAt time.Time      `gorm:"autoCreateTime"`
	UpdatedAt time.Time      `gorm:"autoUpdateTime"`
	DeletedAt gorm.DeletedAt `gorm:"index"`

	Messages []Message `gorm:"foreignKey:ConversationID"`
}
