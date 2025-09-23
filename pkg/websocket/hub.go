package websocket

import (
	"encoding/json"
	"log"

	"github.com/Mickeyy-projects/chat-app/internal/chat"
)

type Message struct {
	SenderID   uint
	ReceiverID uint
	Content    []byte
}

type Hub struct {
	Clients    map[*Client]bool
	Broadcast  chan Message
	Register   chan *Client
	Unregister chan *Client
}

func NewHub() *Hub {
	return &Hub{
		Clients:    make(map[*Client]bool),
		Broadcast:  make(chan Message),
		Register:   make(chan *Client),
		Unregister: make(chan *Client),
	}
}

func (h *Hub) Run() {
	for {
		select {
		case client := <-h.Register:
			h.Clients[client] = true

		case client := <-h.Unregister:
			if _, ok := h.Clients[client]; ok {
				delete(h.Clients, client)
				close(client.Send)
			}

		case msg := <-h.Broadcast:
			// Save message to DB
			savedMsg, err := chat.SaveMessage(msg.SenderID, msg.ReceiverID, string(msg.Content))
			if err != nil {
				log.Println("failed to save message:", err)
				continue
			}

			// Marshal outgoing message
			out, _ := json.Marshal(OutgoingMessage{
				SenderID: savedMsg.SenderID,
				Content:  savedMsg.Content,
			})

			if msg.ReceiverID == 0 {
				// Broadcast
				for client := range h.Clients {
					client.Send <- out
				}
			} else {
				// Private
				for client := range h.Clients {
					if client.UserID == msg.ReceiverID || client.UserID == msg.SenderID {
						client.Send <- out
					}
				}
			}
		}

	}
}
