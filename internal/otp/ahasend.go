package otp

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
)

type AhasendPayload struct {
	To      string `json:"to"`
	Subject string `json:"subject"`
	Body    string `json:"body"`
}

func SendEmail(to, code string) error {
	apiKey := os.Getenv("AHASEND_API_KEY")
	if apiKey == "" {
		return fmt.Errorf("ahasend API key not set")
	}

	url := "https://api.ahasend.com/v1/email/send"

	payload := AhasendPayload{
		To:      to,
		Subject: "Your OTP Code",
		Body:    fmt.Sprintf("Your OTP code is: %s. It will expire in 5 minutes.", code),
	}

	data, err := json.Marshal(payload)
	if err != nil {
		return err
	}

	req, err := http.NewRequest("POST", url, bytes.NewBuffer(data))
	if err != nil {
		return err
	}

	req.Header.Set("Authorization", "Bearer "+apiKey)
	req.Header.Set("Content-Type", "application/json")

	client := &http.Client{}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK && resp.StatusCode != http.StatusAccepted {
		return fmt.Errorf("ahasend API returned status %d", resp.StatusCode)
	}

	return nil
}
