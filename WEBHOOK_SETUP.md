# 🔗 Webhook Integration Setup Guide

## Step 1: Get ngrok Authtoken

1. Go to [ngrok.com](https://ngrok.com) and create a free account
2. Navigate to [Your Authtoken](https://dashboard.ngrok.com/get-started/your-authtoken)
3. Copy your authtoken
4. Run: `ngrok config add-authtoken YOUR_ACTUAL_TOKEN_HERE`

## Step 2: Start ngrok Tunnel

```bash
# Start ngrok to expose your CI/CD server
ngrok http 8000

# You'll see output like:
# Forwarding: https://abc123.ngrok.io -> http://localhost:8000
```

## Step 3: Configure GitHub Webhook

1. Go to your GitHub repository
2. Navigate to **Settings** → **Webhooks** → **Add webhook**
3. Set **Payload URL**: `https://your-ngrok-url.ngrok.io/webhook`
4. Set **Content type**: `application/json`
5. Select **Just the push event**
6. Click **Add webhook**

## Step 4: Test the Integration

1. Make a commit and push to your repository
2. Check your CI/CD dashboard for the new job
3. View the logs to see the automated build process

## Alternative: Manual Testing

If you don't want to set up ngrok right now, you can test the webhook endpoint manually:

```bash
# Test webhook endpoint directly
curl -X POST http://localhost:8000/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "repository": {
      "clone_url": "https://github.com/your-username/your-repo.git"
    },
    "ref": "refs/heads/main",
    "head_commit": {
      "id": "abc123",
      "message": "Test commit"
    },
    "pusher": {
      "name": "Your Name"
    }
  }'
```

## Security Enhancement (Optional)

Add webhook signature verification to your backend for production use.
