create table if not exists public_trial_feedback (
  id bigint generated always as identity primary key,
  ease text not null check(ease in ('mudah','cukup','sulit')),
  section text not null,
  message text not null check(char_length(message) between 5 and 1200),
  submitted_at timestamptz not null default now()
);
create table if not exists public_trial_feedback_limit (
  window_key text primary key,
  n int not null,
  created_at timestamptz not null default now()
);
