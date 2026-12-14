# Deploy ROLLR on Vercel

1. Create a Supabase project. Apply the SQL files in `supabase/migrations/` in numeric order. Apply `00025_private_originals_bucket.sql` first to create the private originals bucket, then `00026_review_privacy.sql` to apply the latest inquiry, review and upload permissions.
2. Choose storage. The Supabase migrations create the public `portfolio` bucket and private `originals` bucket. For R2, create separate public and private buckets, attach a public HTTPS URL to the public bucket, and issue a bucket-scoped key with read and write access.
3. Import the repository in Vercel using the Next.js preset and Node.js 24. Confirm the function region is Mumbai (`bom1`) as set in `vercel.json`.
4. Set the production variables from [ENV.md](ENV.md) before the production build. Use the final site origin, leave demo data unset, and supply either the R2 settings or the Supabase storage selection. Configure the Turnstile hostname and verify the Resend sender. If using WhatsApp phone sign-in, register `/api/auth-phone/webhook` at the site origin in Meta.
5. Attach the domain in Vercel, update DNS, and add the site origin and `/auth/callback` URL to Supabase Auth. After deployment, check sign-in, notifications, and a photo upload. Confirm the derivative is public and the file received by the server is private.
