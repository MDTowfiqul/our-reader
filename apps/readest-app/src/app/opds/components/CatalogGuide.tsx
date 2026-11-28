'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { IoChevronDown, IoBookOutline } from 'react-icons/io5';
import { useTranslation } from '@/hooks/useTranslation';
import { SectionTitle } from '@/components/settings/primitives';

/**
 * Detailed guide to OPDS catalogues, shown on the Online Library page.
 * Every block is written in English followed by Bengali, so the guide is
 * readable in both languages without touching the locale files.
 *
 * Opens expanded when the page is reached with `?guide=true` — that is how
 * the new-user guide button on the OPDS book view links here.
 */
export function CatalogGuide() {
  const _ = useTranslation();
  const [open, setOpen] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('guide') === 'true',
  );
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) sectionRef.current?.scrollIntoView?.({ block: 'start' });
    // Run once on mount: the ?guide=true deep link should land on the guide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={sectionRef} id='catalog-guide' className='mb-10 text-base'>
      <button
        type='button'
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className='focus-visible:ring-base-content/15 flex w-full items-center justify-between rounded-lg text-start focus-visible:outline-hidden focus-visible:ring-2'
      >
        <span className='flex items-center gap-2'>
          <IoBookOutline className='h-5 w-5' aria-hidden />
          <SectionTitle className='mb-0'>{_('Catalogue Guide')}</SectionTitle>
        </span>
        <IoChevronDown
          className={clsx('h-5 w-5 transition-transform duration-150', open && 'rotate-180')}
          aria-hidden
        />
      </button>

      {open && (
        <div className='eink-bordered border-base-300 mt-3 space-y-5 rounded-lg border p-4 text-sm leading-relaxed'>
          <div>
            <h3 className='mb-1 font-semibold'>{_('What is a catalogue?')}</h3>
            <p className='text-base-content/70'>
              {_(
                'A catalogue is an online book library. Instead of searching the web for ebook files, you browse a catalogue inside Our Reader and download books straight into your library.',
              )}
            </p>
            <p className='text-base-content/70'>
              {_(
                'ক্যাটালগ হলো একটি অনলাইন বইয়ের লাইব্রেরি। ওয়েবে ইবুক ফাইল খোঁজার পরিবর্তে, আপনি Our Reader-এর ভেতরেই ক্যাটালগ ব্রাউজ করে বই সরাসরি আপনার লাইব্রেরিতে ডাউনলোড করতে পারবেন।',
              )}
            </p>
          </div>

          <div>
            <h3 className='mb-1 font-semibold'>{_('How catalogues work')}</h3>
            <ul className='text-base-content/70 list-disc space-y-1 ps-5'>
              <li>
                {_('Tap a catalogue to browse its books by category, author, or search.')}
                <br />
                {_('ক্যাটালগে ট্যাপ করে বিভাগ, লেখক বা সার্চ দিয়ে বই ব্রাউজ করুন।')}
              </li>
              <li>
                {_('Tap Download on a book to save it as an EPUB and read it offline.')}
                <br />
                {_('বইয়ের Download-এ ট্যাপ করে EPUB হিসেবে সংরক্ষণ করুন এবং অফলাইনে পড়ুন।')}
              </li>
              <li>
                {_(
                  'Turn on Auto-download for a catalogue and new books from it will be downloaded automatically when the app syncs.',
                )}
                <br />
                {_(
                  'ক্যাটালগের Auto-download চালু করলে অ্যাপ সিঙ্ক হওয়ার সময় সেই ক্যাটালগের নতুন বইগুলো স্বয়ংক্রিয়ভাবে ডাউনলোড হবে।',
                )}
              </li>
              <li>
                {_(
                  'Our Reader only ships Islamic catalogues by default. Anything else you add is your own choice.',
                )}
                <br />
                {_(
                  'Our Reader-এ ডিফল্টভাবে শুধু ইসলামিক ক্যাটালগই থাকে। এর বাইরে আপনি যা যোগ করবেন তা আপনার নিজের পছন্দ।',
                )}
              </li>
            </ul>
          </div>

          <div>
            <h3 className='mb-1 font-semibold'>{_('How to add a catalogue')}</h3>
            <ol className='text-base-content/70 list-decimal space-y-1 ps-5'>
              <li>
                {_('Tap “Add Catalog” above and enter a name for the catalogue.')}
                <br />
                {_('উপরে “Add Catalog”-এ ট্যাপ করে ক্যাটালগের একটি নাম লিখুন।')}
              </li>
              <li>
                {_('Paste the catalogue’s OPDS URL — it usually ends in /opds or /catalog.xml.')}
                <br />
                {_('ক্যাটালগের OPDS URL পেস্ট করুন — সাধারণত এটি /opds বা /catalog.xml দিয়ে শেষ হয়।')}
              </li>
              <li>
                {_('Tap “Add Catalog” to save. The catalogue appears under My Catalogs.')}
                <br />
                {_('সংরক্ষণ করতে “Add Catalog”-এ ট্যাপ করুন। ক্যাটালগটি My Catalogs-এ দেখা যাবে।')}
              </li>
              <li>
                {_(
                  'Tap the catalogue card any time to browse it, or use its menu to edit or remove it.',
                )}
                <br />
                {_('ব্রাউজ করতে যেকোনো সময় ক্যাটালগ কার্ডে ট্যাপ করুন, অথবা মেনু থেকে এডিট বা মুছে ফেলুন।')}
              </li>
            </ol>
          </div>

          <div>
            <h3 className='mb-1 font-semibold'>{_('Our Boighar — the default catalogue')}</h3>
            <p className='text-base-content/70'>
              {_(
                'Our Boighar is Our Reader’s built-in Islamic library: free Bengali and English Islamic ebooks, including Quran, Hadith, Seerah, and Fiqh books. It is added automatically for new users — you can remove it like any other catalogue if you do not want it.',
              )}
            </p>
            <p className='text-base-content/70'>
              {_(
                'Our Boighar হলো Our Reader-এর নিজস্ব ইসলামিক লাইব্রেরি: কুরআন, হাদিস, সীরাহ ও ফিকহসহ বিনামূল্যের বাংলা ও ইংরেজি ইসলামিক ইবুক। নতুন ব্যবহারকারীদের জন্য এটি স্বয়ংক্রিয়ভাবে যোগ করা হয় — না চাইলে অন্য যেকোনো ক্যাটালগের মতো এটিও মুছে ফেলতে পারবেন।',
              )}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
