import type { Metadata } from 'next'
import { Assistant, Frank_Ruhl_Libre } from 'next/font/google'
import EmailButton from '@/components/site/EmailButton'
import Link from '@/components/ui/AppLink'
import { giftWhatsappUrl, phoneDisplay, telUrl, wazeUrl, whatsappUrl } from '@/lib/site/contact'

// The clinic's public home page. Warm earth tones, merged from the two approved mockups.

const body = Assistant({ subsets: ['hebrew', 'latin'] })
const heading = Frank_Ruhl_Libre({ subsets: ['hebrew', 'latin'], weight: ['500', '700'] })

export const metadata: Metadata = {
  title: 'רינת ליפשיץ | טיפולי עיסוי לנשים בבנימינה',
  description: 'קליניקה פרטית לנשים בבנימינה - עיסוי שוודי, אבנים חמות, שיאצו, כוסות רוח וטיפול לנשים בהריון',
}

const shortcuts = [
  ['#services', 'טיפולים'],
  ['#about', 'אודות'],
  ['#location', 'הקליניקה'],
  ['#gift', 'שובר מתנה'],
  ['#contact', 'יצירת קשר'],
] as const

const basics = [
  { minutes: '60 דקות', name: 'עיסוי משולב שיאצו', text: 'טיפול ממוקד לשחרור מתחים ואיזון הגוף בזמן קצר ואפקטיבי.' },
  { minutes: '70 דקות', name: 'עיסוי + שיאצו + אבנים חמות', text: 'חוויה עמוקה ומפנקת במיוחד, לשחרור שרירים ולהרפיה מלאה.' },
]

const extras = [
  { icon: '🌿', name: 'עיסוי שוודי', text: 'עיסוי קלאסי ומרגיע המשחרר מתחים, משפר זרימת דם ומעניק תחושת רוגע מלאה.' },
  { icon: '🔥', name: 'אבנים חמות', text: 'שילוב של אבני בזלת חמות המסייעות בהרפיית שרירים עמוקה ובשחרור מתחים כרוניים.' },
  { icon: '🖐️', name: 'שיאצו', text: 'טכניקת עיסוי יפנית המבוססת על לחיצות אצבעות לאיזון אנרגטי ולהקלה על כאבים.' },
  { icon: '💨', name: 'כוסות רוח', text: 'טיפול המשפר זרימת דם ולימפה, מסייע בהקלה על כאבי שרירים ותחושת כבדות.' },
  { icon: '🤰', name: 'טיפול לנשים בהריון', text: 'עיסוי מותאם ובטוח לנשים בהריון, המסייע בהקלה על כאבי גב, נפיחות ומתח.' },
]

const button = 'inline-block rounded-full px-7 py-3 text-base font-semibold shadow-sm transition hover:-translate-y-0.5 motion-reduce:transform-none'
const brownButton = `${button} bg-[#a97455] text-white hover:bg-[#7d5238]`
// Dark text keeps the WhatsApp green readable
const greenButton = `${button} bg-[#25D366] text-[#0b3d1f]`
const lightButton = `${button} bg-white text-[#7d5238] hover:bg-[#f0e6dc]`
const card = 'rounded-2xl bg-white/95 p-7 text-center shadow-md'
const section = 'mx-auto max-w-5xl scroll-mt-32 px-5 py-14 sm:scroll-mt-20'

function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-10 text-center">
      <h2 className={`${heading.className} text-3xl font-bold text-[#7d5238]`}>{children}</h2>
      {sub && <p className="mt-2 text-[#6b5b50]">{sub}</p>}
    </div>
  )
}

