# Security Configuration Guide

This guide explains how to configure security features for your CI/CD Automation Server.

## Webhook Security

### 1. Signature Verification

The server now supports GitHub webhook signature verification for enhanced security.

**Setup:**
1. In your GitHub repository, go to Settings → Webhooks
2. Set a secret token when creating the webhook
3. Add the same secret to your `.env` file:
   ```
   WEBHOOK_SECRET=your-webhook-secret-key
   ```

**How it works:**
- GitHub signs each webhook payload with your secret
- The server verifies the signature before processing
- Invalid signatures are rejected with 401 Unauthorized

### 2. Rate Limiting

Built-in rate limiting protects against webhook spam:
- **Default:** 5 requests per minute per IP
- **Configurable:** Modify `RateLimiter` parameters in `webhook_security.py`

## Email Notifications

### Gmail Setup (Recommended)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password:**
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"

3. **Configure Environment Variables:**
   ```env
   SMTP_SERVER=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USERNAME=your-email@gmail.com
   SMTP_PASSWORD=your-16-character-app-password
   FROM_EMAIL=your-email@gmail.com
   NOTIFICATION_EMAIL=recipient@example.com
   ```

### Other Email Providers

**Outlook/Hotmail:**
```env
SMTP_SERVER=smtp-mail.outlook.com
SMTP_PORT=587
```

**Yahoo:**
```env
SMTP_SERVER=smtp.mail.yahoo.com
SMTP_PORT=587
```

**Custom SMTP:**
```env
SMTP_SERVER=your-smtp-server.com
SMTP_PORT=587
```

## Security Best Practices

### 1. Environment Variables
- Never commit `.env` files to version control
- Use strong, unique secrets
- Rotate secrets regularly

### 2. Network Security
- Use HTTPS in production
- Configure firewall rules
- Limit webhook source IPs if possible

### 3. Access Control
- Implement authentication (planned feature)
- Use role-based permissions
- Monitor access logs

### 4. Webhook Security
- Always use signature verification
- Validate payload structure
- Log suspicious requests

## Testing Security Features

### Test Webhook Security
```bash
# Test without signature (should fail)
curl -X POST http://localhost:8000/webhook \
  -H "Content-Type: application/json" \
  -d '{"repository": {"clone_url": "https://github.com/user/repo.git"}}'

# Test with invalid signature (should fail)
curl -X POST http://localhost:8000/webhook \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=invalid" \
  -d '{"repository": {"clone_url": "https://github.com/user/repo.git"}}'
```

### Test Rate Limiting
```bash
# Send multiple requests quickly (should be rate limited)
for i in {1..10}; do
  curl -X POST http://localhost:8000/webhook \
    -H "Content-Type: application/json" \
    -d '{"repository": {"clone_url": "https://github.com/user/repo.git"}}'
done
```

### Test Email Notifications
1. Configure email settings in `.env`
2. Trigger a job completion
3. Check recipient email for notification

## Monitoring and Logging

### Security Events Logged:
- Invalid webhook signatures
- Rate limit violations
- Failed authentication attempts
- Suspicious payload structures

### Log Locations:
- Application logs: Console output
- Security events: Included in main logs
- Email delivery: SMTP logs

## Troubleshooting

### Common Issues:

**Webhook signature verification fails:**
- Check secret matches GitHub webhook configuration
- Ensure payload is sent as raw bytes
- Verify Content-Type header

**Email notifications not working:**
- Verify SMTP credentials
- Check app password (not regular password)
- Test SMTP connection manually
- Check spam folder

**Rate limiting too strict:**
- Adjust parameters in `webhook_security.py`
- Consider IP whitelisting for trusted sources

## Future Security Enhancements

Planned security features:
- JWT-based authentication
- Role-based access control
- API key management
- Audit logging
- IP whitelisting
- Request signing for API calls

## Security Checklist

- [ ] Webhook secret configured
- [ ] Email notifications tested
- [ ] Rate limiting verified
- [ ] HTTPS enabled (production)
- [ ] Firewall configured
- [ ] Secrets rotated regularly
- [ ] Monitoring enabled
- [ ] Backup strategy implemented
