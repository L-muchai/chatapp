// routes/chat_routes.go
package routes

import (
	"github.com/MichaelCommitsAt3AM/chat-app/internal/chat"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/middleware"
	"github.com/gin-gonic/gin"
)

// RegisterChatRoutes sets up all chat-related routes
func RegisterChatRoutes(router *gin.RouterGroup) {
	router.Use(middleware.AuthMiddleware())
	{
		router.GET("/conversations", chat.GetConversations)
		router.GET("/conversations/:id/messages", chat.GetMessages)
		router.GET("/search", chat.SearchUsersHandler)
	}
}
