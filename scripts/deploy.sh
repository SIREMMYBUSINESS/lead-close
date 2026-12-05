#!/bin/bash

# Production deployment script for Railway

set -e

echo "🚀 Starting deployment to Railway..."

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Installing..."
    curl -fsSL https://railway.app/install.sh | sh
    export PATH="$HOME/.railway/bin:$PATH"
fi

# Login to Railway (requires RAILWAY_TOKEN environment variable)
if [ -z "$RAILWAY_TOKEN" ]; then
    echo "❌ RAILWAY_TOKEN environment variable not set"
    echo "Please set your Railway token: export RAILWAY_TOKEN=your_token_here"
    exit 1
fi

railway login --token $RAILWAY_TOKEN

# Deploy the application
echo "📦 Deploying application..."
railway up

# Run database migrations
echo "🗄️ Running database migrations..."
railway run alembic upgrade head

# Health check
echo "🏥 Performing health check..."
sleep 10

# Get the deployment URL
DEPLOY_URL=$(railway status --json | jq -r '.deployments[0].url')

if [ "$DEPLOY_URL" != "null" ]; then
    echo "✅ Deployment successful!"
    echo "🌐 Application URL: $DEPLOY_URL"
    
    # Test health endpoint
    if curl -f "$DEPLOY_URL/health" > /dev/null 2>&1; then
        echo "✅ Health check passed"
    else
        echo "⚠️ Health check failed"
    fi
else
    echo "❌ Deployment failed or URL not available"
    exit 1
fi

echo "🎉 Deployment complete!"