import {defineType, defineField} from 'sanity'

const EVENTS = [
  { title: 'Мужской одиночный', value: 'MS' },
  { title: 'Женский одиночный', value: 'WS' },
  { title: 'Мужские пары', value: 'MD' },
  { title: 'Женские пары', value: 'WD' },
  { title: 'Смешанные пары', value: 'XD' },
]

export default defineType({
  name: 'post',
  title: 'Пост/Новость',
  type: 'document',
  description: 'Новости клуба, мировые новости и события',
  fields: [
    defineField({ name: 'title', title: 'Заголовок', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'title_ro', title: 'Заголовок (RO)', type: 'string' }),
    defineField({ name: 'title_en', title: 'Заголовок (EN)', type: 'string' }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', options: { source: 'title', maxLength: 96 }, validation: (r) => r.required() }),
    defineField({ name: 'excerpt', title: 'Короткое описание', type: 'text' }),
    defineField({ name: 'excerpt_ro', title: 'Короткое описание (RO)', type: 'text' }),
    defineField({ name: 'excerpt_en', title: 'Короткое описание (EN)', type: 'text' }),
    defineField({ name: 'content', title: 'Контент', type: 'array', of: [{ type: 'block' }] }),
    defineField({ name: 'content_ro', title: 'Контент (RO)', type: 'array', of: [{ type: 'block' }] }),
    defineField({ name: 'content_en', title: 'Контент (EN)', type: 'array', of: [{ type: 'block' }] }),
    defineField({ name: 'image', title: 'Изображение', type: 'image', options: { hotspot: true }, validation: r => r.required() }),
    defineField({ name: 'photos', title: 'Фотографии под текстом', type: 'array', options: { layout: 'grid' }, of: [{ type: 'image', options: { hotspot: true } }] }),
    defineField({
      name: 'results', title: 'Результаты турнира', type: 'array',
      description: 'Победители по категориям. На сайте блок появится под текстом новости. У детей пишите только имя',
      of: [{
        type: 'object', name: 'resultEvent', title: 'Разряд',
        fields: [
          defineField({ name: 'category', title: 'Категория', type: 'string', options: { list: [{ title: 'Взрослые', value: 'S' }, ...['OPEN', 'A', 'B', 'C', 'U11', 'U13', 'U15', 'U17', 'U19'].map((value) => ({ title: value, value }))] }, validation: (r) => r.required() }),
          defineField({ name: 'event', title: 'Разряд', type: 'string', options: { list: EVENTS }, validation: (r) => r.required() }),
          defineField({
            name: 'places', title: 'Места', type: 'array',
            of: [{
              type: 'object', name: 'resultPlace', title: 'Место',
              fields: [
                defineField({ name: 'place', title: 'Место', type: 'string', description: '1, 2 или 3. Если итог неизвестен: 1–2 или 1–4', validation: (r) => r.required() }),
                defineField({ name: 'names', title: 'Игрок или пара', type: 'string', description: 'Пару пишите через « / »', validation: (r) => r.required() }),
              ],
              preview: { select: { title: 'names', subtitle: 'place' } },
            }],
          }),
        ],
        preview: {
          select: { category: 'category', event: 'event', first: 'places.0.names' },
          prepare: ({ category, event, first }) => ({ title: `${category === 'S' ? 'Взрослые' : category}: ${EVENTS.find((e) => e.value === event)?.title || event}`, subtitle: first }),
        },
      }],
    }),
    defineField({ name: 'resultsUrl', title: 'Ссылка на официальные результаты', type: 'url', description: 'Например, страница Winners на tournamentsoftware.com' }),
    defineField({ name: 'date', title: 'Дата', type: 'datetime', initialValue: () => new Date().toISOString(), validation: (r) => r.required() }),
    defineField({ name: 'category', title: 'Категория', type: 'reference', to: [{ type: 'category' }], validation: (r) => r.required() }),
    defineField({ name: 'author', title: 'Автор', type: 'reference', to: [{ type: 'author' }] }),
    defineField({ name: 'featured', title: 'Закрепить на главной', type: 'boolean', description: 'Новость будет первой и крупной на главной и на странице новостей. Если отметить несколько, на главной останется самая новая из них' }),
    defineField({ name: 'seoTitle', title: 'SEO Title', type: 'string' }),
    defineField({ name: 'seoDescription', title: 'SEO Description', type: 'text' }),
  ]
})
