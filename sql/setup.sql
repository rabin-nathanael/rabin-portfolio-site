-- Run this once in Supabase SQL Editor.
create table if not exists public.portfolio_content (
  id integer primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.portfolio_content (id, content)
values (1, '{
  "profile": {"name":"Rabin Nathanael Orlando Naiborhu","role":"Information Systems Student · BINUS University","location":"Indonesia","email":"","phone":"","linkedin":"","github":"","website":"","headline":"Turning ideas into useful digital experiences.","about":"I am an Information Systems student interested in the intersection of business, technology, and user experience. This portfolio showcases selected academic projects and learning experiences.","cvUrl":"","avatarUrl":""},
  "projects": [], "skills": [], "certificates": [], "experiences": [],
  "settings": {"accent":"#b7f36b","dark":true}
}')
on conflict (id) do nothing;

-- Storage bucket for project images, certificates, and CV files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-files', 'portfolio-files', true, 15728640,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf'])
on conflict (id) do update set public = true, file_size_limit = 15728640;

-- The app accesses the table and Storage with the service-role key on the server.
-- Never put the service-role key in browser-side JavaScript.
