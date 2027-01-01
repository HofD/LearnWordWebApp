// Pure renderer shared by postbuild and Angular. No browser globals or network.
const copy = {
  en: {
    home: 'Learn Word',
    intro: 'Turn a sentence from a book or article into a vocabulary flashcard. Learn Word is free.',
    example: 'From a sentence to a card',
    source: 'La llave está en la mesa.',
    card: 'la llave → key',
    check: 'Give the Spanish sentence to the AI. Check that the draft says “key” and keep the article la to remember the gender.',
    review: 'Save the card in a collection. When it comes up for review, recall the meaning before revealing the answer. Your response helps schedule the next review with spaced repetition.',
    about: 'About Learn Word',
    steps: [
      ['Choose a sentence', 'Create a collection for a topic such as travel. Paste a passage into the AI card generator and choose the source and translation languages.'],
      ['Check the draft', 'In “El banco está cerrado”, banco means “bank”. In “Nos sentamos en el banco”, it means “bench”. Check the translation against your sentence and correct the transcription if needed before saving.'],
      ['Practice recall', 'Start a review in your collection. Try to recall the word, reveal the answer and rate how well you remembered it. Spaced repetition brings difficult cards back sooner.']
    ],
    account: 'To save your cards and practice for free, create an account and confirm your email.',
    register: 'Register',
    login: 'Log In',
    back: 'Back to Learn Word',
    version: 'Version 1.0.0',
    rights: 'All rights reserved.'
  },
  ru: {
    home: 'Learn Word',
    intro: 'Превратите фразу из книги или статьи в карточку и повторяйте новые слова бесплатно.',
    example: 'Как из фразы получается карточка',
    source: 'I left my keys on the table.',
    card: 'key → ключ',
    check: 'Передайте английскую фразу ИИ. Проверьте перевод в черновике. В предложении речь о нескольких ключах, а на карточке можно оставить слово в единственном числе.',
    review: 'Сохраните карточку в коллекцию. На тренировке вспомните перевод, откройте ответ и оцените себя. От оценки зависит, когда приложение снова покажет карточку. Так работает интервальное повторение.',
    about: 'О Learn Word',
    'english-flashcards': 'Карточки английских слов онлайн',
    'spaced-repetition': 'Интервальное повторение слов',
    steps: [
      ['Выберите фразу', 'Создайте коллекцию, например «Путешествия». Вставьте отрывок текста в генератор карточек с ИИ и выберите язык оригинала и перевода.'],
      ['Проверьте черновик', 'Во фразе «She works at a bank» слово bank означает «банк», а в «We sat on the river bank» — «берег». Сверьте перевод с контекстом и при необходимости исправьте транскрипцию перед сохранением.'],
      ['Потренируйтесь', 'Начните тренировку в коллекции. Вспомните перевод, откройте ответ и оцените, насколько легко удалось вспомнить слово. При интервальном повторении сложные карточки возвращаются раньше.']
    ],
    account: 'Чтобы сохранять карточки и тренироваться бесплатно, зарегистрируйтесь и подтвердите почту.',
    register: 'Регистрация',
    login: 'Войти',
    back: 'На главную',
    version: 'Версия 1.0.0',
    rights: 'Все права защищены.'
  }
};

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

const guides = {
  'english-flashcards': `
    <section>
      <h2 class="h5">На вокзале</h2>
      <p>Вспомните значение выделенного слова или выражения. Нажмите на фразу, чтобы проверить перевод.</p>
      <div>
        <details class="bg-light border rounded p-3 mb-2"><summary lang="en">Where is the <strong>ticket office</strong>?</summary><p class="mt-2 mb-0">ticket office — билетная касса. Где билетная касса?</p></details>
        <details class="bg-light border rounded p-3 mb-2"><summary lang="en">Our train leaves from <strong>platform</strong> six.</summary><p class="mt-2 mb-0">platform — платформа. Наш поезд отправляется с шестой платформы.</p></details>
        <details class="bg-light border rounded p-3 mb-2"><summary lang="en">We need to <strong>change trains</strong> in York.</summary><p class="mt-2 mb-0">change trains — сделать пересадку. Нам нужно пересесть в Йорке.</p></details>
        <details class="bg-light border rounded p-3 mb-2"><summary lang="en">There’s a ten-minute <strong>delay</strong>.</summary><p class="mt-2 mb-0">delay — задержка. Задержка составит десять минут.</p></details>
      </div>
    </section>
    <section>
      <h2 class="h5">Как собрать свою коллекцию</h2>
      <p class="mb-0">После входа создайте коллекцию «На вокзале». Откройте её и выберите «Добавить карточки» → «Вручную». Введите <span lang="en">change trains</span> целиком и добавьте перевод «сделать пересадку». Без слова <span lang="en">trains</span> легко вспомнить другое значение — «менять». Добавьте остальные выражения по одному.</p>
    </section>
    <a href="/ru/spaced-repetition">Как повторять слова с интервалами</a>`,
  'spaced-repetition': `
    <p class="mb-0">Попробуйте вспомнить, что значит <span lang="en">delay</span> в объявлении <span lang="en">“There’s a ten-minute delay”</span>. Прежде чем читать дальше, произнесите перевод вслух.</p>
    <section>
      <h2 class="h5">Одна карточка на трёх занятиях</h2>
      <ol class="mb-0">
        <li class="mb-2"><strong>Снова.</strong> Вы сказали «отправление», а на карточке — «задержка». Отметьте ошибку. Приложение вернёт слово на повторение раньше, чем при верном ответе.</li>
        <li class="mb-2"><strong>Трудно.</strong> В следующий раз вы вспомнили «задержка», только представив табло на вокзале. Ответ верный, но он потребовал усилий. Такая оценка оставляет меньше времени до следующей встречи, чем «Хорошо».</li>
        <li><strong>Хорошо.</strong> Теперь вы вспомнили перевод без подсказки. Интервал может вырасти. Если ответ пришёл сразу и без усилий, выберите «Легко».</li>
      </ol>
    </section>
    <section>
      <h2 class="h5">Когда вернуться к слову</h2>
      <p class="mb-0">У каждой карточки свой график. Он зависит от прошлых ответов и текущей оценки. Начните очередную тренировку с карточек, для которых уже подошёл срок повторения.</p>
    </section>
    <a href="/ru/english-flashcards">Попробовать четыре карточки по теме «На вокзале»</a>`
};

