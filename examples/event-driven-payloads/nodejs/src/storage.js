import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { config } from './config.js';

// forcePathStyle is needed for MinIO. requestChecksumCalculation avoids a checksum header that some S3-compatible servers reject.
export const s3 = new S3Client({
  endpoint: config.storage.endpoint,
  region: config.storage.region,
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
  credentials: {
    accessKeyId: config.storage.accessKeyId,
    secretAccessKey: config.storage.secretAccessKey,
  },
});

const Bucket = config.storage.bucket;

export async function putObject(key, body) {
  await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: 'application/json' }));
}

// Returns null when the blob does not exist.
export async function getObject(key) {
  try {
    const response = await s3.send(new GetObjectCommand({ Bucket, Key: key }));
    return Buffer.from(await response.Body.transformToByteArray());
  } catch (error) {
    if (error.name === 'NoSuchKey') return null;
    throw error;
  }
}

export async function deleteObject(key) {
  await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
}
