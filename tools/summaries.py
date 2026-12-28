import json
S = {
'UCphD-Ww9JnrBXRfzy6Ivg0g':'قناة برمجة وتطوير برمجيات.',
'UCQqN3qgYbkfd0EkdhJmN5tQ':'شروحات برمجة وعلوم حاسب من أسامة الزيرو.',
'UC1fxEAVE-_N9mDL7APCkeOQ':'دروس freeCodeCamp بالعربي: برمجة وتطوير ويب.',
'UCKZZiXKJ8rU7LkRaTS2CDcA':'تطوير واجهات الويب (Frontend) بدروس عملية.',
'UCawEqGkaQuoTizvDg68dkUg':'قناة برمجة وتطوير.',
'UC_qTIYIJS7wkXfbkpk9oSPw':'أمن معلومات واختبار اختراق.',
'UCeUlMqGL2JHeamVPehZcNNg':'مونتاج وتحرير فيديو.',
'UCeGFVb_qAZUfaUWI149SJpQ':'محتوى طبي لطلبة الطب.',
'UC9T6zix8KxSyhqMwwgPS-Tg':'أنمي وملخصات.',
'UCbXfvZ8GF9ethYhjMd6mSEA':'تلاوات قرآنية.',
'UCcZzH651YKbkIsesjT6G21g':'محتوى ديني.',
'UCBAbOYIPbqF3-FBvNqn1mig':'محتوى ديني وأذكار.',
'UCggc0C0EiMXPfH0S5cN22YQ':'تلاوات وأذكار.',
'UCF-36czuBD5sEtmkjqFk29g':'محتوى ديني إسلامي.',
'UCMVT2uIOucx6KnhlReX6D5Q':'محتوى ديني.',
'UCNepX4fKxQq4Iq8_lJNG5zQ':'فيديوهات معرفية عامة.',
'UC4lvR49IrcYrHSFZCC8fwHQ':'محتوى علمي ومعرفي.',
'UCB31aJiv_TG7f1Y3XBZkqXw':'معرض زراعي: زراعة وتقنيات ري.',
'UCaAPpXKR6RIHtasyKWB0OXg':'زراعة ونباتات منزلية.',
'UCQlqXxcbrV0qZTGkeLA-J4A':'تجارب علمية من مختبر أكرم.',
'UC_avuMmDMQ-Bk4vSFxX_YXg':'هندسة وتصميم معماري.',
'UCcjK3nAt1J9iyTMjW3JL1kw':'قناة وزارة الاتصالات المصرية: مبادرات وتدريب رقمي.',
}
d = json.load(open('/workspace/yt/app/data/channels.json', encoding='utf-8'))
for c in d:
    if not c['summary'] and c['id'] in S: c['summary'] = S[c['id']]
    if c['id'] == 'UCcjK3nAt1J9iyTMjW3JL1kw': c['rooms'] = ['tech']
json.dump(d, open('/workspace/yt/app/data/channels.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('summaries', sum(1 for c in d if c['summary']), 'of', len(d))
