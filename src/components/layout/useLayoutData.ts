// Platform code: all header/footer logic lives here (auth, cart, navigation).
// Header.tsx and Footer.tsx are design-only and must read everything from LayoutData.
import { policies } from '@/src/features/policies/policies'
import { usePageLayers } from '@/src/features/pages/usePageLayers'
import { categorySlug } from '@/src/lib/slugs'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useAuthSelector } from '@/state/auth/selectors'
import { useCartItemCount } from '@/state/cart/selectors'
import { useGetCartQuery } from '@/state/cart/api'
import { logout as logoutAction } from '@/state/auth/slice'
import { useGetCategoriesQuery } from '@/state/categories/api'
import type { Category } from '../../../types/category.types'
import type { AppDispatch } from '@/state/store'
import { layoutConfig } from './layout.config'
import { locale, type LocaleLabels } from './locale'

export interface NavLink {
  label: string
  to: string
}

export interface FooterLinkGroup {
  title: string
  links: NavLink[]
}

export interface LayoutData {
  brandName: string
  tagline: string
  /** The customer's logo image URL, or '' when they have none. Show it next to or instead of the brand name. */
  logoUrl: string
  year: number
  /** Fixed UI words (Cart, Sign in...) in the site's language. Use these instead of hard-coded text. */
  labels: LocaleLabels
  isAuthenticated: boolean
  firstName: string
  profilePic: string
  accountMenuLinks: NavLink[]
  /** Primary navigation, already filtered for auth state and enabled pages. */
  navLinks: NavLink[]
  /** Live top-level categories as /lc/:slug links; empty while loading or when the store has none. */
  categoryLinks: NavLink[]
  /** True when the cart button should be shown (cart enabled and signed in, or a guest cart has items). */
  showCart: boolean
  cartCount: number
  cartLink: string
  /** Sign-in / sign-up targets, or null when that page is disabled. */
  signInLink: string | null
  signUpLink: string | null
  footerLinkGroups: FooterLinkGroup[]
  mobileOpen: boolean
  toggleMobile: () => void
  closeMobile: () => void
  logout: () => void
}

export function useLayoutData(brandName: string): LayoutData {
  const isAuthenticated = useAuthSelector(s => s.isAuthenticated)
  const firstName = useAuthSelector(s => s.firstName)
  const profilePic = useAuthSelector(s => s.profilePic)
  // Load the cart on every page, for guests too (their cart is kept by device id). The count and the Cart link below only know
  // about a cart that has been fetched; without this a visitor whose cart already holds something (from an earlier visit)
  // gets "clear conflicting items" on adding and has no Cart link to go and clear it.
  useGetCartQuery()
  const cartCount = useCartItemCount()
  const dispatch = useDispatch<AppDispatch>()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const pages = usePageLayers()
  const { data: categoriesData } = useGetCategoriesQuery({ page: 1, limit: 12 })
  const categoryLinks: NavLink[] = (categoriesData?.categories ?? []).map((cat: Category) => ({
    label: cat.name,
    to: `/lc/${categorySlug(cat)}`,
  }))

  const navLinks: NavLink[] = [{ label: locale.labels.home, to: '/' }]
  const pageLinks: NavLink[] = pages.map(page => ({ label: page.title, to: `/p/${page.slug}` }))
  navLinks.push(...pageLinks.filter(link => link.to === '/p/about-us'))
  navLinks.push({
    label: locale.labels.sell,
    to: isAuthenticated ? '/sell' : '/sign-in?next=%2Fsell',
  })
  if (layoutConfig.features.visitorForms) navLinks.push({ label: locale.labels.formsTitle, to: '/forms' })
  if (layoutConfig.features.donations) navLinks.push({ label: locale.labels.donations, to: '/donations' })
  if (isAuthenticated && layoutConfig.orders) navLinks.push({ label: locale.labels.myOrders, to: '/orders' })

  const accountMenuLinks: NavLink[] = isAuthenticated
    ? [
        { label: locale.labels.myAccount, to: '/account' },
        ...(layoutConfig.features.savedListings ? [{ label: locale.labels.savedListings, to: '/saved-listings' }] : []),
        ...(layoutConfig.features.sellerAccounts ? [{ label: locale.labels.sellerAccounts, to: '/seller/accounts' }] : []),
        { label: locale.labels.sell, to: '/sell' },
        ...(layoutConfig.orders ? [{ label: locale.labels.myOrders, to: '/orders' }] : []),
        ...(layoutConfig.features.manageListings ? [{ label: locale.labels.manageListings, to: '/manage-listings' }] : []),
        ...(layoutConfig.features.sellerInsights ? [{ label: locale.labels.sellerInsights, to: '/seller/insights' }] : []),
      ]
    : []

  const quickLinks: NavLink[] = [{ label: locale.labels.home, to: '/' }]
  if (layoutConfig.orders) quickLinks.push({ label: locale.labels.myOrders, to: '/orders' })
  if (layoutConfig.cart) quickLinks.push({ label: locale.labels.cart, to: '/cart' })
  if (layoutConfig.features.visitorForms) quickLinks.push({ label: locale.labels.formsTitle, to: '/forms' })
  if (layoutConfig.features.donations) quickLinks.push({ label: locale.labels.donations, to: '/donations' })

  const accountLinks: NavLink[] = []
  if (layoutConfig.signIn) accountLinks.push({ label: locale.labels.signIn, to: '/sign-in' })
  if (layoutConfig.signUp) accountLinks.push({ label: locale.labels.createAccount, to: '/sign-up' })

  const footerLinkGroups: FooterLinkGroup[] = [{ title: locale.labels.quickLinks, links: quickLinks }]
  if (accountLinks.length > 0) footerLinkGroups.push({ title: locale.labels.account, links: accountLinks })
  if (pageLinks.length > 0) footerLinkGroups[0].links.push(...pageLinks)
  footerLinkGroups.push({ title: locale.labels.policies, links: policies.map(policy => ({ label: policy.title, to: `/policy/${policy.slug}` })) })

  return {
    brandName,
    tagline: layoutConfig.tagline,
    logoUrl: layoutConfig.logoUrl,
    year: new Date().getFullYear(),
    labels: locale.labels,
    isAuthenticated,
    firstName: firstName || '',
    profilePic: profilePic || '',
    accountMenuLinks,
    navLinks,
    categoryLinks,
    showCart: layoutConfig.cart && (isAuthenticated || cartCount > 0),
    cartCount,
    cartLink: '/cart',
    signInLink: layoutConfig.signIn ? '/sign-in' : null,
    signUpLink: layoutConfig.signUp ? '/sign-up' : null,
    footerLinkGroups,
    mobileOpen,
    toggleMobile: () => setMobileOpen(open => !open),
    closeMobile: () => setMobileOpen(false),
    logout: () => {
      setMobileOpen(false)
      dispatch(logoutAction())
      navigate(layoutConfig.signIn ? '/sign-in' : '/')
    },
  }
}
