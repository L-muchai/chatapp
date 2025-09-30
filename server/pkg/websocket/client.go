package websocket

import (
	"encoding/json"
	"log"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/utils"
	"github.com/gorilla/websocket"
)

type Client struct {
	ID     uint
	Conn   *websocket.Conn
	Send   chan []byte
	Hub    *Hub
	UserID uint
}

type IncomingMessage struct {
	Type       string `json:"type"` // ADD THIS
	ReceiverID uint   `json:"receiver_id"`
	Content    string `json:"content"`
}

// NewClient verifies JWT before creating client
func NewClient(conn *websocket.Conn, token string, hub *Hub) (*Client, error) {
	claims, err := utils.VerifyToken(token)
	if err != nil {
		return nil, err
	}

	client := &Client{
		Conn:   conn,
		Send:   make(chan []byte),
		Hub:    hub,
		UserID: claims.UserID,
	}
	return client, nil
}

func (c *Client) ReadPump() {
	defer func() {
		c.Hub.Unregister <- c
		c.Conn.Close()
	}()
	for {
		_, raw, err := c.Conn.ReadMessage()
		if err != nil {
			log.Println("read error:", err)
			break
		}

		log.Printf("DEBUG - Raw message received: %s", string(raw))

		var incoming IncomingMessage
		if err := json.Unmarshal(raw, &incoming); err != nil {
			log.Println("invalid message format:", err)
			continue
		}

		log.Printf("DEBUG - Parsed message: Type=%s, ReceiverID=%d, Content=%s",
			incoming.Type, incoming.ReceiverID, incoming.Content)

		// Handle different message types
		switch incoming.Type {
		case "authenticate":
			// Just log, authentication already happened via JWT
			log.Printf("User %d authenticated via WebSocket", c.UserID)
			continue

		case "typing":
			// Handle typing indicators if needed
			log.Printf("User %d is typing", c.UserID)
			continue

		default:
			// Treat as regular message
			// Validate receiver exists and is not zero
			if incoming.ReceiverID == 0 {
				log.Printf("ERROR - Invalid receiver ID: 0 from user %d", c.UserID)
				c.Conn.WriteJSON(map[string]string{
					"error": "Invalid receiver ID",
				})
				continue
			}

			// Broadcast to receiver
			c.Hub.Broadcast <- Message{
				SenderID:   c.UserID,
				ReceiverID: incoming.ReceiverID,
				Content:    []byte(incoming.Content),
			}
		}
	}
}

func (c *Client) WritePump() {
	for msg := range c.Send {
		if err := c.Conn.WriteMessage(websocket.TextMessage, msg); err != nil {
			log.Println("write error:", err)
			break
		}
	}
}
