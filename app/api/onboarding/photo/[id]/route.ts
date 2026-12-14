import { phoneDemoEnabled } from "@/lib/auth-phone";
import { onboardingDemo } from "@/lib/onboarding-demo";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = phoneDemoEnabled() ? onboardingDemo.photos.get(id) : undefined;
  return photo ? new Response(photo, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600" },
  }) : new Response(null, { status: 404 });
}
