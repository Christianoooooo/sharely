import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LanguageSelector } from '@/components/LanguageSelector';

export function PublicLayout({ maxWidth, centered = false, children }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className={`${maxWidth} mx-auto w-full px-4 flex h-14 items-center justify-between`}>
          <Link to="/" className="font-semibold text-foreground tracking-tight">sharely</Link>
          <LanguageSelector />
        </div>
      </header>
      <main className={`${maxWidth} mx-auto w-full px-4 py-6 flex-1${centered ? ' flex items-center justify-center' : ''}`}>
        {children}
      </main>
      <footer className="border-t py-4 text-xs text-muted-foreground">
        <div className="flex items-center justify-center gap-3">
          <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground transition-colors">
            {t('footer.privacy')}
          </Link>
          <span>·</span>
          <Link to="/terms" className="underline underline-offset-2 hover:text-foreground transition-colors">
            {t('footer.terms')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
