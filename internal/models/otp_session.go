package models

import (
	"time"

	"gorm.io/gorm"
)

type OTPSession struct {
	ID        uint           `gorm:"primaryKey"`
	UserID    uint           `gorm:"not null"`       // link to the user
	Code      string         `gorm:"not null"`       // the OTP code
	Used      bool           `gorm:"default:false"`  // whether this OTP has been used
	ExpiresAt time.Time      `gorm:"not null"`       // OTP expiration time
	CreatedAt time.Time      `gorm:"autoCreateTime"` // when the OTP was generated
	UpdatedAt time.Time      `gorm:"autoUpdateTime"` // optional, updated when marked used
	IPAddress string         `gorm:"size:45"`        // optional, IP address of request
	Attempts  uint           `gorm:"default:0"`      // optional, failed attempts
	DeletedAt gorm.DeletedAt `gorm:"index"`          // optional, soft delete
}
