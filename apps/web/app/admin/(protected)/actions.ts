'use server';

import { redirect } from 'next/navigation';
import { deleteSession } from '@/lib/session';

export async function logout() {
  await deleteSession();      // le navigateur efface le cookie
  redirect('/admin/login');
}