const User = require('../models/User');

/**
 * Seeds ADMIN and TEACHER accounts strictly from environment variables.
 * Never hardcodes credentials in source code.
 */
const seedPrivilegedAccounts = async () => {
  const accounts = [
    {
      role: 'ADMIN',
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
      name: process.env.ADMIN_NAME || 'System Administrator',
      employeeId: process.env.ADMIN_EMPLOYEE_ID || 'ADM-001',
      department: 'DevOps & Administration',
    },
    {
      role: 'TEACHER',
      email: process.env.TEACHER_EMAIL,
      password: process.env.TEACHER_PASSWORD,
      name: process.env.TEACHER_NAME || 'Faculty Coordinator',
      employeeId: process.env.TEACHER_EMPLOYEE_ID || 'FAC-001',
      department: 'Computer Science',
    },
  ];

  for (const acc of accounts) {
    if (!acc.email || !acc.password) continue;
    const normalizedEmail = acc.email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (!existing) {
      await User.create({
        name: acc.name,
        email: normalizedEmail,
        password: acc.password,
        role: acc.role,
        employeeId: acc.employeeId,
        department: acc.department,
        semester: 'Faculty',
        isActive: true,
      });
      console.log(`Seeded ${acc.role} account from environment: ${normalizedEmail}`);
    }
  }
};

module.exports = { seedPrivilegedAccounts };
