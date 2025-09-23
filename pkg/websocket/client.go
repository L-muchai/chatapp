package websocket

import (
	"encoding/json"
	"log"

	"github.com/Mickeyy-projects/chat-app/internal/utils"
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
	ReceiverID uint   `json:"receiver_id"`
	Content    string `json:"content"`
}

type OutgoingMessage struct {
	SenderID uint   `json:"sender_id"`
	Content  string `json:"content"`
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

		var incoming IncomingMessage
		if err := json.Unmarshal(raw, &incoming); err != nil {
			log.Println("invalid message format:", err)
			continue
		}

		c.Hub.Broadcast <- Message{
			SenderID:   c.UserID,
			ReceiverID: incoming.ReceiverID,
			Content:    []byte(incoming.Content),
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
