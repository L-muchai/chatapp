package otp

import (
	"errors"
	"math/rand"
	"time"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
)

func GenerateOTP(userID uint, ip string) (*models.OTPSession, error) {
	code := randomCode(6)
	session := &models.OTPSession{
		UserID:    userID,
		Code:      code,
		ExpiresAt: time.Now().Add(5 * time.Minute),
		IPAddress: ip,
	}

	if err := database.DB.Create(session).Error; err != nil {
		return nil, err
	}

	return session, nil
}

func ValidateOTP(userID uint, code string) error {
	var session models.OTPSession
	err := database.DB.Where("user_id = ? AND code = ? AND used = ?", userID, code, false).
		First(&session).Error
	if err != nil {
		return errors.New("invalid OTP")
	}

	if time.Now().After(session.ExpiresAt) {
		return errors.New("OTP expired")
	}

	// Mark OTP as used
	session.Used = true
	database.DB.Save(&session)

	return nil
}

func randomCode(length int) string {
	const digits = "0123456789"
	rand.Seed(time.Now().UnixNano())
	b := make([]byte, length)
	for i := range b {
		b[i] = digits[rand.Intn(len(digits))]
	}
	return string(b)
}
