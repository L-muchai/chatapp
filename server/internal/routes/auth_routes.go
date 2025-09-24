// auth_routes.go
package routes

import (
	"net/http"

	"github.com/Mickeyy-projects/chat-app/internal/auth"
	"github.com/Mickeyy-projects/chat-app/internal/database"
	"github.com/Mickeyy-projects/chat-app/internal/middleware"
	"github.com/Mickeyy-projects/chat-app/internal/models"
	"github.com/gin-gonic/gin"
)

// RegisterAuthRoutes sets up all authentication-related routes.
func RegisterAuthRoutes(router *gin.RouterGroup) {
	router.POST("/register", auth.RegisterHandler)
	router.POST("/login", auth.LoginHandler)
	router.POST("/verify-otp", auth.VerifyOTPHandler)
	router.POST("/set-profile", auth.SetProfileHandler)

	// ✅ NEW: return the authenticated user
	router.GET("/me", middleware.AuthMiddleware(), func(c *gin.Context) {
		userID := c.GetUint("userID") // pulled from AuthMiddleware

		var user models.User
		if err := database.DB.First(&user, userID).Error; err != nil {
			c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
			return
		}

		// ⚡ Optional: omit sensitive fields
		user.Password = ""
		c.JSON(http.StatusOK, user)
	})
}
