// Test-only factories. Each call creates uniquely named records so tests do not share state.
import assert from 'node:assert/strict';
import request from 'supertest';
import { User } from '../../models/user.model.js';
import { Company } from '../../models/company.models.js';
import { Job } from '../../models/job.models.js';

export function createFixtures({ app, authProvider, origin }) {
  let seq = 0;
  const next = () => `${Date.now().toString(36)}-${++seq}`;
  const post = (agent, path) => agent.post(`/api/v1${path}`).set('Origin', origin);

  async function login(email, password = 'password123') {
    const agent = request.agent(app);
    const res = await post(agent, '/user/login').send({ email, password });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return agent;
  }

  async function account(role, overrides = {}) {
    const id = next();
    const user = await User.create({
      fullname: `${role} ${id}`,
      email: `${role}-${id}@example.com`,
      phoneNumber: '+91 1234567890',
      role,
      ...overrides,
    });
    authProvider.addUser({
      email: user.email,
      metadata: { fullname: user.fullname, phoneNumber: user.phoneNumber, role },
    });
    return { user, agent: await login(user.email) };
  }

  // A recruiter with a company and one job, plus `applicants` students who applied through the API.
  async function hiring({ job: jobOverrides = {}, applicants = 1, skills = [] } = {}) {
    const recruiter = await account('recruiter');
    const company = await Company.create({
      companyName: `Company ${next()}`,
      userId: recruiter.user._id,
    });
    const job = await Job.create({
      title: 'Software Engineer',
      description: 'Ship features',
      requirements: ['React', 'Node.js'],
      salary: 10,
      experienceLevel: 0,
      location: 'Remote',
      jobType: 'Full Time',
      position: 1,
      company: company._id,
      created_by: recruiter.user._id,
      ...jobOverrides,
    });
    const students = [];
    for (let i = 0; i < applicants; i++) {
      const student = await account('student', { profile: { skills } });
      const res = await post(student.agent, `/application/apply/${job._id}`);
      assert.equal(res.status, 201, JSON.stringify(res.body));
      students.push({ ...student, applicationId: res.body.application._id });
    }
    return { recruiter, company, job, students };
  }

  return { post, login, account, hiring };
}