function Outside({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}

export default function Home() {
  return (
    <div className={`${body.className} relative isolate min-h-screen leading-relaxed text-[#3a2e28]`}>
      {/* A fixed layer rather than a fixed background, which phones do not support */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "linear-gradient(rgba(250,246,242,0.82), rgba(250,246,242,0.82)), url('/images/home-bg.jpg')" }}
      />

      <header className="sticky top-0 z-10 border-b border-[#e6d9cc] bg-[#faf6f2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3">
          <a href="#top" className={`${heading.className} text-xl font-bold text-[#7d5238]`}>רינת ליפשיץ</a>
          {/* On phones the shortcuts take their own line instead of being hidden */}
          <nav aria-label="קיצורי דרך" className="order-last w-full sm:order-none sm:ms-auto sm:w-auto">
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
              {shortcuts.map(([href, label]) => (
                <li key={href}><a href={href} className="hover:text-[#a97455]">{label}</a></li>
              ))}
            </ul>
          </nav>
          {/* /admin sends signed-out visitors to the login page */}
          <Link href="/admin" className="rounded-full border border-[#a97455] px-4 py-1.5 text-sm text-[#7d5238] hover:bg-[#f0e6dc]">
            כניסה למערכת ניהול
          </Link>
        </div>
      </header>

      <main id="top">
        <section className="px-5 py-20 text-center">
          <h1 className={`${heading.className} mx-auto max-w-3xl text-3xl font-bold text-[#7d5238] sm:text-4xl`}>
            עיסוי מקצועי לנשים, בקליניקה פרטית ושקטה בבנימינה
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-[#6b5b50]">
            רינת ליפשיץ מציעה מגוון טיפולי עיסוי מותאמים אישית לנשים בלבד — בסביבה אינטימית, מרגיעה ומקצועית.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a href="#contact" className={brownButton}>קביעת תור</a>
            <Outside href={whatsappUrl} className={greenButton}>💬 וואטסאפ</Outside>
            <a href={telUrl} className={lightButton}>📞 התקשרי עכשיו</a>
          </div>
        </section>

        <section id="services" className={section}>
          <Title sub="כל טיפול מותאם אישית לצרכים ולמצב הגוף שלך">הטיפולים שלי</Title>
          <h3 className={`${heading.className} mb-5 text-center text-xl font-bold text-[#7d5238]`}>סוגי טיפולים</h3>
          <div className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-2">
            {basics.map((t) => (
              <div key={t.minutes} className={`${card} border-2 border-[#d9bfa9]`}>
                <p className={`${heading.className} text-2xl font-bold text-[#a97455]`}>{t.minutes}</p>
                <p className="mt-2 font-bold">{t.name}</p>
                <p className="mt-2 text-sm text-[#6b5b50]">{t.text}</p>
              </div>
            ))}
          </div>
          <h3 className={`${heading.className} mb-5 mt-12 text-center text-xl font-bold text-[#7d5238]`}>טיפולים בהתאמה אישית</h3>
          <div className="flex flex-wrap justify-center gap-6">
            {extras.map((t) => (
              <div key={t.name} className={`${card} w-full sm:w-72`}>
                <span aria-hidden="true" className="mb-3 block text-4xl">{t.icon}</span>
                <h4 className="mb-2 text-lg font-bold text-[#7d5238]">{t.name}</h4>
                <p className="text-sm text-[#6b5b50]">{t.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className={section}>
          <div className="flex flex-wrap items-center gap-8 rounded-3xl bg-[#f0e6dc]/95 p-8 sm:p-12">
            <div className={`${card} mx-auto w-56`}>
              <span aria-hidden="true" className="block text-5xl">👩‍⚕️</span>
              <p className={`${heading.className} mt-2 text-lg font-bold`}>רינת ליפשיץ</p>
              <p className="text-sm text-[#6b5b50]">מטפלת מוסמכת</p>
            </div>
            <div className="min-w-[16rem] flex-1 space-y-3 text-[#6b5b50]">
              <h2 className={`${heading.className} text-3xl font-bold text-[#7d5238]`}>קצת עליי</h2>
              <p>
                אני רינת ליפשיץ, מטפלת בעיסוי מוסמכת המתמחה בעיסוי שוודי, אבנים חמות, שיאצו, כוסות רוח וטיפול ייעודי לנשים בהריון.
                <br />
                אני בוגרת מכללות רידמן, ג&apos;נסיס ומדיקה ושלל השתלמויות מקצועיות נוספות.
              </p>
              <p>הקליניקה שלי פרטית ומיועדת לנשים בלבד, ונמצאת בבנימינה — מקום שקט ואינטימי שבו תוכלי לנוח, להירגע ולקבל טיפול מותאם אישית בדיוק לצרכים שלך.</p>
            </div>
          </div>
        </section>

        <section id="location" className={section}>
          <Title sub="קליניקה פרטית לנשים בבנימינה">הקליניקה</Title>
          <div className={card}>
            <span aria-hidden="true" className="mb-2 block text-4xl">📍</span>
            <p className="font-bold">רחוב פיק&quot;א, בנימינה</p>
            <div className="mt-5">
              <Outside href={wazeUrl} className={`${button} bg-[#1a66d9] text-white`}>🧭 ניווט בוויז</Outside>
            </div>
            <p className="mt-6 text-[#6b5b50]">🕐 הקליניקה פועלת בתיאום מראש בלבד — צרי קשר לתיאום השעה הנוחה לך.</p>
          </div>
        </section>

        <section id="gift" className={section}>
          <Title sub="מתנה מפנקת לאישה שאת אוהבת — שוברי מתנה לכל טיפול">שובר מתנה</Title>
          <div className={card}>
            <span aria-hidden="true" className="mb-2 block text-4xl">🎁</span>
            <p>מעוניינת להזמין שובר מתנה? כתבי לי בוואטסאפ עם פרטי הטיפול הרצוי והשם של מקבלת המתנה, ואדאג להכין עבורך שובר מעוצב.</p>
            <div className="mt-5">
              <Outside href={giftWhatsappUrl} className={greenButton}>💬 הזמיני שובר מתנה בוואטסאפ</Outside>
            </div>
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-20 bg-[#7d5238] px-5 py-12 text-center text-[#f5e9dd]">
        <h2 className={`${heading.className} text-3xl font-bold text-white`}>רוצה לקבוע תור?</h2>
        <p className="mb-6 mt-3">מוזמנת ליצור קשר לתיאום טיפול אישי</p>
        <div className="flex flex-wrap justify-center gap-4">
          <a href={telUrl} className={lightButton}>📞 התקשרי עכשיו</a>
          <Outside href={whatsappUrl} className={greenButton}>💬 וואטסאפ: <span dir="ltr">{phoneDisplay}</span></Outside>
          <EmailButton className={lightButton} />
        </div>
        <p className="mt-6 text-sm opacity-80">© רינת ליפשיץ — כל הזכויות שמורות</p>
      </footer>
    </div>
  )
}
