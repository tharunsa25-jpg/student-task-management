pipeline {
    agent any

    triggers {
        githubPush()
        pollSCM('H/5 * * * *')
    }

    environment {
        APP_NAME        = 'student-task-devops'
        APP_VERSION     = "1.0.${env.BUILD_NUMBER}"
        BACKEND_HEALTH  = 'http://localhost:5000/api/health'
        FRONTEND_URL    = 'http://localhost:5173'
    }

    stages {
        stage('1. Git Checkout') {
            steps {
                echo 'Checking out latest source code from repository...'
                checkout scm
                script {
                    env.GIT_COMMIT_SHORT = isUnix()
                        ? sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                        : powershell(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                }
                echo "Checked out commit: ${env.GIT_COMMIT_SHORT}"
            }
        }

        stage('2. Dependency Installation') {
            steps {
                echo 'Installing backend and frontend dependencies...'
                dir('backend') {
                    script {
                        if (isUnix()) {
                            sh 'npm ci'
                        } else {
                            bat 'npm ci'
                        }
                    }
                }
                dir('frontend') {
                    script {
                        if (isUnix()) {
                            sh 'npm ci'
                        } else {
                            bat 'npm ci'
                        }
                    }
                }
            }
        }

        stage('3. Code Validation') {
            steps {
                echo 'Running syntax validation and frontend production build check...'
                dir('backend') {
                    script {
                        if (isUnix()) {
                            sh 'npm run lint'
                        } else {
                            bat 'npm run lint'
                        }
                    }
                }
                dir('frontend') {
                    script {
                        if (isUnix()) {
                            sh 'npm run build'
                        } else {
                            bat 'npm run build'
                        }
                    }
                }
            }
        }

        stage('4. Automated Testing') {
            steps {
                echo 'Executing Jest + Supertest automated test suite...'
                dir('backend') {
                    script {
                        if (isUnix()) {
                            sh 'npm run test:ci'
                        } else {
                            bat 'npm run test:ci'
                        }
                    }
                }
            }
            post {
                always {
                    junit allowEmptyResults: false, testResults: 'backend/test-results/junit.xml'
                }
            }
        }

        stage('5. Docker Image Build') {
            steps {
                echo "Building Docker images for ${APP_NAME} v${APP_VERSION}..."
                script {
                    if (isUnix()) {
                        sh 'docker compose build --no-cache'
                    } else {
                        bat 'docker compose build --no-cache'
                    }
                }
            }
        }

        stage('6. Docker Container Deployment') {
            steps {
                echo 'Deploying updated containers via Docker Compose...'
                script {
                    if (isUnix()) {
                        sh 'docker compose down --remove-orphans || true'
                        sh 'APP_VERSION=${APP_VERSION} GIT_COMMIT=${GIT_COMMIT_SHORT} docker compose up -d'
                    } else {
                        bat 'docker compose down --remove-orphans'
                        bat "set APP_VERSION=${APP_VERSION} && set GIT_COMMIT=${GIT_COMMIT_SHORT} && docker compose up -d"
                    }
                }
            }
        }

        stage('7. Health Check') {
            steps {
                echo 'Waiting for containers and verifying /api/health endpoint...'
                script {
                    if (isUnix()) {
                        sh '''
                            for i in 1 2 3 4 5 6 7 8 9 10; do
                                if curl -fsS http://localhost:5000/api/health; then
                                    echo "Backend health check passed!"
                                    exit 0
                                fi
                                echo "Waiting for backend... attempt $i"
                                sleep 5
                            done
                            echo "Backend health check failed!"
                            exit 1
                        '''
                    } else {
                        powershell '''
                            for ($i = 1; $i -le 10; $i++) {
                                try {
                                    $resp = Invoke-RestMethod -Uri "http://localhost:5000/api/health" -TimeoutSec 3
                                    if ($resp.status -eq "healthy") {
                                        Write-Output "Backend health check passed!"
                                        exit 0
                                    }
                                } catch {}
                                Write-Output "Waiting for backend... attempt $i"
                                Start-Sleep -Seconds 5
                            }
                            Write-Error "Backend health check failed!"
                            exit 1
                        '''
                    }
                }
            }
        }

        stage('8. Deployment Verification') {
            steps {
                echo 'Verifying frontend availability and Docker container statuses...'
                script {
                    if (isUnix()) {
                        sh 'curl -fsS http://localhost:5173 > /dev/null'
                        sh 'docker compose ps'
                    } else {
                        powershell 'Invoke-WebRequest -Uri "http://localhost:5173" -UseBasicParsing | Select-Object StatusCode'
                        bat 'docker compose ps'
                    }
                }
                echo "Deployment Verification Complete! Version ${APP_VERSION} is live."
            }
        }
    }

    post {
        success {
            echo "CI/CD Pipeline SUCCEEDED for build #${env.BUILD_NUMBER} (${env.GIT_COMMIT_SHORT})."
        }
        failure {
            echo "CI/CD Pipeline FAILED at build #${env.BUILD_NUMBER}. Deployment blocked or rolled back."
        }
    }
}
