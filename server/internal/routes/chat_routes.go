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
		router.POST("/conversations/:id/read", chat.MarkMessagesAsReadHandler)
		router.GET("/search", chat.SearchUsersHandler)
		router.POST("/chats", chat.CreateChatHandler)
	}
}
