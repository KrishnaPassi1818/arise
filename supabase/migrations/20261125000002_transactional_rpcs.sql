-- ARISE 1.0.0 Transactional & Idempotent RPCs

create or replace function public.compute_level_from_xp(p_total_xp int)
returns int
language plpgsql
immutable
as $$
declare
  v_rem int := greatest(0, p_total_xp);
  v_level int := 1;
  v_need int;
begin
  loop
    v_need := 100 + (v_level - 1) * 25;
    exit when v_rem < v_need;
    v_rem := v_rem - v_need;
    v_level := v_level + 1;
  end loop;
  return v_level;
end;
$$;

-- Idempotent Quest Completion RPC (server-authoritative rewards)
create or replace function public.complete_quest_rpc(
  p_profile_id uuid,
  p_instance_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_existing public.reward_ledger%rowtype;
  v_instance public.quest_instances%rowtype;
  v_quest public.quests%rowtype;
  v_stats public.hunter_stats%rowtype;
  v_base_xp int;
  v_base_gold int;
  v_attr_gain int;
  v_new_xp int;
  v_new_level int;
  v_ledger_id uuid;
begin
  if not public.is_profile_owner(p_profile_id) then
    raise exception 'unauthorized';
  end if;

  select * into v_existing from public.reward_ledger
  where user_id = p_profile_id and idempotency_key = p_idempotency_key;

  if found then
    select * into v_stats from public.hunter_stats where user_id = p_profile_id;
    return jsonb_build_object(
      'eventId', p_idempotency_key,
      'status', 'already_processed',
      'xpAwarded', v_existing.xp_delta,
      'goldAwarded', v_existing.gold_delta,
      'attributeChanges', v_existing.attribute_deltas,
      'levelUp', false,
      'newLevel', v_stats.level,
      'newRank', v_stats.rank,
      'ledgerEntryId', v_existing.id
    );
  end if;

  select * into v_instance from public.quest_instances
  where id = p_instance_id and user_id = p_profile_id for update;
  if not found then
    raise exception 'quest_instance_not_found';
  end if;

  select * into v_quest from public.quests where id = v_instance.quest_id;
  select * into v_stats from public.hunter_stats where user_id = p_profile_id for update;

  v_base_xp := case v_quest.difficulty
    when 'small' then 10
    when 'medium' then 20
    when 'large' then 35
    else 50
  end;
  v_base_gold := case v_quest.difficulty
    when 'small' then 4
    when 'medium' then 8
    when 'large' then 14
    else 20
  end;
  v_attr_gain := case v_quest.difficulty
    when 'small' then 1
    when 'medium' then 2
    when 'large' then 3
    else 4
  end;

  update public.quest_instances
  set status = 'completed', completed_at = now(), updated_at = now()
  where id = p_instance_id;

  v_new_xp := v_stats.total_xp + v_base_xp;
  v_new_level := public.compute_level_from_xp(v_new_xp);

  update public.hunter_stats
  set
    total_xp = v_new_xp,
    level = v_new_level,
    gold = gold + v_base_gold,
    strength = strength + case when v_quest.target_attribute = 'strength' then v_attr_gain else 0 end,
    vitality = vitality + case when v_quest.target_attribute = 'vitality' then v_attr_gain else 0 end,
    intelligence = intelligence + case when v_quest.target_attribute = 'intelligence' then v_attr_gain else 0 end,
    discipline = discipline + case when v_quest.target_attribute = 'discipline' then v_attr_gain else 0 end,
    sense = sense + case when v_quest.target_attribute = 'sense' then v_attr_gain else 0 end,
    updated_at = now()
  where user_id = p_profile_id;

  insert into public.reward_ledger (
    user_id, source_type, source_id, idempotency_key,
    xp_delta, gold_delta, attribute_deltas, reason
  ) values (
    p_profile_id, 'quest', p_instance_id::text, p_idempotency_key,
    v_base_xp, v_base_gold,
    jsonb_build_object(v_quest.target_attribute, v_attr_gain),
    'Completed quest: ' || v_quest.title
  ) returning id into v_ledger_id;

  return jsonb_build_object(
    'eventId', p_idempotency_key,
    'status', 'accepted',
    'xpAwarded', v_base_xp,
    'goldAwarded', v_base_gold,
    'attributeChanges', jsonb_build_object(v_quest.target_attribute, v_attr_gain),
    'levelUp', v_new_level > v_stats.level,
    'newLevel', v_new_level,
    'newRank', v_stats.rank,
    'ledgerEntryId', v_ledger_id
  );
end;
$$;

-- Server-authoritative Store Purchase RPC
create or replace function public.purchase_item_rpc(
  p_profile_id uuid,
  p_item_id uuid,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_item public.inventory_items%rowtype;
  v_stats public.hunter_stats%rowtype;
  v_inv public.user_inventory%rowtype;
begin
  if not public.is_profile_owner(p_profile_id) then
    raise exception 'unauthorized';
  end if;

  select * into v_item from public.inventory_items where id = p_item_id;
  if not found then
    raise exception 'item_not_found';
  end if;

  select * into v_inv from public.user_inventory
  where user_id = p_profile_id and item_id = p_item_id;
  if found then
    select * into v_stats from public.hunter_stats where user_id = p_profile_id;
    return jsonb_build_object('status', 'already_owned', 'remainingGold', v_stats.gold);
  end if;

  select * into v_stats from public.hunter_stats where user_id = p_profile_id for update;
  if v_stats.gold < v_item.price_gold then
    raise exception 'insufficient_gold';
  end if;

  update public.hunter_stats
  set gold = gold - v_item.price_gold, updated_at = now()
  where user_id = p_profile_id;

  insert into public.user_inventory (user_id, item_id, equipped)
  values (p_profile_id, p_item_id, false);

  insert into public.reward_ledger (
    user_id, source_type, source_id, idempotency_key,
    xp_delta, gold_delta, attribute_deltas, reason
  ) values (
    p_profile_id, 'admin_adjustment', p_item_id::text, p_idempotency_key,
    0, -v_item.price_gold, '{}'::jsonb, 'Purchased item: ' || v_item.name
  );

  return jsonb_build_object('status', 'purchased', 'remainingGold', v_stats.gold - v_item.price_gold);
end;
$$;
