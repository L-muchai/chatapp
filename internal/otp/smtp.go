package otp

import (
	"fmt"
	"net/smtp"
	"os"
)

func SendEmailSMTP(to, code string) error {
	from := os.Getenv("GMAIL_EMAIL")
	password := os.Getenv("GMAIL_PASSWORD")

	smtpHost := "smtp.gmail.com"
	smtpPort := "587"

	subject := "Subject: Your OTP Code\n"
	body := fmt.Sprintf("Your OTP code is: %s. It will expire in 5 minutes.", code)

	msg := []byte(subject + "\n" + body)

	auth := smtp.PlainAuth("", from, password, smtpHost)

	err := smtp.SendMail(smtpHost+":"+smtpPort, auth, from, []string{to}, msg)
	if err != nil {
		return fmt.Errorf("failed to send email: %w", err)
	}

	return nil
}
