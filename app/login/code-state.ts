import { cookies } from 'next/headers';
import { z } from 'zod';
import { usernameSchema } from '@/lib/site';

export const codeRequestCookie = 'creostats_email_code';
const codeRequestSchema = z.object({
  email:z.email().max(254),
  sponsor:z.boolean(),
  signup:z.boolean().optional(),
  username:usernameSchema.optional(),
});
export type CodeRequest = z.infer<typeof codeRequestSchema>;

export async function readCodeRequest():Promise<CodeRequest | undefined> {
  const raw = (await cookies()).get(codeRequestCookie)?.value;
  if (!raw) return;
  try { return codeRequestSchema.safeParse(JSON.parse(raw)).data; }
  catch { return; }
}
