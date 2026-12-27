import { useEffect, useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';

const WHATSAPP_URL =
  'https://wa.me/919515710446?text=Hello%2C%20I%20would%20like%20to%20know%20more%20about%20counselling.';

export function WhatsAppFloatingButton({ isHomePage }: { isHomePage: boolean }) {
  const [isVisible, setIsVisible] = useState(!isHomePage);

  useEffect(() => {
    if (!isHomePage) {
      setIsVisible(true);
      return;
    }

    setIsVisible(false);
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const hero = document.querySelector('.ap-hero-shell');
    if (!hero) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(!entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, [isHomePage]);

  if (!isVisible) return null;

  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_6px_20px_rgba(16,28,43,0.22)] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#101c2b] sm:right-6"
    >
      <span className="relative inline-flex h-7 w-7 items-center justify-center">
        <MessageCircle className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
        <Phone
          className="absolute left-2 top-2 h-3 w-3 rotate-[-18deg]"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </span>
      <span className="sr-only">Opens WhatsApp in a new tab</span>
    </a>
  );
}