function content(key) {
  const [, topic, lang] = /^([a-z-]+)-(en|ru)$/.exec(key) ?? [];
  if (topic !== 'home' && topic !== 'about' && !(lang === 'ru' && Object.hasOwn(guides, topic))) {
    throw new Error('Unknown public content key: ' + key);
  }
  return { topic, lang, text: copy[lang], prefix: lang === 'ru' ? '/ru' : '' };
}

export function renderPublic(key) {
  const { topic, text, prefix } = content(key);
  const home = topic === 'home';
  const body = guides[topic] ?? (home ? `
    <p class="mb-0">${escapeText(text.intro)}</p>
    <section class="bg-light border rounded p-3">
      <h2 class="h6">${escapeText(text.example)}</h2>
      <p class="mb-1">${escapeText(text.source)}</p>
      <p class="fs-5 fw-semibold mb-2">${escapeText(text.card)}</p>
      <p class="mb-0">${escapeText(text.check)}</p>
    </section>
    <p class="mb-0">${escapeText(text.review)}</p>`
    : text.steps.map(([title, paragraph], index) => `
    <section>
      <h2 class="h5">${index + 1}. ${escapeText(title)}</h2>
      <p class="mb-0">${escapeText(paragraph)}</p>
    </section>`).join(''));

  return `<article class="page-shell-focus content-card stack p-md-4">
    <div class="page-heading mb-0"><h1>${escapeText(text[topic])}</h1></div>
    ${body}
    ${home && prefix === '/ru' ? `<nav class="d-flex flex-column gap-2" aria-label="Примеры занятий">
      ${Object.keys(guides).map(slug => `<a href="/ru/${slug}">${escapeText(text[slug])}</a>`).join('')}
    </nav>` : ''}
    <p class="mb-0 border-top pt-3">${escapeText(text.account)}</p>
    <div class="form-actions">
      <a href="/register" class="btn btn-dark">${escapeText(text.register)}</a>
      <a href="/login" class="btn btn-outline-secondary">${escapeText(text.login)}</a>
      <a class="ms-sm-auto" href="${prefix}/${home ? 'about' : ''}">${escapeText(home ? text.about : text.back)}</a>
    </div>
    ${home ? '' : `<small class="text-muted">${escapeText(text.version)} · © ${new Date().getFullYear()} Learn Word. ${escapeText(text.rights)}</small>`}
  </article>`;
}

export function renderHeader(key) {
  const { topic, lang, prefix } = content(key);
  const destination = topic === 'about' ? '/about' : '/';
  const paths = { en: destination, ru: guides[topic] ? '/ru/' + topic : '/ru' + destination };
  return `<nav class="page-shell navbar navbar-dark">
    <a href="${prefix}/" class="navbar-brand d-flex align-items-center gap-2">
      <img src="/assets/brand/learn-word-icon.png" width="32" height="32" alt="">Learn Word
    </a>
    <div class="btn-group btn-group-sm">${['en', 'ru'].map(code =>
      `<a class="btn btn-outline-light${lang === code ? ' active' : ''}" href="${paths[code]}" hreflang="${code}">${code === 'en' && guides[topic] ? 'Home · EN' : code.toUpperCase()}</a>`
    ).join('')}</div>
  </nav>`;
}
