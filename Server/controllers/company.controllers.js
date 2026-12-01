import { Company } from '../models/company.models.js';
import {
  asyncHandler,
  HttpError,
  objectId,
  text,
  pagination,
  pageInfo,
  escapeRegex,
} from '../utils/http.js';
const fields = 'companyName description website location logo createdAt updatedAt';
export const registerCompany = asyncHandler(async (req, res) => {
  const company = await Company.create({
    companyName: text(req.body.companyName, 'company name'),
    userId: req.id,
  });
  res.status(201).json({
    success: true,
    message: 'Company registered successfully',
    company: { _id: company._id, companyName: company.companyName },
  });
});
export const getCompanyDetailsByUser = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query);
  const filter = { userId: req.id };
  if (req.query.keyword)
    filter.companyName = new RegExp(
      escapeRegex(text(req.query.keyword, 'keyword', { max: 100 })),
      'i',
    );
  const [companies, total] = await Promise.all([
    Company.find(filter).select(fields).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);
  res.json({ success: true, companies, pagination: pageInfo(page, limit, total) });
});
export const getCompanyDetailsById = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ _id: objectId(req.params.id), userId: req.id }).select(
    fields,
  );
  if (!company) throw new HttpError(404, 'Company not found');
  res.json({ success: true, company });
});
export const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ _id: objectId(req.params.id), userId: req.id }).select(
    '+logoAssetId',
  );
  if (!company) throw new HttpError(404, 'Company not found');
  const body = req.body;
  if (body.companyName !== undefined) company.companyName = text(body.companyName, 'company name');
  for (const [key, max] of [
    ['description', 5000],
    ['website', 2000],
    ['location', 200],
  ]) {
    if (body[key] !== undefined) company[key] = text(body[key], key, { empty: true, max });
  }
  if (company.website) {
    let url;
    try {
      url = new URL(company.website);
    } catch {
      throw new HttpError(400, 'Website must be an HTTP or HTTPS URL');
    }
    if (!['https:', 'http:'].includes(url.protocol))
      throw new HttpError(400, 'Website must be an HTTP or HTTPS URL');
  }
  const media = req.app.locals.media;
  const oldLogo = company.logoAssetId;
  let upload;
  try {
    if (req.file) {
      upload = await media.upload(req.file);
      company.logo = upload.secure_url;
      company.logoAssetId = upload.public_id;
    }
    await company.save();
  } catch (error) {
    if (upload) await media.destroy(upload.public_id);
    throw error;
  }
  if (upload) await media.destroy(oldLogo);
  const result = await Company.findById(company._id).select(fields);
  res.json({ success: true, message: 'Company information updated', company: result });
});
