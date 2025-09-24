package websocket

import (
	"encoding/json"
	"log"
)

type Message struct {
	SenderID   uint
	ReceiverID uint
	Content    []byte
}

type OutgoingMessage struct {
	SenderID uint   `json:"sender_id"`
	Content  string `json:"content"`
}

// Function type for saving messages
type MessageSaver func(senderID, receiverID uint, content string) (*SavedMessage, error)

// SavedMessage returned from the MessageSaver
type SavedMessage struct {
	SenderID uint
	Content  string
}

type Hub struct {
	Clients     map[*Client]bool
	Broadcast   chan Message
	Register    chan *Client
	Unregister  chan *Client
	SaveMessage MessageSaver
}

func NewHub(save MessageSaver) *Hub {
	return &Hub{
		Clients:     make(map[*Client]bool),
		Broadcast:   make(chan Message),
		Register:    make(chan *Client),
		Unregister:  make(chan *Client),
		SaveMessage: save,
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
			// Use the injected save function
			savedMsg, err := h.SaveMessage(msg.SenderID, msg.ReceiverID, string(msg.Content))
			if err != nil {
				log.Println("failed to save message:", err)
				continue
			}

			out, _ := json.Marshal(OutgoingMessage{
				SenderID: savedMsg.SenderID,
				Content:  savedMsg.Content,
			})

			for client := range h.Clients {
				if msg.ReceiverID == 0 ||
					client.UserID == msg.ReceiverID ||
					client.UserID == msg.SenderID {
					client.Send <- out
				}
			}
		}
	}
}
