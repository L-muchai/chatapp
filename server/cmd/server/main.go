package main

import (
	"log"
	"net/http"

	"github.com/Mickeyy-projects/chat-app/config"
	"github.com/Mickeyy-projects/chat-app/internal/chat" // ✅ if your WebSocketHandler is in internal/chat
	"github.com/Mickeyy-projects/chat-app/internal/database"
	"github.com/Mickeyy-projects/chat-app/internal/middleware"
	"github.com/Mickeyy-projects/chat-app/internal/routes"
	"github.com/Mickeyy-projects/chat-app/pkg/websocket" // ✅ import your websocket package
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

	// ✅ Initialize and run websocket hub
	hub := websocket.NewHub(func(senderID, receiverID uint, content string) (*websocket.SavedMessage, error) {
		msg, err := chat.SaveMessage(senderID, receiverID, content)
		if err != nil {
			return nil, err
		}
		return &websocket.SavedMessage{
			SenderID: msg.SenderID,
			Content:  msg.Content,
		}, nil
	})
	go hub.Run()

	// ✅ Register websocket route
	router.GET("/ws", chat.WebSocketHandler(hub))

	// Auth routes
	authRoutes := router.Group("/auth")
	routes.RegisterAuthRoutes(authRoutes)

	chatRoutes := router.Group(("/chat"))
	chatRoutes.Use(middleware.AuthMiddleware()) // protect with JWT
	{
		chatRoutes.GET("/conversations", chat.GetConversations)
		chatRoutes.GET("/conversations/:id/messages", chat.GetMessages)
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
