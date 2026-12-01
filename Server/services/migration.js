import { email, phone, text, number, list } from '../utils/http.js';
import { APPLICATION_STATUSES, DEFAULT_APPLICATION_STATUS } from '../utils/constants.js';

// Run with writes stopped and a backup available. Plans are rebuilt before applying.
export async function planMigration(db) {
  const [users, companies, jobs, applications] = await Promise.all(
    ['users', 'companies', 'jobs', 'applications'].map((name) =>
      db.collection(name).find({}).toArray(),
    ),
  );
  const blockers = [];
  const updates = { users: [], jobs: [], applications: [] };
  const removeApplications = [];
  const seenEmails = new Set();
  const userIds = new Set(users.map((user) => String(user._id)));
  const companyById = new Map(companies.map((company) => [String(company._id), company]));
  const jobIds = new Set(jobs.map((job) => String(job._id)));
  for (const user of users) {
    try {
      const address = email(user.email);
      if (seenEmails.has(address)) throw new Error('Email collision after normalization');
      seenEmails.add(address);
      const normalizedPhone = phone(String(user.phoneNumber));
      const set = {};
      if (address !== user.email) set.email = address;
      if (normalizedPhone !== user.phoneNumber) set.phoneNumber = normalizedPhone;
      const unset = {};
      if (user.profile?.resume !== undefined) unset['profile.resume'] = '';
      if (user.profile?.resumeOriginalName && !user.profile?.resumeAssetId)
        unset['profile.resumeOriginalName'] = '';
      if (Object.keys(set).length || Object.keys(unset).length)
        updates.users.push({
          updateOne: {
            filter: { _id: user._id },
            update: {
              ...(Object.keys(set).length ? { $set: set } : {}),
              ...(Object.keys(unset).length ? { $unset: unset } : {}),
            },
          },
        });
    } catch (error) {
      blockers.push({ collection: 'users', id: String(user._id), message: error.message });
    }
  }
  for (const company of companies)
    if (!userIds.has(String(company.userId)))
      blockers.push({
        collection: 'companies',
        id: String(company._id),
        message: 'Missing company owner',
      });
  for (const job of jobs) {
    try {
      const company = companyById.get(String(job.company));
      if (!company || String(company.userId) !== String(job.created_by))
        throw new Error('Job company or owner needs manual reconciliation');
      const type = {
        'full time': 'Full Time',
        'full-time': 'Full Time',
        'part time': 'Part Time',
        'part-time': 'Part Time',
        contract: 'Contract',
        internship: 'Internship',
      }[String(job.jobType).toLowerCase().trim()];
      if (!type) throw new Error('Unrecognized job type');
      const set = {
        title: text(job.title, 'title'),
        description: text(job.description, 'description', { max: 10000 }),
        location: text(job.location, 'location'),
        requirements: list(job.requirements, 'requirements'),
        salary: number(job.salary, 'salary'),
        experienceLevel: number(job.experienceLevel, 'experience', { max: 60 }),
        position: number(job.position, 'positions', { min: 1, max: 10000, integer: true }),
        jobType: type,
      };
      const changed = Object.entries(set).some(
        ([key, value]) => JSON.stringify(value) !== JSON.stringify(job[key]),
      );
      if (changed || 'applications' in job)
        updates.jobs.push({
          updateOne: {
            filter: { _id: job._id },
            update: { $set: set, $unset: { applications: '' } },
          },
        });
    } catch (error) {
      blockers.push({ collection: 'jobs', id: String(job._id), message: error.message });
    }
  }
  const seenPairs = new Set();
  applications.sort(
    (a, b) =>
      new Date(a.createdAt || 0) - new Date(b.createdAt || 0) ||
      String(a._id).localeCompare(String(b._id)),
  );
  for (const application of applications) {
    const pair = `${application.job}:${application.applicant}`;
    if (
      !jobIds.has(String(application.job)) ||
      !userIds.has(String(application.applicant)) ||
      seenPairs.has(pair)
    ) {
      removeApplications.push(application._id);
      continue;
    }
    seenPairs.add(pair);
    const status =
      typeof application.status === 'string'
        ? application.status.toLowerCase()
        : DEFAULT_APPLICATION_STATUS;
    const validStatus = APPLICATION_STATUSES.includes(status) ? status : DEFAULT_APPLICATION_STATUS;
    if (validStatus !== application.status)
      updates.applications.push({
        updateOne: { filter: { _id: application._id }, update: { $set: { status: validStatus } } },
      });
  }
  return {
    blockers,
    updates,
    removeApplications,
    summary: {
      users: updates.users.length,
      jobs: updates.jobs.length,
      statuses: updates.applications.length,
      removedApplications: removeApplications.length,
    },
  };
}
export async function migrate(db, { apply = false } = {}) {
  const plan = await planMigration(db);
  if (!apply || plan.blockers.length) return plan;
  for (const [collection, operations] of Object.entries(plan.updates))
    if (operations.length) await db.collection(collection).bulkWrite(operations);
  if (plan.removeApplications.length)
    await db.collection('applications').deleteMany({ _id: { $in: plan.removeApplications } });
  await db.collection('applications').createIndex({ job: 1, applicant: 1 }, { unique: true });
  await db.collection('applications').createIndex({ applicant: 1, createdAt: -1 });
  await db.collection('jobs').createIndex({ title: 'text', description: 'text' });
  await db.collection('jobs').createIndex({ createdAt: -1, _id: -1 });
  await db.collection('jobs').createIndex({ created_by: 1, createdAt: -1 });
  await db.collection('companies').createIndex({ userId: 1 });
  await db.collection('companies').createIndex({ companyName: 1 }, { unique: true });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('users').createIndex({ supabaseId: 1 }, { unique: true, sparse: true });
  return plan;
}
