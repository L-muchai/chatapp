package websocket

import (
	"encoding/json"
	"log"
)

type Message struct {
	SenderID       uint
	ReceiverID     uint
	Content        []byte
	ConversationID uint // Add this to track which conversation the message belongs to
}

type OutgoingMessage struct {
	Type           string `json:"type"` // "new_message"
	SenderID       uint   `json:"sender_id"`
	ReceiverID     uint   `json:"receiver_id"`
	Content        string `json:"content"`
	ConversationID uint   `json:"conversationId"` // Match frontend expectation
	MessageID      uint   `json:"message_id"`
}

// Function type for saving messages - update to return more info
type MessageSaver func(senderID, receiverID uint, content string) (*SavedMessage, error)

// SavedMessage returned from the MessageSaver
type SavedMessage struct {
	ID             uint
	SenderID       uint
	ReceiverID     uint
	Content        string
	ConversationID uint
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
			log.Printf("Client registered: UserID=%d, Total clients=%d", client.UserID, len(h.Clients))

		case client := <-h.Unregister:
			if _, ok := h.Clients[client]; ok {
				delete(h.Clients, client)
				close(client.Send)
				log.Printf("Client unregistered: UserID=%d, Total clients=%d", client.UserID, len(h.Clients))
			}

		case msg := <-h.Broadcast:
			log.Printf("Broadcasting message: SenderID=%d, ReceiverID=%d, Content=%s",
				msg.SenderID, msg.ReceiverID, string(msg.Content))

			// Save the message to database
			savedMsg, err := h.SaveMessage(msg.SenderID, msg.ReceiverID, string(msg.Content))
			if err != nil {
				log.Printf("ERROR - Failed to save message: %v", err)
				continue
			}

			log.Printf("Message saved: ID=%d, ConversationID=%d", savedMsg.ID, savedMsg.ConversationID)

			// Create outgoing message with proper type for frontend
			out, err := json.Marshal(OutgoingMessage{
				Type:           "new_message",
				SenderID:       savedMsg.SenderID,
				ReceiverID:     savedMsg.ReceiverID,
				Content:        savedMsg.Content,
				ConversationID: savedMsg.ConversationID,
				MessageID:      savedMsg.ID,
			})
			if err != nil {
				log.Printf("ERROR - Failed to marshal message: %v", err)
				continue
			}

			// Send to both sender and receiver
			sentCount := 0
			for client := range h.Clients {
				// Send to receiver and sender
				if client.UserID == msg.ReceiverID || client.UserID == msg.SenderID {
					select {
					case client.Send <- out:
						sentCount++
						log.Printf("Message sent to user %d", client.UserID)
					default:
						log.Printf("WARNING - Failed to send to user %d (channel full)", client.UserID)
						// Client is slow, remove them
						close(client.Send)
						delete(h.Clients, client)
					}
				}
			}
			log.Printf("Message sent to %d clients", sentCount)
		}
	}
}
