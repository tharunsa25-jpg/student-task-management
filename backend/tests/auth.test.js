const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

describe('Auth, RBAC & Profile API', () => {
  beforeAll(async () => {
    await connectDB();
  });

  afterEach(async () => {
    await User.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDB();
  });

  const sampleUser = {
    name: 'Aarav Sharma',
    email: 'aarav.sharma@university.edu',
    password: 'Password123!',
    studentId: 'CS2026-042',
    department: 'Computer Science',
    semester: 'Semester 6',
  };

  it('should register a new student and force STUDENT role even if ADMIN is requested', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...sampleUser, role: 'ADMIN' });
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('STUDENT');
    expect(res.body.user.password).toBeUndefined();
  });

  it('should reject duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const res = await request(app).post('/api/auth/register').send(sampleUser);
    expect(res.statusCode).toBe(409);
  });

  it('should reject registration with invalid or short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@edu.com', password: '123' });
    expect(res.statusCode).toBe(400);
  });

  it('should login an existing student with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleUser.email, password: sampleUser.password });
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('should block students from using faculty-login portal and allow TEACHER/ADMIN', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const studentTry = await request(app)
      .post('/api/auth/faculty-login')
      .send({ email: sampleUser.email, password: sampleUser.password });
    expect(studentTry.statusCode).toBe(403);

    await User.create({
      name: 'Prof. Nair',
      email: 'nair@taskflow.edu',
      password: 'TeacherPass123!',
      role: 'TEACHER',
    });

    const teacherTry = await request(app)
      .post('/api/auth/faculty-login')
      .send({ email: 'nair@taskflow.edu', password: 'TeacherPass123!' });
    expect(teacherTry.statusCode).toBe(200);
    expect(teacherTry.body.user.role).toBe('TEACHER');
  });

  it('should reject login with incorrect password', async () => {
    await request(app).post('/api/auth/register').send(sampleUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: sampleUser.email, password: 'WrongPassword!' });
    expect(res.statusCode).toBe(401);
  });

  it('should block profile access without or with invalid JWT token', async () => {
    const res1 = await request(app).get('/api/auth/profile');
    expect(res1.statusCode).toBe(401);

    const res2 = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(res2.statusCode).toBe(401);
  });

  it('should fetch and update student profile when authenticated', async () => {
    const reg = await request(app).post('/api/auth/register').send(sampleUser);
    const token = reg.body.token;

    const getRes = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.user.name).toBe(sampleUser.name);

    const putRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Aarav S.', semester: 'Semester 7' });
    expect(putRes.statusCode).toBe(200);
    expect(putRes.body.user.name).toBe('Aarav S.');
    expect(putRes.body.user.semester).toBe('Semester 7');
  });
});
