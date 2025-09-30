package database

import (
	"log"

	"github.com/MichaelCommitsAt3AM/chat-app/config"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

var DB *gorm.DB

func ConnectDB(cfg *config.Config) {
	db, err := gorm.Open(postgres.Open(cfg.DbURL), &gorm.Config{})
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}

	DB = db
	log.Println("Connected to PostgreSQL ✅")

	// Run migrations automatically
	MigrateDB()
}

func MigrateDB() {
	err := DB.AutoMigrate(
		&models.User{},
		&models.Conversation{},
		&models.Message{},
		&models.OTPSession{},
	)
	if err != nil {
		log.Fatalf("failed to migrate database: %v", err)
	}

	log.Println("Database migrated successfully ✅")
}
