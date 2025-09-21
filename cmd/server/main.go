package main

import (
	"log"
	"net/http"

	"github.com/Mickeyy-projects/chat-app/config"
	"github.com/Mickeyy-projects/chat-app/internal/auth"
	"github.com/Mickeyy-projects/chat-app/internal/database"
	"github.com/gin-gonic/gin"
)

func main() {
	// Load config
	cfg, err := config.LoadConfig()
	if err != nil {
		log.Fatalf("failed to load config: %v", err)
	}

	database.ConnectDB(cfg)

	// Init router
	router := gin.Default()

	authRoutes := router.Group("/auth")
	{
		authRoutes.POST("/register", auth.RegisterHandler)
		authRoutes.POST("/verify-otp", auth.VerifyOTPHandler)
		authRoutes.POST("/set-profile", auth.SetProfileHandler)
	}

	// Disable trusting all proxies
	if err := router.SetTrustedProxies(nil); err != nil {
		log.Fatalf("failed to set trusted proxies: %v", err)
	}

	// Health check route
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status": "ok",
			"port":   cfg.ServerPort,
		})
	})

	// Start server
	log.Printf("Server running on port %s 🚀", cfg.ServerPort)
	if err := router.Run(":" + cfg.ServerPort); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}
