const path = require('path');
const fs = require('fs');

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIMES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB strictly

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('multipart/form-data')) {
      return resolve({ fields: {}, file: null });
    }

    const match = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!match) {
      return resolve({ fields: {}, file: null });
    }
    const boundary = match[1] || match[2];
    const boundaryBuffer = Buffer.from(`--${boundary}`);

    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const fields = {};
      let file = null;

      let start = 0;
      while (start < buffer.length) {
        const boundaryIndex = buffer.indexOf(boundaryBuffer, start);
        if (boundaryIndex === -1) break;

        const nextBoundaryIndex = buffer.indexOf(boundaryBuffer, boundaryIndex + boundaryBuffer.length);
        if (nextBoundaryIndex === -1) break;

        const part = buffer.subarray(boundaryIndex + boundaryBuffer.length, nextBoundaryIndex);
        start = nextBoundaryIndex;

        const headerEnd = part.indexOf('\r\n\r\n');
        if (headerEnd === -1) continue;

        const headerStr = part.subarray(0, headerEnd).toString('utf8');
        let body = part.subarray(headerEnd + 4);
        if (body.subarray(body.length - 2).toString('utf8') === '\r\n') {
          body = body.subarray(0, body.length - 2);
        }

        const nameMatch = headerStr.match(/name="([^"]+)"/);
        const filenameMatch = headerStr.match(/filename="([^"]+)"/);
        const contentTypeMatch = headerStr.match(/Content-Type:\s*([^\r\n]+)/i);

        if (nameMatch) {
          const fieldName = nameMatch[1];
          if (filenameMatch) {
            const originalname = filenameMatch[1];
            const mimetype = contentTypeMatch ? contentTypeMatch[1].trim() : 'application/octet-stream';
            file = {
              fieldName,
              originalname,
              mimetype,
              buffer: body,
              size: body.length
            };
          } else {
            fields[fieldName] = body.toString('utf8');
          }
        }
      }
      resolve({ fields, file });
    });
    req.on('error', reject);
  });
}

async function uploadAttachment(req, res, next) {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  try {
    const { fields, file } = await parseMultipart(req);
    req.body = { ...req.body, ...fields };

    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        return res.status(400).json({
          error: 'حجم فایل غیرمجاز',
          message: 'حجم فایل پیوست نباید بیشتر از ۲ مگابایت باشد'
        });
      }

      const ext = path.extname(file.originalname).toLowerCase();
      const isAllowedExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext);
      const isAllowedMime = ALLOWED_MIMES.includes(file.mimetype.toLowerCase());

      if (!isAllowedMime || !isAllowedExt) {
        return res.status(400).json({
          error: 'فایل غیرمجاز',
          message: 'فرمت فایل غیرمجاز است. تنها تصاویر (PNG, JPEG, WEBP) مجاز هستند.'
        });
      }

      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      const safeExt = ext || '.png';
      const filename = `file-${uniqueSuffix}${safeExt}`;
      const filePath = path.join(uploadsDir, filename);

      fs.writeFileSync(filePath, file.buffer);

      req.file = {
        fieldname: file.fieldName,
        originalname: file.originalname,
        filename: filename,
        path: filePath,
        mimetype: file.mimetype,
        size: file.size
      };
    }

    next();
  } catch (error) {
    console.error('[Upload Middleware Error]', error);
    return res.status(400).json({
      error: 'خطای بارگذاری فایل',
      message: 'خطایی در پردازش فایل ارسالی رخ داد'
    });
  }
}

module.exports = {
  uploadAttachment
};
