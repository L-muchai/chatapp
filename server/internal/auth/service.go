package auth

import (
	"errors"
	"fmt"
	"math/rand"
	"strings"
	"time"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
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

func Login(email, password string) (*models.User, error) {
	user, err := GetUserByEmail(email)
	if err != nil {
		return nil, fmt.Errorf("user not found")
	}

	if !user.Verified {
		return nil, fmt.Errorf("account not verified")
	}

	if !CheckPasswordHash(password, user.Password) {
		return nil, fmt.Errorf("invalid credentials")
	}

	return user, nil
}

func RegisterUser(email, password string) (*models.User, error) {
	normalizedEmail := strings.ToLower(strings.TrimSpace(email))

	if existingUser, _ := GetUserByEmail(normalizedEmail); existingUser != nil {
		return nil, fmt.Errorf("email already in use")
	}

	hashed, err := HashPassword(password)
	if err != nil {
		return nil, err
	}

	user := &models.User{
		Email:    normalizedEmail,
		Password: hashed,
		Verified: false,
		Username: RandomUsername(), // <- assign random username to avoid duplicates
	}

	if err := CreateUser(user); err != nil {
		fmt.Println("CreateUser error:", err)
		return nil, fmt.Errorf("failed to create user")
	}

	return user, nil
}

func SetProfile(user *models.User, username, displayName string) error {
	if !user.Verified {
		return errors.New("account not verified")
	}

	user.Username = username
	user.DisplayName = displayName

	return UpdateUser(user)
}

func RandomUsername() string {
	rand.Seed(time.Now().UnixNano())
	const letters = "abcdefghijklmnopqrstuvwxyz0123456789"
	b := make([]byte, 8)
	for i := range b {
		b[i] = letters[rand.Intn(len(letters))]
	}
	return "user_" + string(b)
}

func GetUserByID(id uint) (*models.User, error) {
	var user models.User
	if err := database.DB.Where("id = ?", id).First(&user).Error; err != nil {
		return nil, err
	}
	return &user, nil
}

func GetUserByUsername(username string) (*models.User, error) {
	var user models.User
	if err := database.DB.Where("username = ?", username).First(&user).Error; err != nil {
		return nil, err
	}
	return &user, nil
}
