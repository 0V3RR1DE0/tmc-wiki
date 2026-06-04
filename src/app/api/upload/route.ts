import { NextRequest, NextResponse } from 'next/server';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';

// Configure S3 client for Cloudflare R2
const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const type = formData.get('type') as 'image' | 'schematic';
    
    if (!file || !type) {
      return NextResponse.json({ error: 'Missing file or type' }, { status: 400 });
    }

    // 3. Validate file types
    if (type === 'schematic' && !file.name.endsWith('.litematica')) {
      return NextResponse.json({ error: 'Invalid schematic format. Must be .litematica' }, { status: 400 });
    }
    if (type === 'image' && !file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Invalid image format.' }, { status: 400 });
    }

    // 4. Prepare upload
    const buffer = Buffer.from(await file.arrayBuffer());
    const uuid = crypto.randomUUID();
    const ext = file.name.split('.').pop();
    const folder = type === 'image' ? 'images' : 'schematics';
    const key = `${folder}/${user.id}/${uuid}.${ext}`;

    // 5. Upload to R2
    const command = new PutObjectCommand({
      Bucket: 'tmc-archive',
      Key: key,
      Body: buffer,
      ContentType: file.type,
    });

    await s3Client.send(command);

    // Return the relative path (can be used to construct public URLs later depending on your domain)
    return NextResponse.json({ path: key, size: file.size });

  } catch (error) {
    console.error('Upload error:', error);
    const message = error instanceof Error ? error.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}