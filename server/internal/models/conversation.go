package models

import (
	"time"

	"gorm.io/gorm"
)

type Conversation struct {
	ID        uint           `gorm:"primaryKey" json:"id"`
	User1ID   uint           `gorm:"not null"` // participant 1
	User2ID   uint           `gorm:"not null"` // participant 2
	User1     User           `gorm:"foreignKey:User1ID" json:"user1"`
	User2     User           `gorm:"foreignKey:User2ID" json:"user2"`
	CreatedAt time.Time      `gorm:"autoCreateTime"`
	UpdatedAt time.Time      `gorm:"autoUpdateTime"`
	DeletedAt gorm.DeletedAt `gorm:"index"`

	Messages []Message `gorm:"foreignKey:ConversationID" json:"messages,omitempty"`
}
