package models

import (
	"time"

	"gorm.io/gorm"
)

type User struct {
	ID             uint           `gorm:"primaryKey"`
	Username       string         `gorm:"uniqueIndex;not null"`
	Email          string         `gorm:"uniqueIndex;not null"`
	Password       string         `gorm:"not null"`
	Verified       bool           `gorm:"default:false"`
	IsProfileSetup bool           `gorm:"default:false"`
	DisplayName    string         `gorm:"not null"`
	Bio            string         `gorm:"type:text"`
	Avatar         string         `gorm:"type:text"`
	CreatedAt      time.Time      `gorm:"autoCreateTime"`
	UpdatedAt      time.Time      `gorm:"autoUpdateTime"`
	DeletedAt      gorm.DeletedAt `gorm:"index"` // optional, if you want soft deletes
}
