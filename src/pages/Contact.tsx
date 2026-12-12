import { Clock, Phone } from 'lucide-react'
import { type ReactNode } from 'react'
import WhatsAppIcon from '../components/common/WhatsAppIcon'
import { storeConfig } from '../config/store'
import { useLocale } from '../hooks/useLocale'
import { usePageSeo } from '../hooks/usePageSeo'
import { localized } from '../i18n/types'
import { openWhatsAppChat } from '../utils/whatsapp'

export default function Contact() {
  const { locale, t } = useLocale()
  usePageSeo({
    title: t('contact.seoTitle'),
    description: t('contact.seoDescription'),
    path: '/contact',
  })

  return (
    <section className="mx-auto w-full max-w-[1232px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-xl">
        <p className="text-sm font-semibold text-accent">{t('contact.eyebrow')}</p>
        <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
          {t('contact.title')}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">
          {t('contact.description')}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
            <a
              href={`tel:${storeConfig.phone}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#e11d48] px-3.5 py-2 text-sm font-semibold text-white shadow-[0_6px_14px_rgba(225,29,72,0.22)] transition hover:bg-[#be123c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e11d48]"
            >
              <Phone size={16} aria-hidden />
              {t('contact.callNow')}
            </a>

            <button
              type="button"
              onClick={() => openWhatsAppChat()}
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-3.5 py-2 text-sm font-semibold text-white shadow-[0_6px_14px_rgba(37,211,102,0.22)] transition hover:bg-[#1ebe5d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
            >
              <WhatsAppIcon size={16} />
              {t('common.whatsapp')}
            </button>
          </div>

          <div className="mt-6">
            <p className="text-sm font-semibold text-ink">{t('contact.followUs')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <SocialLink href={storeConfig.facebook} label={t('common.facebook')} icon={FacebookIcon} />
              <SocialLink href={storeConfig.instagram} label={t('common.instagram')} icon={InstagramIcon} />
              <SocialLink href={storeConfig.tiktok} label={t('common.tiktok')} icon={TikTokIcon} />
            </div>
          </div>

          <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted">
            <Clock size={16} className="shrink-0 text-accent" aria-hidden />
            <span>
              {t('contact.hours')}
              <span className="mx-1.5 text-mist">·</span>
              {localized(storeConfig.openingHours, locale)}
            </span>
          </p>
        </div>
    </section>
  )
}

function SocialLink({
  href,
  label,
  icon: Icon,
}: {
  href: string
  label: string
  icon: (props: { size?: number }) => ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full border border-mist bg-white px-3 py-2 text-sm font-semibold text-ink transition hover:border-slate-300 hover:bg-slate-50"
    >
      <Icon size={16} />
      {label}
    </a>
  )
}

function FacebookIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
      <path d="M14.5 8.5V6.8c0-.74.5-1.3 1.6-1.3h1.4V3h-2.3C12.3 3 11 4.5 11 6.6V8.5H8.5V11H11v10h3.5V11H17l.5-2.5h-3Z" />
    </svg>
  )
}

function InstagramIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" stroke="url(#ig)" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.1" stroke="url(#ig)" strokeWidth="1.8" />
      <circle cx="17.15" cy="6.85" r="1.15" fill="#dd2a7b" />
      <defs>
        <linearGradient id="ig" x1="3" y1="21" x2="21" y2="3">
          <stop stopColor="#f58529" />
          <stop offset="0.5" stopColor="#dd2a7b" />
          <stop offset="1" stopColor="#8134af" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function TikTokIcon({ size = 16 }: { size?: number }) {
  const note =
    'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#111" d={note} />
    </svg>
  )
}
