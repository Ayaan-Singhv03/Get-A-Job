import { Job } from '../models/job.models.js';
import { Company } from '../models/company.models.js';
import { Application } from '../models/application.models.js';
import {
  asyncHandler,
  HttpError,
  objectId,
  text,
  number,
  list,
  pagination,
  pageInfo,
  escapeRegex,
} from '../utils/http.js';
import { JOB_TYPES } from '../utils/constants.js';
const jobFields =
  'title description requirements salary experienceLevel location jobType position company createdAt updatedAt';
const companyFields = 'companyName description website location logo';
export const postJob = asyncHandler(async (req, res) => {
  const body = req.body;
  const companyId = objectId(body.companyId);
  if (!(await Company.exists({ _id: companyId, userId: req.id })))
    throw new HttpError(404, 'Company not found');
  const requirements = list(body.requirements, 'requirements');
  if (!requirements.length) throw new HttpError(400, 'At least one requirement is required');
  const jobType = text(body.jobType, 'job type');
  if (!JOB_TYPES.includes(jobType))
    throw new HttpError(400, 'Invalid job type');
  const job = await Job.create({
    title: text(body.title, 'title'),
    description: text(body.description, 'description', { max: 10000 }),
    location: text(body.location, 'location'),
    requirements,
    salary: number(body.salary, 'salary'),
    jobType,
    experienceLevel: number(body.experience, 'experience', { max: 60 }),
    position: number(body.position, 'positions', { min: 1, max: 10000, integer: true }),
    company: companyId,
    created_by: req.id,
  });
  res.status(201).json({
    success: true,
    message: 'New job created',
    job: await Job.findById(job._id).select(jobFields).populate('company', companyFields),
  });
});
export const getAllJobs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.keyword)
    filter.$text = { $search: text(req.query.keyword, 'keyword', { max: 100 }) };
  if (req.query.location)
    filter.location = new RegExp(
      escapeRegex(text(req.query.location, 'location', { max: 100 })),
      'i',
    );
  if (req.query.category)
    filter.title = new RegExp(escapeRegex(text(req.query.category, 'category', { max: 100 })), 'i');
  if (req.query.minSalary !== undefined || req.query.maxSalary !== undefined) {
    const min = number(req.query.minSalary ?? 0, 'minimum salary');
    const max = number(req.query.maxSalary ?? 1000000, 'maximum salary');
    if (min > max) throw new HttpError(400, 'Minimum salary cannot exceed maximum salary');
    filter.salary = { $gte: min, $lte: max };
  }
  const { page, limit, skip } = pagination(req.query);
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .select(jobFields)
      .populate('company', companyFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);
  res.json({ success: true, jobs, pagination: pageInfo(page, limit, total) });
});
export const getJobById = asyncHandler(async (req, res) => {
  const id = objectId(req.params.id);
  const job = await Job.findById(id).select(jobFields).populate('company', companyFields).lean();
  if (!job) throw new HttpError(404, 'Job not found');
  const [applicationCount, ownApplication] = await Promise.all([
    Application.countDocuments({ job: id }),
    req.user?.role === 'student'
      ? Application.findOne({ job: id, applicant: req.id }).select('status').lean()
      : null,
  ]);
  res.json({
    success: true,
    job: {
      ...job,
      applicationCount,
      hasApplied: Boolean(ownApplication),
      applicationStatus: ownApplication?.status || null,
    },
  });
});
export const getRecruiterJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = { created_by: req.id };
  if (req.query.keyword)
    filter.title = new RegExp(escapeRegex(text(req.query.keyword, 'keyword', { max: 100 })), 'i');
  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .select(jobFields)
      .populate('company', companyFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Job.countDocuments(filter),
  ]);
  res.json({ success: true, jobs, pagination: pageInfo(page, limit, total) });
});
