-- FINTRACK AI — keep wallet balances in sync with transactions
-- Run after 0001_init.sql in Supabase Dashboard → SQL Editor.

create or replace function public.sync_wallet_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.wallet_id is not null then
      update public.wallets
        set balance = balance
          + case new.type
              when 'income' then new.amount
              when 'expense' then -new.amount
              else 0
            end
        where id = new.wallet_id and user_id = new.user_id;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.wallet_id is not null then
      update public.wallets
        set balance = balance
          - case old.type
              when 'income' then old.amount
              when 'expense' then -old.amount
              else 0
            end
        where id = old.wallet_id and user_id = old.user_id;
    end if;
    return old;
  end if;

  -- UPDATE: reverse the old effect, then apply the new one.
  if old.wallet_id is not null then
    update public.wallets
      set balance = balance
        - case old.type
            when 'income' then old.amount
            when 'expense' then -old.amount
            else 0
          end
      where id = old.wallet_id and user_id = old.user_id;
  end if;

  if new.wallet_id is not null then
    update public.wallets
      set balance = balance
        + case new.type
            when 'income' then new.amount
            when 'expense' then -new.amount
            else 0
          end
      where id = new.wallet_id and user_id = new.user_id;
  end if;

  return new;
end;
$$;

drop trigger if exists transactions_sync_wallet on public.transactions;
create trigger transactions_sync_wallet
after insert or update or delete on public.transactions
for each row execute function public.sync_wallet_balance();

-- Backfill balances for users who already have transactions.
update public.wallets w
set balance = coalesce((
  select sum(
    case t.type
      when 'income' then t.amount
      when 'expense' then -t.amount
      else 0
    end
  )
  from public.transactions t
  where t.wallet_id = w.id
), 0);
