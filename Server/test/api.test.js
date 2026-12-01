import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startAuthProvider } from './helpers/auth-provider.js';
import { createFixtures } from './helpers/fixtures.js';
import { APPLICATION_STATUSES, DEFAULT_APPLICATION_STATUS } from '../utils/constants.js';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { getConfig } from '../config.js';
import { User } from '../models/user.model.js';
import { Company } from '../models/company.models.js';
import { Job } from '../models/job.models.js';
import { Application } from '../models/application.models.js';
const origin = 'http://localhost:5173';
const config = {
  origins: [origin],
  production: false,
  sameSite: 'lax',
  trustProxy: 0,
};
let mongo, app, fixtures, student, owner, stranger, company, job, user, applicationId, authProvider;
const destroyed = [];
let uploads = 0;
const media = {
  async upload() {
    const id = `asset-${++uploads}`;
    return { public_id: id, secure_url: `https://example.invalid/${id}` };
  },
  async destroy(id) {
    if (id) destroyed.push(id);
  },
  resumeUrl: (id) => `https://example.invalid/private/${id}`,
};
const post = (agent, path) => agent.post(`/api/v1${path}`).set('Origin', origin);
const login = (email) => fixtures.login(email);
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([User.init(), Company.init(), Job.init(), Application.init()]);
  const users = await User.create([
    {
      fullname: 'Student One',
      email: 'student@example.com',
      phoneNumber: '+91 0123456789',
      role: 'student',
    },
    {
      fullname: 'Owner One',
      email: 'owner@example.com',
      phoneNumber: '+91 1234567890',
      role: 'recruiter',
    },
    {
      fullname: 'Other Recruiter',
      email: 'other@example.com',
      phoneNumber: '+91 1234567890',
      role: 'recruiter',
    },
  ]);
  user = users[0];
  company = await Company.create({
    companyName: 'Example Labs',
    userId: users[1]._id,
    logo: 'https://example.invalid/logo.png',
    logoAssetId: 'original-logo',
  });
  job = await Job.create({
    title: 'Frontend Engineer',
    description: 'Build reliable interfaces',
    requirements: ['React'],
    salary: 12,
    experienceLevel: 0,
    location: 'Delhi',
    jobType: 'Full Time',
    position: 2,
    company: company._id,
    created_by: users[1]._id,
  });
  authProvider = await startAuthProvider();
  config.supabaseUrl = authProvider.url;
  config.supabaseKey = authProvider.key;
  for (const value of users)
    authProvider.addUser({
      email: value.email,
      metadata: { fullname: value.fullname, phoneNumber: value.phoneNumber, role: value.role },
    });
  app = createApp(config, { media });
  fixtures = createFixtures({ app, authProvider, origin });
  student = await login('student@example.com');
  owner = await login('owner@example.com');
  stranger = await login('other@example.com');
});
after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
  await authProvider?.close();
});
test('configuration validates required values and Supabase keys', () => {
  assert.throws(() => getConfig({}), /MONGODB_URI/);
  assert.throws(
    () =>
      getConfig({
        MONGODB_URI: 'mongodb://localhost/test',
        FRONTEND_URL: origin,
        SUPABASE_URL: 'https://example.supabase.co',
      }),
    /both/,
  );
  assert.throws(
    () =>
      getConfig({
        MONGODB_URI: 'mongodb://localhost/test',
        FRONTEND_URL: origin,
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_PUBLISHABLE_KEY: 'sb_secret_not-allowed',
      }),
    /publishable/,
  );
  assert.throws(
    () =>
      getConfig({
        MONGODB_URI: 'mongodb://localhost/test',
        FRONTEND_URL: origin,
        COOKIE_SAME_SITE: 'none',
      }),
    /HTTPS/,
  );
});
test('readiness and unknown routes return explicit statuses', async () => {
  assert.equal((await request(app).get('/health/ready')).status, 200);
  assert.equal((await request(app).get('/not-found')).status, 404);
});
test('session excludes password and preserves phone strings', async () => {
  const res = await student.get('/api/v1/user/session');
  assert.equal(res.status, 200);
  assert.equal(res.body.user.phoneNumber, '+91 0123456789');
  assert.ok(!('password' in res.body.user));
});
test('missing, malformed, and legacy authentication tokens are rejected', async () => {
  for (const cookie of ['token=legacy-jwt', 'gaj-auth=malformed', 'gaj-auth=', 'unrelated=value'])
    assert.equal(
      (await request(app).get('/api/v1/user/session').set('Cookie', cookie)).status,
      401,
    );
});
test('write requests require a trusted origin', async () => {
  assert.equal(
    (await owner.post('/api/v1/company/register').send({ companyName: 'CSRF' })).status,
    403,
  );
  assert.equal(
    (
      await owner
        .post('/api/v1/company/register')
        .set('Origin', 'https://evil.example')
        .send({ companyName: 'CSRF' })
    ).status,
    403,
  );
});
test('student and recruiter roles are enforced', async () => {
  assert.equal(
    (await post(student, '/company/register').send({ companyName: 'Forbidden' })).status,
    403,
  );
  assert.equal((await student.get(`/api/v1/application/${job.id}/applicants`)).status, 403);
  assert.equal((await post(owner, `/application/apply/${job.id}`)).status, 403);
});
test('company and job operations enforce ownership', async () => {
  assert.equal((await stranger.get(`/api/v1/company/get/${company.id}`)).status, 404);
  assert.equal(
    (await post(stranger, `/company/update/${company.id}`).send({ companyName: 'Stolen' })).status,
    404,
  );
  assert.equal((await post(stranger, '/job/post').send({ companyId: company.id })).status, 404);
  assert.equal((await stranger.get(`/api/v1/application/${job.id}/applicants`)).status, 404);
});
test('text-only company update preserves logo', async () => {
  const res = await post(owner, `/company/update/${company.id}`).send({
    description: 'Updated company',
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.company.logo, company.logo);
  assert.ok(!('logoAssetId' in res.body.company));
});
test('invalid IDs and missing jobs never create orphan applications', async () => {
  assert.equal((await post(student, '/application/apply/not-an-id')).status, 400);
  assert.equal(
    (await post(student, `/application/apply/${new mongoose.Types.ObjectId()}`)).status,
    404,
  );
  assert.equal(await Application.countDocuments(), 0);
  assert.equal(
    (await request(app).get(`/api/v1/job/get/${new mongoose.Types.ObjectId()}`)).status,
    404,
  );
});
test('concurrent applications create exactly one record', async () => {
  const results = await Promise.all([
    post(student, `/application/apply/${job.id}`),
    post(student, `/application/apply/${job.id}`),
  ]);
  assert.deepEqual(results.map((res) => res.status).sort(), [201, 409]);
  assert.equal(await Application.countDocuments({ job: job._id, applicant: user._id }), 1);
  applicationId = (await Application.findOne({ job: job._id })).id;
});
test('public job details exclude individual applications and owner IDs', async () => {
  const res = await request(app).get(`/api/v1/job/get/${job.id}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.job.applicationCount, 1);
  assert.equal(res.body.job.hasApplied, false);
  assert.ok(!('applications' in res.body.job));
  assert.ok(!('created_by' in res.body.job));
  assert.ok(!('userId' in res.body.job.company));
  assert.equal((await student.get(`/api/v1/job/get/${job.id}`)).body.job.hasApplied, true);
});
test('applicant responses exclude password hashes and asset identifiers', async () => {
  const res = await owner.get(`/api/v1/application/${job.id}/applicants`);
  assert.equal(res.status, 200);
  assert.equal(res.body.job.applications.length, 1);
  const applicant = res.body.job.applications[0].applicant;
  assert.equal(applicant.email, user.email);
  assert.ok(!('password' in applicant));
  assert.ok(!('resumeAssetId' in applicant.profile));
});
test('status updates validate status, existence, and ownership', async () => {
  assert.equal(
    (await post(owner, `/application/status/${applicationId}/update`).send({ status: 'invented' }))
      .status,
    400,
  );
  assert.equal(
    (
      await post(owner, `/application/status/${new mongoose.Types.ObjectId()}/update`).send({
        status: 'accepted',
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await post(stranger, `/application/status/${applicationId}/update`).send({
        status: 'accepted',
      })
    ).status,
    404,
  );
  assert.equal(
    (await post(owner, `/application/status/${applicationId}/update`).send({ status: 'accepted' }))
      .status,
    200,
  );
  assert.equal(
    (await student.get('/api/v1/application/get')).body.application[0].status,
    'accepted',
  );
});
test('every shared application status is accepted end to end', async () => {
  const { recruiter, students } = await fixtures.hiring();
  const [{ agent, applicationId: id }] = students;
  const listed = await agent.get('/api/v1/application/get');
  assert.equal(listed.body.application[0].status, DEFAULT_APPLICATION_STATUS);
  for (const status of APPLICATION_STATUSES) {
    const res = await fixtures
      .post(recruiter.agent, `/application/status/${id}/update`)
      .send({ status });
    assert.equal(res.status, 200, `${status}: ${JSON.stringify(res.body)}`);
    assert.equal(res.body.application.status, status);
  }
});

test('combined filters, numeric salary and pagination work', async () => {
  const res = await request(app).get('/api/v1/job/get').query({
    keyword: 'interfaces',
    category: 'Frontend',
    location: 'Delhi',
    minSalary: 10,
    maxSalary: 15,
    limit: 1,
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.jobs.length, 1);
  assert.equal(res.body.pagination.total, 1);
  assert.equal(
    (await request(app).get('/api/v1/job/get').query({ minSalary: 13 })).body.jobs.length,
    0,
  );
  for (const query of [
    { page: 0 },
    { minSalary: 20, maxSalary: 10 },
    { keyword: { $ne: '' } },
    { limit: 1000 },
  ])
    assert.equal((await request(app).get('/api/v1/job/get').query(query)).status, 400);
});
test('registration normalizes email and rejects query objects and duplicate accounts', async () => {
  const body = {
    fullname: 'New Student',
    email: ' New@Example.com ',
    password: 'password123',
    phoneNumber: '0012345678',
    role: 'student',
  };
  assert.equal((await post(request(app), '/user/register').send(body)).status, 201);
  assert.ok(await User.exists({ email: 'new@example.com' }));
  assert.equal((await post(request(app), '/user/register').send(body)).status, 409);
  assert.equal(
    (await post(request(app), '/user/login').send({ email: { $ne: '' }, password: 'password123' }))
      .status,
    400,
  );
});
test('profile fields can be cleared and verified email cannot be edited locally', async () => {
  await post(student, '/user/profile/update').send({ bio: 'Temporary', skills: 'React, CSS' });
  const res = await post(student, '/user/profile/update').send({ bio: '', skills: '' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.profile.bio, '');
  assert.deepEqual(res.body.user.profile.skills, []);
  assert.equal(
    (await post(student, '/user/profile/update').send({ email: 'owner@example.com' })).status,
    400,
  );
});
test('uploads reject spoofed files and oversized content before cloud upload', async () => {
  const initial = uploads;
  assert.equal(
    (
      await post(student, '/user/profile/update').attach('file', Buffer.from('not a PDF'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await post(student, '/user/profile/update').attach(
        'file',
        Buffer.alloc(5 * 1024 * 1024 + 1),
        { filename: 'resume.pdf', contentType: 'application/pdf' },
      )
    ).status,
    413,
  );
  assert.equal(uploads, initial);
});
test('resumes require authorization and replaced assets are cleaned up', async () => {
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
  let res = await post(student, '/user/profile/update').attach('file', pdf, {
    filename: 'resume.pdf',
    contentType: 'application/pdf',
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.profile.resumeOriginalName, 'resume.pdf');
  const oldId = (await User.findById(user.id).select('+profile.resumeAssetId')).profile
    .resumeAssetId;
  assert.equal((await request(app).get(`/api/v1/application/${applicationId}/resume`)).status, 401);
  assert.equal((await stranger.get(`/api/v1/application/${applicationId}/resume`)).status, 404);
  assert.equal((await owner.get(`/api/v1/application/${applicationId}/resume`)).status, 302);
  res = await post(student, '/user/profile/update').attach('file', pdf, {
    filename: 'new.pdf',
    contentType: 'application/pdf',
  });
  assert.equal(res.status, 200);
  assert.ok(destroyed.includes(oldId));
});
test('job numbers are validated while zero experience is allowed', async () => {
  const body = {
    companyId: company.id,
    title: 'Backend Engineer',
    description: 'Build APIs',
    requirements: 'Node',
    salary: 0,
    experience: 0,
    position: 1,
    jobType: 'Internship',
    location: 'Remote',
  };
  for (const invalid of [{ position: 1.5 }, { salary: -1 }, { experience: '' }])
    assert.equal((await post(owner, '/job/post').send({ ...body, ...invalid })).status, 400);
  assert.equal((await post(owner, '/job/post').send(body)).status, 201);
});
test('malformed JSON does not echo secrets', async () => {
  const res = await post(request(app), '/user/login')
    .set('Content-Type', 'application/json')
    .send('{"password":"private",');
  assert.equal(res.status, 400);
  assert.equal(res.body.message, 'Invalid JSON body');
});
test('logout clears the cookie with matching attributes', async () => {
  const agent = await login('student@example.com');
  const res = await post(agent, '/user/logout');
  assert.equal(res.status, 200);
  assert.match(res.headers['set-cookie'][0], /HttpOnly/);
  assert.match(res.headers['set-cookie'][0], /SameSite=Lax/);
  assert.equal((await agent.get('/api/v1/user/session')).status, 401);
});
test('login rate limit returns JSON 429', async () => {
  const isolated = createApp(config, { media });
  let res;
  for (let index = 0; index < 21; index++)
    res = await post(request(isolated), '/user/login').send({
      email: 'missing@example.com',
      password: 'bad',
    });
  assert.equal(res.status, 429);
  assert.equal(res.body.success, false);
});
test('migration previews, reconciles duplicates and orphans, and is idempotent', async () => {
  const { migrate } = await import('../services/migration.js');
  const db = mongoose.connection.useDb('migration-fixture').db;
  const ids = Array.from({ length: 6 }, () => new mongoose.Types.ObjectId());
  await db.collection('users').insertMany([
    { _id: ids[0], email: ' OWNER@example.com ', phoneNumber: 1234567890 },
    {
      _id: ids[1],
      email: 'student@example.com',
      phoneNumber: '0012345678',
      profile: { resume: 'https://old-public-url', resumeOriginalName: 'old.pdf' },
    },
  ]);
  await db
    .collection('companies')
    .insertOne({ _id: ids[2], companyName: 'Migration Co', userId: ids[0] });
  await db.collection('jobs').insertOne({
    _id: ids[3],
    title: 'Title',
    description: 'Description',
    requirements: ['React'],
    salary: 10,
    position: 1,
    experienceLevel: 0,
    jobType: 'full-time',
    location: 'Delhi',
    company: ids[2],
    created_by: ids[0],
    applications: [ids[4]],
  });
  await db.collection('applications').insertMany([
    { _id: ids[4], job: ids[3], applicant: ids[1], status: 'Accepted', createdAt: new Date(0) },
    { job: ids[3], applicant: ids[1], status: 'pending', createdAt: new Date(1) },
    { job: ids[5], applicant: ids[1] },
  ]);
  const preview = await migrate(db);
  assert.deepEqual(preview.summary, { users: 2, jobs: 1, statuses: 1, removedApplications: 2 });
  assert.equal(await db.collection('applications').countDocuments(), 3);
  await migrate(db, { apply: true });
  assert.equal(await db.collection('applications').countDocuments(), 1);
  assert.equal((await db.collection('applications').findOne({})).status, 'accepted');
  assert.equal((await db.collection('users').findOne({ _id: ids[1] })).profile.resume, undefined);
  assert.deepEqual((await migrate(db)).summary, {
    users: 0,
    jobs: 0,
    statuses: 0,
    removedApplications: 0,
  });
  await db
    .collection('users')
    .insertOne({ email: 'owner@example.com ', phoneNumber: '1234567890' });
  assert.ok((await migrate(db, { apply: true })).blockers.length);
});
test('profile images upload separately from resumes and replaced images are cleaned up', async () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jY5kAAAAASUVORK5CYII=',
    'base64',
  );
  const first = await post(student, '/user/photo').attach('file', png, {
    filename: 'photo.png',
    contentType: 'image/png',
  });
  assert.equal(first.status, 200);
  const old = (await User.findById(user.id).select('+profile.photoAssetId')).profile.photoAssetId;
  assert.equal(
    (
      await post(student, '/user/photo').attach('file', png, {
        filename: 'photo.png',
        contentType: 'image/png',
      })
    ).status,
    200,
  );
  assert.ok(destroyed.includes(old));
});
test('real media adapter creates a signed expiring authenticated resume URL', async () => {
  const { default: cloudinary } = await import('../utils/cloudinary.js');
  const { media: realMedia } = await import('../services/media.js');
  cloudinary.config({ cloud_name: 'test-cloud', api_key: 'test-key', api_secret: 'test-secret' });
  const url = new URL(realMedia.resumeUrl('get-a-job/test-resume'));
  assert.equal(url.searchParams.get('type'), 'authenticated');
  assert.equal(url.searchParams.get('format'), 'pdf');
  assert.ok(url.searchParams.get('signature'));
  assert.ok(Number(url.searchParams.get('expires_at')) > Date.now() / 1000);
  assert.ok(Number(url.searchParams.get('expires_at')) <= Date.now() / 1000 + 61);
});
