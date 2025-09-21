package auth

import (
	"errors"
	"github.com/Mickeyy-projects/chat-app/internal/models"
	"golang.org/x/crypto/bcrypt"
)

func HashPassword(password string) (string, error) {
	bytes, err := bcrypt.GenerateFromPassword([]byte(password), 12)
	return string(bytes), err
}

func CheckPasswordHash(password, hash string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
	return err == nil
}

func RegisterUser(email, password string) (*models.User, error) {
	hashed, err := HashPassword(password)
	if err != nil {
		return nil, err
	}

	user := &models.User{
		Email:    email,
		Password: hashed,
		Verified: false,
	}

	if err := CreateUser(user); err != nil {
		return nil, err
	}

	return user, nil
}

func SetProfile(user *models.User, username, displayName string) error {
	if user.Verified == false {
		return errors.New("account not verified")
	}

	user.Username = username
	user.DisplayName = displayName

	return UpdateUser(user)
}
