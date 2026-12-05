#!/bin/bash

# Railway setup script

set -e

echo "🚂 Setting up Railway project..."

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "Installing Railway CLI..."
    curl -fsSL https://railway.app/install.sh | sh
    export PATH="$HOME/.railway/bin:$PATH"
fi

# Login to Railway
echo "Please login to Railway..."
railway login

# Create new project
echo "Creating new Railway project..."
railway init

# Add PostgreSQL service
echo "Adding PostgreSQL database..."
railway add --database postgresql

# Add Redis service
echo "Adding Redis cache..."
railway add --database redis

# Set environment variables
echo "Setting up environment variables..."

# Copy production env template
cp .env.production .env.railway

echo "📝 Please update .env.railway with your actual values, then run:"
echo "railway variables --file .env.railway"

echo "🔧 To deploy your application:"
echo "railway up"

echo "📊 To view your project:"
echo "railway open"

echo "✅ Railway setup complete!"
echo ""
echo "Next steps:"
echo "1. Update .env.railway with your actual environment variables"
echo "2. Run: railway variables --file .env.railway"
echo "3. Run: railway up"
echo "4. Run: railway run alembic upgrade head"