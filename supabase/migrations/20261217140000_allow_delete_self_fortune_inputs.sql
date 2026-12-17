-- Lets a signed-in user delete their own saved birth input ("기록 삭제").
-- Still owner-only: the policy checks user_id, and anon has no access.

grant delete on table public.self_fortune_inputs to authenticated;

create policy "Users can delete their own fortune input"
  on public.self_fortune_inputs for delete
  to authenticated
  using ((select auth.uid()) = user_id);
