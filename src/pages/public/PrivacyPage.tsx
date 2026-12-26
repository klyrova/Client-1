import { Reveal } from '../../components/motion/MotionPrimitives';

const sections = [
  {
    id: 'information-collected',
    title: '1. Information we collect',
    body: 'When you create an account or submit a counselling request with Arthaprakriya Advisors LLP, we collect your name, email address, phone number, parent or guardian phone number (when you indicate you are under 18), academic marks, preferred course, preferred state, and any message you choose to share. We only collect information needed to guide your college and course decisions.',
  },
  {
    id: 'how-we-use',
    title: '2. How we use your details',
    body: 'We use your information to maintain your account, store your saved colleges and comparisons, record your counselling consent with timestamp, and connect you with our counsellors for personalised admissions support. We do not use your profile for third-party advertising.',
  },
  {
    id: 'sharing',
    title: '3. Sharing with colleges and partners',
    body: 'We do not sell student or parent contact details. Information is shared with an institution only when you explicitly request assistance with an application or admission enquiry for that specific college.',
  },
  {
    id: 'security-retention',
    title: '4. Data security and retention',
    body: 'Account credentials and counselling records are protected through encrypted connections, row-level access controls, and short-lived signed URLs for private media assets. We retain your records while your account remains active or as required to support your admissions cycle.',
  },
  {
    id: 'rights',
    title: '5. Your rights and contact',
    body: 'You may review or update your name and phone details through your account, or request correction or deletion of your personal data by reaching out to an active Arthaprakriya Advisors LLP counsellor.',
  },
];

export function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 md:px-6 md:py-12 lg:py-14">
      <article className="rounded-2xl border border-line bg-surface p-5 shadow-xs md:p-12">
        <header>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[34px]">
            Privacy Policy
          </h1>
          <p className="mt-2 text-xs text-ink-muted">
            Arthaprakriya Advisors LLP
          </p>
        </header>

        <nav
          aria-label="Privacy policy contents"
          className="mt-6 rounded-xl border border-marquee-border bg-canvas p-4 md:mt-8 md:p-5"
        >
          <h2 className="font-sans text-[11px] font-semibold tracking-wider text-ink-subtle uppercase">
            Contents
          </h2>
          <ol className="mt-1.5 space-y-0 text-sm text-ink-muted md:mt-3 md:space-y-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex min-h-[44px] items-center transition-colors hover:text-ink hover:underline md:inline md:min-h-0"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-8 space-y-6 md:mt-10 md:space-y-8">
          {sections.map((section, index) => (
            <Reveal
              key={section.id}
              delayIndex={index}
            >
              <section id={section.id} className="scroll-mt-28">
                <h2 className="font-display text-lg font-bold text-ink md:text-xl">
                  {section.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted md:mt-2.5">
                  {section.body}
                </p>
              </section>
            </Reveal>
          ))}
        </div>
      </article>
    </div>
  );
}
