#!/bin/bash

# Smart Wallet Application - Development Setup Script
# This script sets up the development environment for the Smart Wallet application

set -e

echo "🚀 Setting up Smart Wallet Application Development Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Check if required tools are installed
check_requirements() {
    print_status "Checking requirements..."
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18 or later."
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18 or later is required. Current version: $(node -v)"
        exit 1
    fi
    
    # Check npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed."
        exit 1
    fi
    
    # Check Docker (optional)
    if command -v docker &> /dev/null; then
        print_success "Docker found: $(docker --version)"
    else
        print_warning "Docker not found. Docker setup will be skipped."
    fi
    
    # Check Git
    if ! command -v git &> /dev/null; then
        print_warning "Git not found. Version control features may not work."
    fi
    
    print_success "Requirements check completed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    if [ -f "package-lock.json" ]; then
        npm ci
    else
        npm install
    fi
    
    print_success "Dependencies installed"
}

# Setup environment files
setup_environment() {
    print_status "Setting up environment files..."
    
    if [ ! -f ".env.local" ]; then
        if [ -f ".env.local.example" ]; then
            cp .env.local.example .env.local
            print_success "Created .env.local from example"
            print_warning "Please update .env.local with your actual values"
        else
            print_warning ".env.local.example not found. Please create .env.local manually"
        fi
    else
        print_warning ".env.local already exists. Skipping..."
    fi
}

# Setup database (if using Docker)
setup_database() {
    if command -v docker &> /dev/null && command -v docker-compose &> /dev/null; then
        print_status "Setting up database with Docker..."
        
        # Start only database services
        docker-compose up -d db redis
        
        # Wait for database to be ready
        print_status "Waiting for database to be ready..."
        sleep 10
        
        # Run database migrations (if they exist)
        if [ -f "prisma/schema.prisma" ]; then
            print_status "Running database migrations..."
            npx prisma migrate dev
            npx prisma generate
        fi
        
        print_success "Database setup completed"
    else
        print_warning "Docker not available. Please setup database manually"
    fi
}

# Generate SSL certificates for development
generate_ssl_certs() {
    print_status "Generating SSL certificates for development..."
    
    mkdir -p nginx/ssl
    
    if command -v openssl &> /dev/null; then
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout nginx/ssl/key.pem \
            -out nginx/ssl/cert.pem \
            -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"
        
        print_success "SSL certificates generated"
    else
        print_warning "OpenSSL not found. SSL certificates not generated"
    fi
}

# Setup Git hooks (if Git is available)
setup_git_hooks() {
    if command -v git &> /dev/null && [ -d ".git" ]; then
        print_status "Setting up Git hooks..."
        
        # Create pre-commit hook
        cat > .git/hooks/pre-commit << 'EOF'
#!/bin/sh
# Run linting and type checking before commit
npm run lint
npm run type-check
EOF
        
        chmod +x .git/hooks/pre-commit
        print_success "Git hooks setup completed"
    fi
}

# Create necessary directories
create_directories() {
    print_status "Creating necessary directories..."
    
    mkdir -p logs
    mkdir -p uploads
    mkdir -p temp
    mkdir -p backups
    
    print_success "Directories created"
}

# Install global tools
install_global_tools() {
    print_status "Installing global development tools..."
    
    # Install useful global packages
    npm install -g @next/codemod
    
    print_success "Global tools installed"
}

# Main setup function
main() {
    echo "🎯 Smart Wallet Application Development Setup"
    echo "============================================="
    
    check_requirements
    install_dependencies
    setup_environment
    create_directories
    generate_ssl_certs
    setup_database
    setup_git_hooks
    install_global_tools
    
    echo ""
    echo "🎉 Development environment setup completed!"
    echo ""
    echo "Next steps:"
    echo "1. Update .env.local with your API keys and configuration"
    echo "2. Run 'npm run dev' to start the development server"
    echo "3. Visit http://localhost:3000 to see your application"
    echo ""
    echo "Available commands:"
    echo "  npm run dev          - Start development server"
    echo "  npm run build        - Build for production"
    echo "  npm run test         - Run tests"
    echo "  npm run lint         - Run linting"
    echo "  npm run type-check   - Run TypeScript type checking"
    echo ""
    echo "Docker commands:"
    echo "  docker-compose up    - Start all services"
    echo "  docker-compose down  - Stop all services"
    echo ""
}

# Run main function
main "$@"