const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Task = require('../src/models/Task');
const Assignment = require('../src/models/Assignment');
const Submission = require('../src/models/Submission');

describe('Tasks, Faculty Analytics, Reports & DevOps Monitoring API', () => {
  let studentToken;
  let studentId;
  let otherStudentToken;
  let teacherToken;
  let adminToken;

  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Task.deleteMany({}),
      Assignment.deleteMany({}),
      Submission.deleteMany({}),
    ]);

    const res1 = await request(app).post('/api/auth/register').send({
      name: 'Priya Student',
      email: 'priya@university.edu',
      password: 'Password123!',
      studentId: 'CS-001',
    });
    studentToken = res1.body.token;
    studentId = res1.body.user.id;

    const res2 = await request(app).post('/api/auth/register').send({
      name: 'Rohan Student',
      email: 'rohan@university.edu',
      password: 'Password123!',
      studentId: 'CS-002',
    });
    otherStudentToken = res2.body.token;

    await User.create({
      name: 'Dr. Faculty',
      email: 'teacher@taskflow.edu',
      password: 'TeacherPassword123!',
      role: 'TEACHER',
    });
    const tLogin = await request(app).post('/api/auth/faculty-login').send({
      email: 'teacher@taskflow.edu',
      password: 'TeacherPassword123!',
    });
    teacherToken = tLogin.body.token;

    await User.create({
      name: 'Sys Admin',
      email: 'admin@taskflow.edu',
      password: 'AdminPassword123!',
      role: 'ADMIN',
    });
    const aLogin = await request(app).post('/api/auth/faculty-login').send({
      email: 'admin@taskflow.edu',
      password: 'AdminPassword123!',
    });
    adminToken = aLogin.body.token;
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('should create, update, filter, and delete tasks with stats', async () => {
    const pastDate = new Date(Date.now() - 2 * 86400000).toISOString();
    const futureDate = new Date(Date.now() + 2 * 86400000).toISOString();

    const t1 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Overdue Assignment', priority: 'High', deadline: pastDate });
    expect(t1.statusCode).toBe(201);

    const t2 = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Upcoming Quiz', priority: 'Medium', deadline: futureDate });
    expect(t2.statusCode).toBe(201);

    const upd = await request(app)
      .put(`/api/tasks/${t2.body.task._id}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'Completed' });
    expect(upd.statusCode).toBe(200);
    expect(upd.body.task.status).toBe('Completed');

    const statsRes = await request(app)
      .get('/api/tasks/stats')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(statsRes.statusCode).toBe(200);
    expect(statsRes.body.stats.completionPercentage).toBe(50);
    expect(statsRes.body.stats.overdue).toBe(1);
    expect(Array.isArray(statsRes.body.stats.weeklyProductivity)).toBe(true);

    const delRes = await request(app)
      .delete(`/api/tasks/${t1.body.task._id}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(delRes.statusCode).toBe(200);
  });

  it('should enforce RBAC: block students from teacher, admin, and monitoring endpoints', async () => {
    const r1 = await request(app).get('/api/faculty/overview').set('Authorization', `Bearer ${studentToken}`);
    const r2 = await request(app).get('/api/students').set('Authorization', `Bearer ${studentToken}`);
    const r3 = await request(app).get('/api/monitoring/overview').set('Authorization', `Bearer ${studentToken}`);
    const r4 = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${studentToken}`);
    const r5 = await request(app).get('/api/monitoring/overview').set('Authorization', `Bearer ${teacherToken}`);

    expect(r1.statusCode).toBe(403);
    expect(r2.statusCode).toBe(403);
    expect(r3.statusCode).toBe(403);
    expect(r4.statusCode).toBe(403);
    expect(r5.statusCode).toBe(403);
  });

  it('should allow Teacher to create assignments and distribute to all students', async () => {
    const deadline = new Date(Date.now() + 5 * 86400000).toISOString();
    const createRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Kubernetes Deployment Lab',
        subject: 'Cloud & DevOps',
        priority: 'High',
        deadline,
        assignToAll: true,
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.assignment.assignToAll).toBe(true);

    const studentAssignRes = await request(app)
      .get('/api/assignments')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentAssignRes.statusCode).toBe(200);
    expect(studentAssignRes.body.assignments.length).toBe(1);

    const submitRes = await request(app)
      .post(`/api/assignments/${createRes.body.assignment._id}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ submissionText: 'Completed manifest files', submissionLink: 'https://github.com/example/k8s' });
    expect(submitRes.statusCode).toBe(200);
    expect(submitRes.body.submission.status).toBe('Submitted');
  });

  it('should compute class analytics, leaderboard, and generate CSV/PDF reports', async () => {
    await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Task A', status: 'Completed', deadline: new Date(Date.now() + 86400000).toISOString() });

    const overviewRes = await request(app)
      .get('/api/faculty/overview')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(overviewRes.statusCode).toBe(200);
    expect(overviewRes.body.overview.totalRegisteredStudents).toBe(2);

    const analyticsRes = await request(app)
      .get('/api/performance/analytics')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(analyticsRes.statusCode).toBe(200);
    expect(analyticsRes.body.analytics.leaderboard.length).toBe(2);

    const csvRes = await request(app)
      .get(`/api/reports/student/${studentId}?format=csv`)
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');

    const pdfRes = await request(app)
      .get('/api/reports/class?format=pdf')
      .set('Authorization', `Bearer ${teacherToken}`);
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });

  it('should return real OS, database, Jenkins, and Docker monitoring telemetry for ADMIN', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.status).toBe('healthy');

    const monRes = await request(app)
      .get('/api/monitoring/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(monRes.statusCode).toBe(200);
    expect(monRes.body.system.monitoredHost).toBeDefined();
    expect(typeof monRes.body.system.ramPercent).toBe('number');
    expect(monRes.body.database.healthy).toBe(true);
    expect(monRes.body.jenkins).toBeDefined();
    expect(monRes.body.docker).toBeDefined();
  });

  it('should prevent unauthorized user from modifying another user task', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Private Task', deadline: new Date(Date.now() + 86400000).toISOString() });

    const putRes = await request(app)
      .put(`/api/tasks/${created.body.task._id}`)
      .set('Authorization', `Bearer ${otherStudentToken}`)
      .send({ status: 'Completed' });
    expect(putRes.statusCode).toBe(403);
  });
});
