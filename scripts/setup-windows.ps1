# Windows Automated Setup Script for Student Task Management System
Write-Host "=== TaskFlow DevOps - Windows Environment Check & Setup ===" -ForegroundColor Cyan

function Check-Command($cmd, $label) {
    if (Get-Command $cmd -ErrorAction SilentlyContinue) {
        Write-Host "[OK] $label is installed." -ForegroundColor Green
        return $true
    } else {
        Write-Host "[MISSING] $label is not installed or not in PATH." -ForegroundColor Yellow
        return $false
    }
}

$hasNode = Check-Command "node" "Node.js"
$hasNpm  = Check-Command "npm" "npm"
$hasGit  = Check-Command "git" "Git"
$hasDocker = Check-Command "docker" "Docker Desktop"
$hasJava = Check-Command "java" "Java"

if (-not $hasNode -or -not $hasGit) {
    Write-Host "Please install missing core tools (Node.js / Git) via winget:" -ForegroundColor Red
    if (-not $hasNode) { Write-Host "  winget install OpenJS.NodeJS.LTS" }
    if (-not $hasGit)  { Write-Host "  winget install Git.Git" }
    exit 1
}

if (-not $hasDocker) {
    Write-Host "Docker Desktop is missing. To enable containerized deployment, run (Admin):" -ForegroundColor Yellow
    Write-Host "  winget install Docker.DockerDesktop"
}

Write-Host "`nInstalling backend dependencies..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\..\backend"
if (-not (Test-Path ".env")) { Copy-Item ".env.example" ".env" }
npm install

Write-Host "`nInstalling frontend dependencies..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\..\frontend"
npm install

Write-Host "`nRunning backend automated tests..." -ForegroundColor Cyan
Set-Location "$PSScriptRoot\..\backend"
npm run test:ci

Write-Host "`nSetup complete!" -ForegroundColor Green
