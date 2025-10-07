# Smart Wallet Application - Development Setup Script (PowerShell)
# This script sets up the development environment for the Smart Wallet application

param(
    [switch]$SkipDocker,
    [switch]$SkipSSL,
    [switch]$Verbose
)

$ErrorActionPreference = "Stop"

# Colors for output
$Colors = @{
    Red = "Red"
    Green = "Green"
    Yellow = "Yellow"
    Blue = "Blue"
    Cyan = "Cyan"
}

function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor $Colors.Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor $Colors.Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor $Colors.Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor $Colors.Red
}

function Test-Command {
    param([string]$Command)
    try {
        Get-Command $Command -ErrorAction Stop | Out-Null
        return $true
    }
    catch {
        return $false
    }
}

function Test-Requirements {
    Write-Status "Checking requirements..."
    
    # Check Node.js
    if (-not (Test-Command "node")) {
        Write-Error "Node.js is not installed. Please install Node.js 18 or later."
        exit 1
    }
    
    $nodeVersion = (node -v).Substring(1).Split('.')[0]
    if ([int]$nodeVersion -lt 18) {
        Write-Error "Node.js version 18 or later is required. Current version: $(node -v)"
        exit 1
    }
    
    # Check npm
    if (-not (Test-Command "npm")) {
        Write-Error "npm is not installed."
        exit 1
    }
    
    # Check Docker (optional)
    if (Test-Command "docker") {
        Write-Success "Docker found: $(docker --version)"
    }
    else {
        Write-Warning "Docker not found. Docker setup will be skipped."
    }
    
    # Check Git
    if (-not (Test-Command "git")) {
        Write-Warning "Git not found. Version control features may not work."
    }
    
    Write-Success "Requirements check completed"
}

function Install-Dependencies {
    Write-Status "Installing dependencies..."
    
    if (Test-Path "package-lock.json") {
        npm ci
    }
    else {
        npm install
    }
    
    Write-Success "Dependencies installed"
}

function Set-Environment {
    Write-Status "Setting up environment files..."
    
    if (-not (Test-Path ".env.local")) {
        if (Test-Path ".env.local.example") {
            Copy-Item ".env.local.example" ".env.local"
            Write-Success "Created .env.local from example"
            Write-Warning "Please update .env.local with your actual values"
        }
        else {
            Write-Warning ".env.local.example not found. Please create .env.local manually"
        }
    }
    else {
        Write-Warning ".env.local already exists. Skipping..."
    }
}

function Set-Database {
    if (-not $SkipDocker -and (Test-Command "docker") -and (Test-Command "docker-compose")) {
        Write-Status "Setting up database with Docker..."
        
        # Start only database services
        docker-compose up -d db redis
        
        # Wait for database to be ready
        Write-Status "Waiting for database to be ready..."
        Start-Sleep -Seconds 10
        
        # Run database migrations (if they exist)
        if (Test-Path "prisma/schema.prisma") {
            Write-Status "Running database migrations..."
            npx prisma migrate dev
            npx prisma generate
        }
        
        Write-Success "Database setup completed"
    }
    else {
        Write-Warning "Docker not available or skipped. Please setup database manually"
    }
}

function New-SSLCertificates {
    if ($SkipSSL) {
        Write-Status "Skipping SSL certificate generation"
        return
    }
    
    Write-Status "Generating SSL certificates for development..."
    
    New-Item -ItemType Directory -Path "nginx\ssl" -Force | Out-Null
    
    if (Test-Command "openssl") {
        $opensslArgs = @(
            "req", "-x509", "-nodes", "-days", "365", "-newkey", "rsa:2048",
            "-keyout", "nginx\ssl\key.pem",
            "-out", "nginx\ssl\cert.pem",
            "-subj", "/C=US/ST=State/L=City/O=Organization/CN=localhost"
        )
        
        & openssl $opensslArgs
        Write-Success "SSL certificates generated"
    }
    else {
        Write-Warning "OpenSSL not found. SSL certificates not generated"
        Write-Status "You can install OpenSSL from: https://slproweb.com/products/Win32OpenSSL.html"
    }
}

function Set-GitHooks {
    if ((Test-Command "git") -and (Test-Path ".git")) {
        Write-Status "Setting up Git hooks..."
        
        $preCommitHook = @"
#!/bin/sh
# Run linting and type checking before commit
npm run lint
npm run type-check
"@
        
        New-Item -ItemType Directory -Path ".git\hooks" -Force | Out-Null
        Set-Content -Path ".git\hooks\pre-commit" -Value $preCommitHook
        
        Write-Success "Git hooks setup completed"
    }
}

function New-Directories {
    Write-Status "Creating necessary directories..."
    
    $directories = @("logs", "uploads", "temp", "backups")
    foreach ($dir in $directories) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }
    
    Write-Success "Directories created"
}

function Install-GlobalTools {
    Write-Status "Installing global development tools..."
    
    try {
        npm install -g @next/codemod
        Write-Success "Global tools installed"
    }
    catch {
        Write-Warning "Failed to install global tools. You may need to run as administrator."
    }
}

function Show-CompletionMessage {
    Write-Host ""
    Write-Host "🎉 Development environment setup completed!" -ForegroundColor $Colors.Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor $Colors.Cyan
    Write-Host "1. Update .env.local with your API keys and configuration"
    Write-Host "2. Run 'npm run dev' to start the development server"
    Write-Host "3. Visit http://localhost:3000 to see your application"
    Write-Host ""
    Write-Host "Available commands:" -ForegroundColor $Colors.Cyan
    Write-Host "  npm run dev          - Start development server"
    Write-Host "  npm run build        - Build for production"
    Write-Host "  npm run test         - Run tests"
    Write-Host "  npm run lint         - Run linting"
    Write-Host "  npm run type-check   - Run TypeScript type checking"
    Write-Host ""
    Write-Host "Docker commands:" -ForegroundColor $Colors.Cyan
    Write-Host "  docker-compose up    - Start all services"
    Write-Host "  docker-compose down  - Stop all services"
    Write-Host ""
}

function Main {
    Write-Host "🎯 Smart Wallet Application Development Setup" -ForegroundColor $Colors.Green
    Write-Host "=============================================" -ForegroundColor $Colors.Green
    Write-Host ""
    
    try {
        Test-Requirements
        Install-Dependencies
        Set-Environment
        New-Directories
        New-SSLCertificates
        Set-Database
        Set-GitHooks
        Install-GlobalTools
        
        Show-CompletionMessage
    }
    catch {
        Write-Error "Setup failed: $($_.Exception.Message)"
        exit 1
    }
}

# Run main function
Main