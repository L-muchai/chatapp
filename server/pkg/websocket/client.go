package websocket

import (
	"encoding/json"
	"log"
	"time"

	"github.com/MichaelCommitsAt3AM/chat-app/internal/utils"
	"github.com/gorilla/websocket"
)

const (
	writeWait      = 10 * time.Second
	pongWait       = 60 * time.Second
	pingPeriod     = (pongWait * 9) / 10
	maxMessageSize = 512 * 1024 // 512KB
)

type Client struct {
	ID     uint
	Conn   *websocket.Conn
	Send   chan []byte
	Hub    *Hub
	UserID uint
}

type IncomingMessage struct {
	Type       string `json:"type"`
	ReceiverID uint   `json:"receiver_id"`
	Content    string `json:"content"`
	ChatID     int    `json:"chatId"`
	IsTyping   bool   `json:"isTyping"`
}

// NewClient verifies JWT before creating client
func NewClient(conn *websocket.Conn, token string, hub *Hub) (*Client, error) {
	claims, err := utils.VerifyToken(token)
	if err != nil {
		log.Printf("ERROR - Token verification failed: %v", err)
		return nil, err
	}

	client := &Client{
		Conn:   conn,
		Send:   make(chan []byte, 256), // Buffered channel
		Hub:    hub,
		UserID: claims.UserID,
	}

	log.Printf("New client created for user %d", claims.UserID)
	return client, nil
}

func (c *Client) ReadPump() {
	defer func() {
		log.Printf("ReadPump closing for user %d", c.UserID)
		c.Hub.Unregister <- c
		c.Conn.Close()
	}()

	c.Conn.SetReadDeadline(time.Now().Add(pongWait))
	c.Conn.SetPongHandler(func(string) error {
		c.Conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		_, raw, err := c.Conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("ERROR - Unexpected close error for user %d: %v", c.UserID, err)
			}
			break
		}

		log.Printf("DEBUG - Raw message from user %d: %s", c.UserID, string(raw))

		var incoming IncomingMessage
		if err := json.Unmarshal(raw, &incoming); err != nil {
			log.Printf("ERROR - Invalid message format from user %d: %v", c.UserID, err)
			c.sendError("Invalid message format")
			continue
		}

		log.Printf("DEBUG - Parsed message from user %d: Type=%s, ReceiverID=%d",
			c.UserID, incoming.Type, incoming.ReceiverID)

		// Handle different message types
		switch incoming.Type {
		case "authenticate":
			log.Printf("User %d authenticated via WebSocket", c.UserID)
			c.sendAck("authenticated")

		case "typing":
			log.Printf("User %d typing status: %v in chat %d", c.UserID, incoming.IsTyping, incoming.ChatID)
			// Broadcast typing indicator
			typingMsg, _ := json.Marshal(map[string]interface{}{
				"type":     "typing",
				"chatId":   incoming.ChatID,
				"isTyping": incoming.IsTyping,
				"userId":   c.UserID,
			})
			// Send to all clients in this conversation
			for client := range c.Hub.Clients {
				if client.UserID != c.UserID { // Don't send to self
					select {
					case client.Send <- typingMsg:
					default:
					}
				}
			}

		case "message", "": // Empty type defaults to message
			if incoming.ReceiverID == 0 {
				log.Printf("ERROR - Invalid receiver ID from user %d", c.UserID)
				c.sendError("Invalid receiver ID")
				continue
			}

			if incoming.Content == "" {
				log.Printf("ERROR - Empty message content from user %d", c.UserID)
				c.sendError("Message content cannot be empty")
				continue
			}

			log.Printf("Broadcasting message from user %d to user %d", c.UserID, incoming.ReceiverID)

			// Broadcast to hub
			c.Hub.Broadcast <- Message{
				SenderID:   c.UserID,
				ReceiverID: incoming.ReceiverID,
				Content:    []byte(incoming.Content),
			}

		default:
			log.Printf("WARNING - Unknown message type from user %d: %s", c.UserID, incoming.Type)
			c.sendError("Unknown message type: " + incoming.Type)
		}
	}
}

func (c *Client) WritePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.Conn.Close()
		log.Printf("WritePump closed for user %d", c.UserID)
	}()

	for {
		select {
		case message, ok := <-c.Send:
			c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				// Hub closed the channel
				c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			if err := c.Conn.WriteMessage(websocket.TextMessage, message); err != nil {
				log.Printf("ERROR - Write error for user %d: %v", c.UserID, err)
				return
			}

		case <-ticker.C:
			c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// Helper to send error messages to client
func (c *Client) sendError(message string) {
	errMsg, _ := json.Marshal(map[string]string{
		"type":  "error",
		"error": message,
	})
	select {
	case c.Send <- errMsg:
	default:
		log.Printf("WARNING - Could not send error to user %d (channel full)", c.UserID)
	}
}

// Helper to send acknowledgment messages
func (c *Client) sendAck(message string) {
	ackMsg, _ := json.Marshal(map[string]string{
		"type":    "ack",
		"message": message,
	})
	select {
	case c.Send <- ackMsg:
	default:
	}
}
