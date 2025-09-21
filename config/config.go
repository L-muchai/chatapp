package config

import (
	"log"
	"os"

	"github.com/joho/godotenv"
)

type Config struct {
	ServerPort string
	DbURL      string
}

func LoadConfig() (*Config, error) {
	// Load .env file if exists
	err := godotenv.Load()

	if err != nil {
		log.Printf("Warning: .env file not found, relying on environment variables")
	}

	cfg := &Config{
		ServerPort: getEnv("SERVER_PORT", "8080"),
		DbURL:      getEnv("DATABASE_URL", "postgres://michael:retired@localhost:5432/chatapp"),
	}
	return cfg, nil
}

func getEnv(key, fallback string) string {
	if value, exists := os.LookupEnv(key); exists {
		return value
	}
	return fallback
}
