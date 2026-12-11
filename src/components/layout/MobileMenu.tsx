import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { NavLink } from 'react-router-dom'
import {
  BadgePercent,
  ChevronLeft,
  Home,
  Info,
  LayoutGrid,
  Package,
  Phone,
  ShoppingBag,
  X,
  type LucideIcon,
} from 'lucide-react'
import StoreWordmark from '../common/StoreWordmark'
import WhatsAppIcon from '../common/WhatsAppIcon'
import { useLocale } from '../../hooks/useLocale'
import { openWhatsAppChat } from '../../utils/whatsapp'

const linkIcons: Record<string, LucideIcon> = {
  '/': Home,
  '/products': ShoppingBag,
  '/account/orders': Package,
  '/my-orders': Package,
  '/categories': LayoutGrid,
  '/offers': BadgePercent,
  '/about': Info,
  '/contact': Phone,
}

interface MobileMenuProps {
  open: boolean
  links: Array<{ to: string; label: string }>
  onClose: () => void
}

export default function MobileMenu({ open, links, onClose }: MobileMenuProps) {
  const { t } = useLocale()
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', onKeyDown)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previous
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="mobile-menu-root">
      <button type="button" className="mobile-menu-backdrop" aria-label={t('common.close')} onClick={onClose} />
      <div className="mobile-menu" role="dialog" aria-modal="true" aria-label={t('nav.mobileAria')}>
        <div className="mobile-menu-bar">
          <div className="mobile-menu-brand-row">
            <StoreWordmark />
            <button ref={closeRef} type="button" className="mobile-menu-close" aria-label={t('common.closeMenu')} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>
        <nav aria-label={t('nav.mobileAria')}>
          {links.map((link) => {
            const Icon = linkIcons[link.to] ?? LayoutGrid
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/' || link.to === '/account/orders' || link.to === '/my-orders'}
                onClick={onClose}
                className={({ isActive }) => (isActive ? 'mobile-menu-link is-active' : 'mobile-menu-link')}
              >
                <span className="mobile-menu-icon">
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="mobile-menu-label">{link.label}</span>
                <ChevronLeft size={16} className="mobile-menu-chevron" aria-hidden />
              </NavLink>
            )
          })}
        </nav>
        <div className="mobile-menu-foot">
          <button
            type="button"
            className="mobile-menu-whatsapp"
            onClick={() => {
              openWhatsAppChat()
              onClose()
            }}
          >
            <WhatsAppIcon size={18} />
            {t('common.whatsapp')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
