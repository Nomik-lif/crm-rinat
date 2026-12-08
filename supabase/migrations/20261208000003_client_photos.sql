-- Client profile pictures: three fields on the client, and a private folder for the JPEG files.
ALTER TABLE clients
  ADD COLUMN photo_original_path TEXT,
  ADD COLUMN photo_token TEXT,
  ADD COLUMN photo_crop JSONB,
  ADD CONSTRAINT clients_photo_complete CHECK (num_nulls(photo_original_path, photo_token, photo_crop) IN (0, 3));

-- Storage requests do not run with the public search path
ALTER FUNCTION public.is_staff() SET search_path = public;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('client-photos', 'client-photos', false, 524288, ARRAY['image/jpeg']);

-- Files are only added and deleted, never overwritten
CREATE POLICY "staff: read client photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'client-photos' AND public.is_staff());
CREATE POLICY "staff: add client photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'client-photos' AND public.is_staff());
CREATE POLICY "staff: delete client photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'client-photos' AND public.is_staff());
