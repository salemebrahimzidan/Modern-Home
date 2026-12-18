import { Phone, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import StoreWordmark from '../common/StoreWordmark'
import WhatsAppIcon from '../common/WhatsAppIcon'
import { storeConfig } from '../../config/store'
import { useLocale } from '../../hooks/useLocale'

export default function Footer() {
  const { locale, t } = useLocale()
  const ar = locale === 'ar'
  return (
    <footer className="store-footer">
      <div className="footer-content">
        <div>
          <StoreWordmark />
          <p>
            {ar
              ? 'كل احتياجات مطبخك في مكان واحد. أدوات عملية، تفاصيل أنيقة، ولحظات أجمل.'
              : 'Thoughtful kitchen essentials, everyday details, and moments worth sharing.'}
          </p>
        </div>
        <div>
          <h3>{ar ? 'اكتشف مودرن هوم' : 'Explore Modern Home'}</h3>
          <Link to="/products">{t('nav.products')}</Link>
          <Link to="/categories">{t('nav.categories')}</Link>
          <Link to="/offers">{t('nav.offers')}</Link>
          <Link to="/about">{t('nav.about')}</Link>
        </div>
        <div className="footer-contact">
          <h3>{t('nav.contact')}</h3>
          <a className="footer-contact-link" href={'tel:' + storeConfig.whatsapp}>
            <span className="footer-contact-icon">
              <Phone size={16} strokeWidth={2} aria-hidden />
            </span>
            <span>{t('contact.callNow')}</span>
          </a>
          <a
            className="footer-contact-link"
            href={'https://wa.me/' + storeConfig.whatsapp.replace(/\D/g, '')}
            target="_blank"
            rel="noopener"
          >
            <span className="footer-contact-icon footer-contact-icon--whatsapp">
              <WhatsAppIcon size={16} />
            </span>
            <span>{t('common.whatsapp')}</span>
          </a>
          <a className="footer-contact-link" href={storeConfig.instagram} target="_blank" rel="noopener">
            <span className="footer-contact-icon footer-contact-icon--instagram">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span>{t('common.instagram')}</span>
          </a>
          <Link className="footer-contact-link" to="/#shopping-help">
            <span className="footer-contact-icon">
              <Truck size={16} strokeWidth={2} aria-hidden />
            </span>
            <span>{ar ? 'التوصيل والاستبدال' : 'Delivery & returns'}</span>
          </Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {storeConfig.name}. {t('footer.rights')}
        </span>
      </div>
    </footer>
  )
}
