import { User } from '../models/user.model.js';
import { Company } from '../models/company.models.js';
import { Job } from '../models/job.models.js';
import { Application } from '../models/application.models.js';
export async function seedDemo() {
  if (
    (
      await Promise.all([User, Company, Job, Application].map((model) => model.countDocuments()))
    ).some(Boolean)
  )
    throw new Error('Demo seed requires an empty database');
  await Promise.all([
    User.createIndexes(),
    Company.createIndexes(),
    Job.createIndexes(),
    Application.createIndexes(),
  ]);
  const [student, recruiter, other] = await User.create([
    {
      fullname: 'Demo Student',
      email: 'student@example.test',
      phoneNumber: '+91 9000000001',
      role: 'student',
    },
    {
      fullname: 'Demo Recruiter',
      email: 'recruiter@example.test',
      phoneNumber: '+91 9000000002',
      role: 'recruiter',
    },
    {
      fullname: 'Other Recruiter',
      email: 'other@example.test',
      phoneNumber: '+91 9000000003',
      role: 'recruiter',
    },
  ]);
  const company = await Company.create({
    companyName: 'Demo Labs',
    description: 'A fictional company for portfolio demonstrations.',
    location: 'Delhi',
    userId: recruiter._id,
  });
  const job = await Job.create({
    title: 'Frontend Developer',
    description: 'Build accessible React interfaces with a supportive team.',
    requirements: ['React', 'CSS', 'Accessibility'],
    salary: 12,
    experienceLevel: 0,
    location: 'Delhi',
    jobType: 'Full Time',
    position: 2,
    company: company._id,
    created_by: recruiter._id,
  });
  return { student, recruiter, other, company, job };
}
