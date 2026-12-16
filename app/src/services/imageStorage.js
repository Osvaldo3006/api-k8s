const { randomUUID } = require("node:crypto");
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

// S3_ENDPOINT points at an S3-compatible store, such as one in the cluster; those serve buckets by path, not by subdomain.
// Without it the client uses AWS S3 in REGION.
const client = () => new S3Client({
    region: process.env.REGION,
    ...(process.env.S3_ENDPOINT && { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true })
});

// A single PutObject is enough: API Gateway caps request payloads at 10 MB.
async function uploadImage(image) {
    const key = `${randomUUID()}/${image.name}`;
    await client().send(new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: image.data
    }));
    return key;
}

async function deleteImage(key) {
    await client().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
}

module.exports = { uploadImage, deleteImage };
