// Server-safe: sin 'use client'. Setups guardados de la DPS Calculator
import type { SetupData } from '@/lib/dps/saved';
import { supabase } from '@/lib/supabase';

export interface SetupFields {
  name: string;
  thumbnail_url: string | null;
  data: SetupData;
  is_public: boolean;
}

export interface Setup extends SetupFields {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export async function fetchCommunitySetups(): Promise<Setup[]> {
  const { data, error } = await supabase
    .from('dps_setups')
    .select('*')
    .eq('is_public', true)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Setup[];
}

export async function fetchMySetups(userId: string): Promise<Setup[]> {
  const { data, error } = await supabase
    .from('dps_setups')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data as Setup[];
}

export async function fetchFollowedSetups(userId: string): Promise<Setup[]> {
  const { data, error } = await supabase
    .from('dps_setup_follows')
    .select('dps_setups(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data as unknown as { dps_setups: Setup | null }[]).flatMap(
    row => row.dps_setups ?? []
  );
}

export async function fetchSetupById(id: string): Promise<Setup | null> {
  const { data } = await supabase
    .from('dps_setups')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (data) return data as Setup;

  // Privado: RLS no lo lista, pero se puede abrir conociendo el link
  const { data: linked } = await supabase
    .rpc('get_setup_by_link', { link_id: id })
    .maybeSingle();
  return linked as Setup | null;
}

export async function createSetup(userId: string, fields: SetupFields) {
  const { data, error } = await supabase
    .from('dps_setups')
    .insert({ ...fields, user_id: userId })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function updateSetup(id: string, fields: SetupFields) {
  // single(): si RLS no dejó tocar ninguna fila, es un error
  const { error } = await supabase
    .from('dps_setups')
    .update(fields)
    .eq('id', id)
    .select('id')
    .single();
  if (error) throw error;
}

export async function deleteSetup(id: string) {
  const { error } = await supabase.from('dps_setups').delete().eq('id', id);
  if (error) throw error;
}

export async function followSetup(userId: string, setupId: string) {
  const { error } = await supabase
    .from('dps_setup_follows')
    .insert({ user_id: userId, setup_id: setupId });
  if (error) throw error;
}

export async function unfollowSetup(userId: string, setupId: string) {
  const { error } = await supabase
    .from('dps_setup_follows')
    .delete()
    .eq('user_id', userId)
    .eq('setup_id', setupId);
  if (error) throw error;
}

export async function checkIsFollowingSetup(userId: string, setupId: string) {
  const { data } = await supabase
    .from('dps_setup_follows')
    .select('setup_id')
    .eq('user_id', userId)
    .eq('setup_id', setupId)
    .maybeSingle();
  return data !== null;
}
