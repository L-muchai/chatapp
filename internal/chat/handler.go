package chat

import (
	"net/http"

	"github.com/Mickeyy-projects/chat-app/pkg/websocket" // your custom package
	"github.com/gin-gonic/gin"
	gorilla "github.com/gorilla/websocket" // alias Gorilla
)

var upgrader = gorilla.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

func WebSocketHandler(hub *websocket.Hub) gin.HandlerFunc {
	return func(c *gin.Context) {
		token := c.Query("token")
		if token == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
			return
		}

		conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to upgrade"})
			return
		}

		client, err := websocket.NewClient(conn, token, hub) // your custom NewClient
		if err != nil {
			conn.WriteMessage(gorilla.CloseMessage, gorilla.FormatCloseMessage(
				gorilla.ClosePolicyViolation, "invalid token"))
			conn.Close()
			return
		}

		hub.Register <- client

		go client.WritePump()
		go client.ReadPump()
	}
}
