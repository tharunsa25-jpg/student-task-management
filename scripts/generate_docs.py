import os
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from pptx import Presentation
from pptx.util import Inches as PptInches, Pt as PptPt

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DOCS_DIR = os.path.join(BASE_DIR, 'docs')
SCREENSHOTS_DIR = os.path.join(DOCS_DIR, 'screenshots')
os.makedirs(DOCS_DIR, exist_ok=True)


def build_report():
    doc = Document()
    style = doc.styles['Normal']
    style.font.name = 'Calibri'
    style.font.size = Pt(11)

    title = doc.add_heading('TASKFLOW – STUDENT MANAGEMENT AND REAL-TIME DEVOPS COMMAND CENTER', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    sub = doc.add_paragraph('A Complete Full-Stack & DevOps Engineering Mini Project Report')
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub.runs[0].italic = True

    doc.add_paragraph('')
    meta = doc.add_paragraph(
        'Project Title: TaskFlow – Student Management and Real-Time DevOps Command Center\n'
        'Architecture: 3-Role RBAC (STUDENT, TEACHER, ADMIN) + Real-Time SRE Monitoring\n'
        'Tech Stack: React 18, Vite, Recharts, Node.js, Express.js, MongoDB, SSE, Jest, Supertest, Docker, Jenkins\n'
        'Version: 2.0.0'
    )
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_page_break()

    sections = [
        ('1. Abstract',
         'TaskFlow is a production-oriented, role-based Student Management System integrated with a Real-Time DevOps Command Center. '
         'It supports three distinct roles (STUDENT, TEACHER, ADMIN) backed by MongoDB, JWT authentication, and bcryptjs hashing. '
         'Students manage personal tasks, deadlines, and instructor-assigned coursework with weekly/monthly productivity analytics. '
         'Teachers monitor student progress, distribute assignments, review submissions, view transparent leaderboards, and export PDF/CSV reports. '
         'Administrators manage users and monitor live OS metrics (via Server-Sent Events), Jenkins CI/CD pipelines, Docker containers, MongoDB health, and application logs.'),
        ('2. Introduction',
         'Academic task tracking and modern DevOps observability are rarely unified in a single platform. TaskFlow bridges full-stack '
         'MERN engineering with real-time SRE telemetry, automated Jest + Supertest quality gates, Docker Compose containerization, and Jenkins CI/CD automation.'),
        ('3. Problem Statement',
         'Manual student tracking lacks real-time faculty visibility and automated reporting, while manual application deployments suffer '
         'from environment drift, unverified builds, and zero infrastructure observability.'),
        ('4. Objectives',
         '1. Implement 3-role RBAC (STUDENT, TEACHER, ADMIN) with separate Student and Faculty/Admin login portals.\n'
         '2. Provide complete student task CRUD, priority/deadline tracking, overdue alerts, and weekly/monthly productivity charts.\n'
         '3. Enable teachers to distribute assignments, evaluate submissions, track individual student performance, and export PDF/CSV reports.\n'
         '4. Build an advanced Real-Time DevOps Command Center streaming real OS CPU, RAM, Disk, Network, and live logs every 2 seconds via SSE.\n'
         '5. Integrate real Jenkins API, Docker Engine CLI, MongoDB metrics, and Jest JUnit reporting without fabricated data.\n'
         '6. Package for Docker Compose and Render public cloud deployment.'),
        ('5. Existing System',
         'Conventional student planners operate as isolated single-user tools without faculty oversight, assignment distribution, '
         'automated regression testing, or infrastructure monitoring.'),
        ('6. Proposed System',
         'TaskFlow delivers a unified 3-tier web platform (React/Vite + Express/Node + MongoDB) with strict RBAC, real-time SSE telemetry, '
         'an 8-stage Jenkinsfile, Docker Compose orchestration, and cloud-ready Render blueprint.'),
        ('7. System Architecture',
         'Presentation Layer: React 18 SPA + Recharts + Role-based Sidebars (Port 5173).\n'
         'API & Streaming Layer: Node.js + Express REST APIs + Server-Sent Events (/api/monitoring/stream) on Port 5000.\n'
         'Data Layer: MongoDB 7 (Users, Tasks, Assignments, Submissions collections).\n'
         'DevOps Layer: GitHub -> Jenkins (8 stages) -> Jest + Supertest -> Docker Compose -> Health Check (/api/health).'),
        ('8. Technologies Used',
         'Frontend: React 18, Vite 5, React Router 6, Axios, Recharts, Lucide Icons, Custom CSS.\n'
         'Backend: Node.js, Express.js, Mongoose, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, systeminformation, pdfkit.\n'
         'Testing & DevOps: Jest, Supertest, jest-junit, Docker, Docker Compose, Nginx, Jenkins, GitHub Actions, Render.'),
        ('9. Student Portal',
         'Students register publicly (strictly assigned STUDENT role), log in via /login, manage tasks with priorities/deadlines/filters, '
         'view Weekly & Monthly productivity charts, submit teacher-assigned coursework, inspect personal performance scores, and export PDF/CSV reports.'),
        ('10. Teacher / Admin Portal',
         'Teachers and Admins authenticate via a dedicated dark-themed /faculty-login portal. Teachers view institutional KPIs, search students, '
         'inspect individual student performance pages, distribute assignments, grade submissions, view transparent leaderboards, and export PDF/CSV reports. '
         'Admins additionally manage all user accounts and access the DevOps Command Center.'),
        ('11. Performance Monitoring',
         'Student performance is calculated deterministically from MongoDB records: Performance Score = Completion Rate (50%) + On-Time Rate (30%) + Consistency Score (20%). '
         'No random rankings or static values are used.'),
        ('12. DevOps Architecture',
         'Backend monitoring services (systemMonitor.js, jenkinsService.js, dockerService.js, databaseMonitor.js, logService.js, alertService.js) '
         'collect real telemetry and stream updates every 2 seconds over SSE to the SRE Command Center.'),
        ('13. CI/CD Pipeline',
         'The Jenkinsfile automates 8 stages: (1) Git Checkout, (2) Dependency Installation, (3) Code Validation, (4) Automated Testing (Jest + JUnit archival), '
         '(5) Docker Image Build, (6) Container Deployment, (7) Health Check, and (8) Deployment Verification. Critical test failures block deployment.'),
        ('14. Docker Implementation',
         'docker-compose.yml orchestrates taskflow-mongo (mongo:7 with persistent volume mongo_data), taskflow-backend (Node 20 Alpine), '
         'and taskflow-frontend (Nginx 1.27 Alpine) on the taskflow-net bridge network with health checks and unless-stopped restart policies.'),
        ('15. Jenkins Integration',
         'jenkinsService.js connects to the Jenkins REST API and Pipeline Stage View API using environment-configured credentials (JENKINS_URL, JENKINS_USER, JENKINS_API_TOKEN). '
         'When Jenkins is offline or unreachable, the UI accurately displays DISCONNECTED.'),
        ('16. Database Design',
         'MongoDB collections:\n'
         '- users: name, email, password (bcrypt), role (STUDENT/TEACHER/ADMIN), isActive, lastActive, studentId/employeeId, department, semester.\n'
         '- tasks: user (ref), assignment (ref), title, description, subject, priority, status, deadline, completedAt.\n'
         '- assignments: title, description, subject, priority, deadline, createdBy (ref), assignedTo ([ref]), assignToAll, maxScore.\n'
         '- submissions: assignment (ref), student (ref), status, submissionText, submissionLink, grade, feedback.'),
        ('17. Security Implementation',
         '- Public registration strictly forces STUDENT role; ADMIN/TEACHER accounts are seeded from environment variables.\n'
         '- Dedicated /api/auth/faculty-login rejects STUDENT accounts with HTTP 403.\n'
         '- RBAC middleware (authorizeRoles) protects all faculty, admin, and monitoring endpoints.\n'
         '- Helmet, CORS, rate limiting, and sanitized logging prevent credential or token leakage.'),
        ('18. Testing Results',
         'Jest + Supertest integration suite (backend/tests/auth.test.js & backend/tests/tasks.test.js): 14/14 tests passed across 2 suites, '
         'verifying registration, role enforcement, faculty login, RBAC 403 guards, task CRUD, assignment distribution, PDF/CSV report generation, and real monitoring APIs.'),
        ('19. Deployment',
         'Production deployment is configured via docker-compose.yml, scripts/deploy-ec2.sh (AWS EC2), and render.yaml (Render Blueprint for Backend Web Service + Frontend Static Site + MongoDB Atlas).'),
        ('20. Screenshots',
         'Captured application screenshots are embedded below.'),
        ('21. Conclusion',
         'TaskFlow successfully combines a full-featured 3-role academic task management platform with a real-time SRE DevOps Command Center, automated testing, and containerized CI/CD.'),
        ('22. Future Enhancements',
         '- Kubernetes (EKS) Helm charts\n- Prometheus & Grafana external exporters\n- Automated email/SMS deadline reminders\n- GitHub OAuth & SSO integration'),
        ('23. References',
         '1. Express.js & Mongoose Documentation\n2. React 18, Vite & Recharts Documentation\n3. Jenkins Pipeline & Docker Compose Documentation\n4. Jest & Supertest Testing Guides')
    ]

    for heading_text, body_text in sections:
        doc.add_heading(heading_text, level=1)
        doc.add_paragraph(body_text)
        if heading_text == '20. Screenshots' and os.path.exists(SCREENSHOTS_DIR):
            for fname in sorted(os.listdir(SCREENSHOTS_DIR)):
                if fname.lower().endswith(('.png', '.jpg', '.jpeg')):
                    doc.add_paragraph(fname, style='Caption')
                    doc.add_picture(os.path.join(SCREENSHOTS_DIR, fname), width=Inches(6.0))

    out_path = os.path.join(DOCS_DIR, 'Project_Report.docx')
    doc.save(out_path)
    print(f'Saved report: {out_path}')


def build_presentation():
    prs = Presentation()
    prs.slide_width = PptInches(13.333)
    prs.slide_height = PptInches(7.5)

    slides_data = [
        ('TaskFlow: Student Management & DevOps Command Center',
         '3-Role RBAC Web Platform + Real-Time SRE Monitoring + Jenkins & Docker CI/CD'),
        ('Problem Statement & Objectives',
         '• Fragmented student task tracking with zero faculty analytics\n'
         '• Manual deployments with no automated test gates or infrastructure visibility\n'
         '• Objective: Unify Student Portal, Teacher/Admin Analytics, and Real-Time DevOps Command Center'),
        ('3-Role RBAC Architecture',
         '• STUDENT: Personal tasks, assignments, weekly/monthly charts, self-performance, PDF/CSV export\n'
         '• TEACHER: Faculty overview, student directory, assignment distribution, grading, leaderboard, reports\n'
         '• ADMIN: User provisioning + Real-Time DevOps Command Center (OS, Jenkins, Docker, MongoDB, Logs, Alerts)'),
        ('Security & Database Design',
         '• JWT authentication + bcryptjs password hashing + Helmet + Rate Limiting\n'
         '• Public registration strictly enforces STUDENT role; ADMIN/TEACHER seeded via .env\n'
         '• MongoDB Collections: Users, Tasks, Assignments, Submissions'),
        ('Real-Time DevOps Command Center',
         '• Live 2-second Server-Sent Events (SSE) stream for OS CPU, RAM, Disk, and Network I/O\n'
         '• Real Jenkins CI/CD API & Pipeline Stage View (shows DISCONNECTED when offline)\n'
         '• Real Docker Engine container telemetry & Admin controls\n'
         '• Live sanitized Application Log Terminal & Deduplicated Incident Alert Center'),
        ('Automated Testing (Jest + Supertest)',
         '• 14/14 Integration Tests passing across Auth/RBAC and Tasks/Analytics/Reports/Monitoring\n'
         '• JUnit XML report archived by Jenkins and displayed in Command Center\n'
         '• Critical test failures block production deployment'),
        ('Docker & Jenkins CI/CD Pipeline',
         '• 8-Stage Jenkinsfile: Checkout -> Install -> Validate -> Test -> Docker Build -> Deploy -> Health -> Verify\n'
         '• Multi-container docker-compose.yml: MongoDB 7 + Node 20 Backend + Nginx 1.27 Frontend\n'
         '• Cloud-ready render.yaml Blueprint & AWS EC2 deploy-ec2.sh'),
        ('Conclusion & Future Scope',
         '• Delivered a complete, verified, 3-role MERN + DevOps Command Center platform\n'
         '• Future: Kubernetes Helm charts, Prometheus/Grafana, automated deadline email alerts\n'
         '• Thank You!')
    ]

    for idx, (title_text, body_text) in enumerate(slides_data):
        layout = prs.slide_layouts[0] if idx == 0 else prs.slide_layouts[1]
        slide = prs.slides.add_slide(layout)
        slide.shapes.title.text = title_text
        if idx == 0:
            slide.placeholders[1].text = body_text
        else:
            tf = slide.placeholders[1].text_frame
            tf.text = body_text
            for p in tf.paragraphs:
                p.font.size = PptPt(20)

    out_path = os.path.join(DOCS_DIR, 'Project_Presentation.pptx')
    prs.save(out_path)
    print(f'Saved presentation: {out_path}')


if __name__ == '__main__':
    build_report()
    build_presentation()
