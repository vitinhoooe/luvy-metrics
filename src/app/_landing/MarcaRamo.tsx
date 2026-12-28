'use client'
import { useEffect } from 'react'
import { COOKIE_RAMO, type Ramo } from '@/lib/ramos'

/** Quem chegou pela página do ramo encontra esse ramo já marcado no cadastro. */
export function MarcaRamo({ ramo }: { ramo: Ramo }) {
  useEffect(() => { document.cookie = `${COOKIE_RAMO}=${ramo}; path=/; max-age=2592000; samesite=lax` }, [ramo])
  return null
}
