# Free launch and paid plans

Migration `00038_launch_free.sql` starts with the database switch on. Apply it
before releasing the matching app update with `LAUNCH_FREE = true` in
`lib/plans.ts`. The directory, new enquiries and public rate-card previews use
the same database rule for published listings.

## Turn paid plans back on

1. Set `LAUNCH_FREE = false` in `lib/plans.ts`. Build and release that app version.
2. As a database admin, run this SQL immediately after the app release.

   ```sql
   update public.app_settings
   set launch_free = false
   where singleton
   returning launch_free;
   ```

3. Check that the query returns one row with `false`. Verify that a published
   listing past its trial or paid term and 48-hour grace period drops out of
   search, stops taking new enquiries and loses its public rate-card preview.

Keep the two changes close together. While the new app is rolling out, the
database still accepts enquiries and exposes previews for published listings.

To resume free launch, run the same SQL with `launch_free = true` first, then
release the app with `LAUNCH_FREE = true`. Trial and payment dates keep their
original values, including dates that passed during the free launch.

For a full schema rollback, release the app with `LAUNCH_FREE = false` first,
then run `supabase/rollback/00038_launch_free.sql` as a database admin. It
restores the rule from migration 00036 and removes the launch setting.
