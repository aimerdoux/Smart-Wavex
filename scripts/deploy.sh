#!/bin/bash

# Smart Wallet Application - Deployment Script
# This script handles deployment to various platforms

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BUILD_DIR="$PROJECT_ROOT/.next"
BACKUP_DIR="$PROJECT_ROOT/backups"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Default values
PLATFORM=""
ENVIRONMENT="production"
SKIP_TESTS=false
SKIP_BUILD=false
BACKUP=true
VERBOSE=false

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo -e "${CYAN}[STEP]${NC} $1"
}

# Help function
show_help() {
    cat << EOF
Smart Wallet Application Deployment Script

Usage: $0 [OPTIONS]

Options:
    -p, --platform PLATFORM    Deployment platform (vercel, netlify, aws, docker, self-hosted)
    -e, --environment ENV       Environment (production, staging, development) [default: production]
    -s, --skip-tests           Skip running tests
    -b, --skip-build           Skip building the application
    --no-backup                Skip creating backup
    -v, --verbose              Enable verbose output
    -h, --help                 Show this help message

Platforms:
    vercel                     Deploy to Vercel
    netlify                    Deploy to Netlify
    aws                        Deploy to AWS (requires AWS CLI)
    docker                     Build and push Docker image
    self-hosted               Deploy to self-hosted server

Examples:
    $0 --platform vercel
    $0 --platform aws --environment staging
    $0 --platform docker --skip-tests

EOF
}

# Parse command line arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -p|--platform)
                PLATFORM="$2"
                shift 2
                ;;
            -e|--environment)
                ENVIRONMENT="$2"
                shift 2
                ;;
            -s|--skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            -b|--skip-build)
                SKIP_BUILD=true
                shift
                ;;
            --no-backup)
                BACKUP=false
                shift
                ;;
            -v|--verbose)
                VERBOSE=true
                shift
                ;;
            -h|--help)
                show_help
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
}

# Validate requirements
validate_requirements() {
    print_step "Validating requirements..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    # Platform-specific checks
    case $PLATFORM in
        vercel)
            if ! command -v vercel &> /dev/null; then
                print_error "Vercel CLI is not installed. Run: npm install -g vercel"
                exit 1
            fi
            ;;
        netlify)
            if ! command -v netlify &> /dev/null; then
                print_error "Netlify CLI is not installed. Run: npm install -g netlify-cli"
                exit 1
            fi
            ;;
        aws)
            if ! command -v aws &> /dev/null; then
                print_error "AWS CLI is not installed"
                exit 1
            fi
            ;;
        docker)
            if ! command -v docker &> /dev/null; then
                print_error "Docker is not installed"
                exit 1
            fi
            ;;
    esac
    
    print_success "Requirements validated"
}

# Create backup
create_backup() {
    if [ "$BACKUP" = false ]; then
        print_status "Skipping backup creation"
        return
    fi
    
    print_step "Creating backup..."
    
    mkdir -p "$BACKUP_DIR"
    
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    BACKUP_FILE="$BACKUP_DIR/backup_${ENVIRONMENT}_${TIMESTAMP}.tar.gz"
    
    # Create backup excluding node_modules and build artifacts
    tar -czf "$BACKUP_FILE" \
        --exclude=node_modules \
        --exclude=.next \
        --exclude=.vercel \
        --exclude=.netlify \
        --exclude=dist \
        --exclude=build \
        --exclude=logs \
        --exclude=temp \
        --exclude=backups \
        -C "$PROJECT_ROOT" .
    
    print_success "Backup created: $BACKUP_FILE"
}

# Run tests
run_tests() {
    if [ "$SKIP_TESTS" = true ]; then
        print_status "Skipping tests"
        return
    fi
    
    print_step "Running tests..."
    
    cd "$PROJECT_ROOT"
    
    # Run linting
    npm run lint
    
    # Run type checking
    npm run type-check
    
    # Run unit tests
    if npm run test:ci &> /dev/null; then
        npm run test:ci
    else
        print_warning "No test:ci script found, running test instead"
        npm test
    fi
    
    print_success "Tests completed"
}

# Build application
build_application() {
    if [ "$SKIP_BUILD" = true ]; then
        print_status "Skipping build"
        return
    fi
    
    print_step "Building application..."
    
    cd "$PROJECT_ROOT"
    
    # Set environment
    export NODE_ENV="$ENVIRONMENT"
    
    # Install dependencies
    npm ci --only=production
    
    # Build the application
    npm run build
    
    print_success "Build completed"
}

# Deploy to Vercel
deploy_vercel() {
    print_step "Deploying to Vercel..."
    
    cd "$PROJECT_ROOT"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        vercel --prod
    else
        vercel
    fi
    
    print_success "Deployed to Vercel"
}

