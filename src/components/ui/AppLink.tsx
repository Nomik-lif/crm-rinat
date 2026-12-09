import NextLink from 'next/link'
import type { ComponentProps } from 'react'

/**
 * The app's link: next/link without pre-loading. Pre-loading ran the sign-in check once per visible link,
 * which tripped Supabase's rate limit and left links (such as client "edit") doing nothing.
 */
export default function AppLink(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />
}
