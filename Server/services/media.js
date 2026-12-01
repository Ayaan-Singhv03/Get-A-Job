import cloudinary from '../utils/cloudinary.js';
export const media = {
  async upload(file, kind = 'image') {
    const data = `data:${file.detectedType.mime};base64,${file.buffer.toString('base64')}`;
    return cloudinary.uploader.upload(data, {
      folder: 'get-a-job',
      resource_type: 'image',
      type: kind === 'resume' ? 'authenticated' : 'upload',
      ...(kind === 'resume' ? { format: 'pdf' } : {}),
    });
  },
  async destroy(publicId, kind = 'image') {
    if (!publicId) return;
    try {
      await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        type: kind === 'resume' ? 'authenticated' : 'upload',
        invalidate: true,
      });
    } catch (error) {
      console.error('Media cleanup failed', { publicId, name: error.name });
    }
  },
  resumeUrl(publicId) {
    return cloudinary.utils.private_download_url(publicId, 'pdf', {
      resource_type: 'image',
      type: 'authenticated',
      expires_at: Math.floor(Date.now() / 1000) + 60,
      attachment: true,
    });
  },
};