# Deploy to Netlify
deploy_netlify() {
    print_step "Deploying to Netlify..."
    
    cd "$PROJECT_ROOT"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        netlify deploy --prod --dir=out
    else
        netlify deploy --dir=out
    fi
    
    print_success "Deployed to Netlify"
}

# Deploy to AWS
deploy_aws() {
    print_step "Deploying to AWS..."
    
    # This is a simplified example - adjust based on your AWS setup
    cd "$PROJECT_ROOT"
    
    # Build for static export if needed
    npm run build
    npm run export
    
    # Sync to S3 (example)
    aws s3 sync out/ s3://your-bucket-name --delete
    
    # Invalidate CloudFront cache (if using CloudFront)
    # aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"
    
    print_success "Deployed to AWS"
}

# Deploy with Docker
deploy_docker() {
    print_step "Building and pushing Docker image..."
    
    cd "$PROJECT_ROOT"
    
    # Build Docker image
    DOCKER_TAG="smart-wallet-app:${ENVIRONMENT}-$(date +%Y%m%d%H%M%S)"
    docker build -t "$DOCKER_TAG" .
    
    # Tag as latest for the environment
    docker tag "$DOCKER_TAG" "smart-wallet-app:${ENVIRONMENT}-latest"
    
    # Push to registry (adjust registry URL as needed)
    if [ -n "$DOCKER_REGISTRY" ]; then
        docker tag "$DOCKER_TAG" "${DOCKER_REGISTRY}/${DOCKER_TAG}"
        docker push "${DOCKER_REGISTRY}/${DOCKER_TAG}"
        
        docker tag "$DOCKER_TAG" "${DOCKER_REGISTRY}/smart-wallet-app:${ENVIRONMENT}-latest"
        docker push "${DOCKER_REGISTRY}/smart-wallet-app:${ENVIRONMENT}-latest"
    fi
    
    print_success "Docker image built and pushed"
}

# Deploy to self-hosted server
deploy_self_hosted() {
    print_step "Deploying to self-hosted server..."
    
    # This is a template - adjust based on your server setup
    if [ -z "$DEPLOY_HOST" ] || [ -z "$DEPLOY_USER" ] || [ -z "$DEPLOY_PATH" ]; then
        print_error "Self-hosted deployment requires DEPLOY_HOST, DEPLOY_USER, and DEPLOY_PATH environment variables"
        exit 1
    fi
    
    cd "$PROJECT_ROOT"
    
    # Create deployment package
    tar -czf deploy.tar.gz \
        --exclude=node_modules \
        --exclude=.git \
        --exclude=logs \
        --exclude=temp \
        --exclude=backups \
        .
    
    # Copy to server
    scp deploy.tar.gz "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}/"
    
    # Extract and restart on server
    ssh "${DEPLOY_USER}@${DEPLOY_HOST}" << EOF
        cd ${DEPLOY_PATH}
        tar -xzf deploy.tar.gz
        npm ci --only=production
        npm run build
        pm2 restart smart-wallet-app || pm2 start npm --name "smart-wallet-app" -- start
EOF
    
    # Cleanup
    rm deploy.tar.gz
    
    print_success "Deployed to self-hosted server"
}

# Main deployment function
deploy() {
    case $PLATFORM in
        vercel)
            deploy_vercel
            ;;
        netlify)
            deploy_netlify
            ;;
        aws)
            deploy_aws
            ;;
        docker)
            deploy_docker
            ;;
        self-hosted)
            deploy_self_hosted
            ;;
        *)
            print_error "Unknown platform: $PLATFORM"
            print_error "Supported platforms: vercel, netlify, aws, docker, self-hosted"
            exit 1
            ;;
    esac
}

# Post-deployment tasks
post_deployment() {
    print_step "Running post-deployment tasks..."
    
    # Health check (if applicable)
    if [ -n "$HEALTH_CHECK_URL" ]; then
        print_status "Performing health check..."
        if curl -f "$HEALTH_CHECK_URL" &> /dev/null; then
            print_success "Health check passed"
        else
            print_warning "Health check failed"
        fi
    fi
    
    # Notify (if configured)
    if [ -n "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"Smart Wallet App deployed to $PLATFORM ($ENVIRONMENT)\"}" \
            "$SLACK_WEBHOOK_URL"
    fi
    
    print_success "Post-deployment tasks completed"
}

# Main function
main() {
    echo "🚀 Smart Wallet Application Deployment"
    echo "======================================"
    
    if [ -z "$PLATFORM" ]; then
        print_error "Platform is required. Use --platform option."
        show_help
        exit 1
    fi
    
    print_status "Deploying to $PLATFORM ($ENVIRONMENT environment)"
    
    validate_requirements
    create_backup
    run_tests
    build_application
    deploy
    post_deployment
    
    echo ""
    print_success "🎉 Deployment completed successfully!"
    echo ""
}

# Parse arguments and run
parse_args "$@"
main