import {defineType, defineField} from 'sanity'

export default defineType({
  name: 'tournamentCategory',
  title: 'Турнир (категория)',
  type: 'document',
  description: 'Категория турнира (например, Altius Open 2024). Внутри фото и видео.',
  fields: [
    defineField({name: 'name', title: 'Название', type: 'string', validation: (r) => r.required()}),
    defineField({name: 'slug', title: 'Slug', type: 'slug', options: {source: 'name', maxLength: 96}, validation: (r) => r.required()}),
    defineField({name: 'year', title: 'Год', type: 'number', description: 'Например, 2024'}),
    defineField({name: 'date', title: 'Дата начала', type: 'date', description: 'Нужна для порядка: новые альбомы стоят первыми. Если точный день неизвестен, укажите примерный'}),
    defineField({
      name: 'kind', title: 'Вид события', type: 'string', description: 'По нему работают кнопки-фильтры в галерее',
      options: {layout: 'radio', list: [{title: 'Турнир в Молдове', value: 'home'}, {title: 'Поездка за границу', value: 'abroad'}, {title: 'Сбор или тренировка', value: 'camp'}]},
    }),
    defineField({name: 'post', title: 'Новость об этом событии', type: 'reference', weak: true, to: [{type: 'post'}], description: 'В альбоме появится кнопка «Читать новость»'}),
    defineField({name: 'tags', title: 'Теги', type: 'array', of: [{type: 'string'}], description: 'Ключевые слова для фильтра'}),
    defineField({name: 'featured', title: 'Избранное', type: 'boolean'}),
    defineField({name: 'cover', title: 'Обложка', type: 'image', options: {hotspot: true}, description: 'Если не указана — возьмётся первое фото'}),
    defineField({
      name: 'photos', title: 'Фотографии', type: 'array', options: { layout: 'grid', sortable: true },
      of: [{type: 'image', options: {hotspot: true}}]
    }),
    defineField({
      name: 'videos', title: 'Видео', type: 'array', options: { layout: 'grid', sortable: true },
      of: [{type: 'file'}]
    }),
  ]
})
