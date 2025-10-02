// auth_routes.go
package routes

import (
	"net/http"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/auth"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/database"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/middleware"
	"github.com/MichaelCommitsAt3AM/chat-app/internal/models"
	"github.com/gin-gonic/gin"
)

// RegisterAuthRoutes sets up all authentication-related routes.
func RegisterAuthRoutes(router *gin.RouterGroup) {
	// Public routes (no authentication required)
	router.POST("/register", auth.RegisterHandler)
	router.POST("/login", auth.LoginHandler)
	router.POST("/verify-otp", auth.VerifyOTPHandler)

	// Protected routes (require JWT authentication)
	router.POST("/profile-setup", middleware.AuthMiddleware(), auth.SetProfileHandler)
	router.PUT("/profile", middleware.AuthMiddleware(), auth.UpdateProfileHandler)

	// ✅ Return the authenticated user
	router.GET("/me", middleware.AuthMiddleware(), func(c *gin.Context) {
		userID, exists := c.Get("userID")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
			return
		}

		var user models.User
		if err := database.DB.First(&user, userID.(uint)).Error; err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}

		// ⚡ Optional: omit sensitive fields
		user.Password = ""
		c.JSON(http.StatusOK, user)
	})
}
