pipeline {
    agent any

    environment {
        // Sesuaikan jika perlu:
        // - http://host.docker.internal:8090/health (jika Jenkins berjalan di dalam Docker)
        // - http://127.0.0.1:8090/health (jika Jenkins terinstal langsung di OS host)
        // - http://loadbalancer/health (jika Jenkins berada di network yang sama dengan loadbalancer)
        HEALTH_URL = 'http://host.docker.internal:8090/health'
    }

    stages {
        stage('Checkout SCM') {
            steps {
                checkout scm
            }
        }

        stage('Syntax & Integrity Test') {
            steps {
                sh 'python3 -m py_compile backend/app.py backend/db.py'
                sh 'docker compose config --quiet'
            }
        }

        stage('Build & Scale Deploy') {
            steps {
                sh 'docker compose -p cc-uas-it-helpdesk up -d --build --scale backend=2 backend'
                sh 'docker compose -p cc-uas-it-helpdesk restart loadbalancer'
            }
        }   

        stage('Health Check Verification') {
            steps {
                sh '''
                    MAX_RETRIES=5
                    DELAY=3
                    for i in $(seq 1 $MAX_RETRIES); do
                        echo "Health check attempt $i/$MAX_RETRIES ke $HEALTH_URL ..."
                        if curl -fsS "$HEALTH_URL"; then
                            echo ""
                            echo "Health check berhasil pada percobaan ke-$i."
                            exit 0
                        fi
                        echo "Belum siap, menunggu ${DELAY} detik..."
                        sleep $DELAY
                    done
                    echo "Health check gagal setelah $MAX_RETRIES percobaan."
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo 'PIPELINE SUKSES: Build, scale backend=2, restart loadbalancer, dan health check berhasil.'
        }
        failure {
            echo 'PIPELINE GAGAL: Periksa log stage yang error di atas.'
        }
    }
}