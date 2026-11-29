begin;
drop function if exists public.review_learning_v1(bigint, text);
drop function if exists public.list_learning_v1(text, integer);
drop function if exists public.is_learning_reviewer_v1();
drop function if exists public.delete_my_learning_v1(text);
drop function if exists public.contribute_learning_v1(text, text, text);
drop table if exists public.learning_contributions;
commit;
