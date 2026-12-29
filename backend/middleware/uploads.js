const fs = require('node:fs/promises');
const path = require('node:path');
const {randomUUID} = require('node:crypto');
const multer = require('multer');

const directory = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '../uploads'));
const extensions = new Map([
    ['image/png','png'], ['image/jpeg','jpg'], ['image/webp','webp'],
    ['image/gif','gif'], ['video/mp4','mp4'], ['video/webm','webm']
]);

function matchesHeader({buffer, mimetype}) {
    const starts = hex => buffer.subarray(0, hex.length / 2).equals(Buffer.from(hex, 'hex'));
    switch (mimetype) {
        case 'image/png': return starts('89504e470d0a1a0a');
        case 'image/jpeg': return starts('ffd8ff');
        case 'image/webp': return starts('52494646') && buffer.toString('ascii',8,12) === 'WEBP';
        case 'image/gif': return starts('47494638');
        case 'video/mp4': return buffer.toString('ascii',4,8) === 'ftyp';
        case 'video/webm': return starts('1a45dfa3');
        default: return false;
    }
}

async function storeFile(file, prefix = '') {
    const filename = prefix + randomUUID() + '.' + extensions.get(file.mimetype);
    await fs.writeFile(path.join(directory, filename), file.buffer, {flag:'wx'});
    return {filename, url:'/uploads/' + filename};
}

const profileUpload = multer({limits:{files:1, fileSize:5*1024*1024}});
const profilePicture = [
    profileUpload.single('profilePicture'),
    async (req,res,next) => {
        const file = req.file;
        if (!file?.mimetype.startsWith('image/') || !matchesHeader(file)) {
            return res.status(400).json({success:false, message:'Choose a PNG, JPEG, GIF or WebP image'});
        }
        try {
            const data = await storeFile(file, 'profile-');
            res.json({success:true, message:'Profile picture uploaded successfully', data});
        } catch (error) {
            next(error);
        }
    }
];

module.exports = {directory, matchesHeader, profilePicture, storeFile};
