import { Application } from '../models/application.models.js';
import { Job } from '../models/job.models.js';
import { User, publicUser } from '../models/user.model.js';
import { asyncHandler, HttpError, objectId, pagination, pageInfo } from '../utils/http.js';
import { APPLICATION_STATUSES } from '../utils/constants.js';
export const applyJob = asyncHandler(async (req, res) => {
  const jobId = objectId(req.params.id);
  if (!(await Job.exists({ _id: jobId }))) throw new HttpError(404, 'Job not found');
  const application = await Application.create({ job: jobId, applicant: req.id });
  res.status(201).json({
    success: true,
    message: 'Application submitted',
    application: { _id: application._id, job: application.job, status: application.status },
  });
});
export const getAppliedJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = { applicant: req.id };
  const [application, total] = await Promise.all([
    Application.find(filter)
      .select('job status createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate({
        path: 'job',
        select: 'title company',
        populate: { path: 'company', select: 'companyName' },
      }),
    Application.countDocuments(filter),
  ]);
  res.json({ success: true, application, pagination: pageInfo(page, limit, total) });
});
async function ownedJob(req, id) {
  const job = await Job.findOne({ _id: objectId(id), created_by: req.id }).select('title');
  if (!job) throw new HttpError(404, 'Job not found');
  return job;
}
export const getApplicants = asyncHandler(async (req, res) => {
  const job = await ownedJob(req, req.params.id);
  const { page, limit, skip } = pagination(req.query);
  const filter = { job: job._id };
  const [applications, total] = await Promise.all([
    Application.find(filter)
      .select('applicant status createdAt')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .populate(
        'applicant',
        'fullname email phoneNumber profile.bio profile.skills profile.resumeOriginalName profile.profilePhoto',
      )
      .lean(),
    Application.countDocuments(filter),
  ]);
  res.json({
    success: true,
    job: {
      _id: job._id,
      title: job.title,
      applications: applications.map((application) => ({
        ...application,
        applicant: application.applicant ? publicUser(application.applicant) : null,
      })),
    },
    pagination: pageInfo(page, limit, total),
  });
});
export const updateStatus = asyncHandler(async (req, res) => {
  const status = req.body.status;
  if (
    typeof status !== 'string' ||
    !APPLICATION_STATUSES.includes(status.toLowerCase())
  )
    throw new HttpError(400, 'Invalid application status');
  const application = await Application.findById(objectId(req.params.id));
  if (!application) throw new HttpError(404, 'Application not found');
  await ownedJob(req, application.job.toString());
  application.status = status.toLowerCase();
  await application.save();
  res.json({
    success: true,
    message: 'Application status updated',
    application: { _id: application._id, status: application.status },
  });
});
export const getApplicantResume = asyncHandler(async (req, res) => {
  const application = await Application.findById(objectId(req.params.id));
  if (!application) throw new HttpError(404, 'Application not found');
  await ownedJob(req, application.job.toString());
  const user = await User.findById(application.applicant).select('+profile.resumeAssetId');
  if (!user?.profile?.resumeAssetId) throw new HttpError(404, 'Resume not available');
  res
    .set('Cache-Control', 'no-store')
    .redirect(req.app.locals.media.resumeUrl(user.profile.resumeAssetId));
});
