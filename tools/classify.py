#!/usr/bin/env python3
import json, sys, collections
ROOMS = [
 ('tech', ['برمجة','programming','code','كود','python','javascript','developer','تطوير','ويب','web','ذكاء اصطناعي','artificial intelligence','chatgpt','تقنية','technology','هاتف','iphone','android','لابتوب','كمبيوتر','computer','software','حاسوب','إلكترون','electronics','gadget']),
 ('study', ['دراسة','مذاكرة','امتحان','امتحانات','جامعة','جامعات','ثانوية','بكالوريا','تعليم','شرح منهج','محاضرة','محاضرات','كورس','course','منح','scholarship','ابتعاث','توجيهي','مدرسة','أكاديم','academic','بحث علمي']),
 ('lang', ['english','انجليزي','إنجليزي','لغة','language','لغات','نحو','صرف','قواعد','ielts','toefl','محادثة','grammar','vocabulary','كلمات']),
 ('science', ['علوم','science','فيزياء','physics','كيمياء','chemistry','أحياء','biology','فضاء','space','كون','رياضيات','math','فلسفة','philosophy','تاريخ','history','جغرافيا','تجارب','documentary','وثائقي','طبيعة','nature']),
 ('religion', ['إسلام','اسلام','قرآن','قران','دين','ديني','فتوى','حديث','سيرة','خطبة','دعاء','تفسير','شيخ','islam','quran','sunnah','رقية']),
 ('sport', ['رياضة','كورة','كرة القدم','football','soccer','مباراة','الدوري','ريال مدريد','برشلونة','ليفربول','ميسي','رونالدو','ملاكمة','ufc','fitness','جيم','تمارين','كمال أجسام','workout']),
 ('gaming', ['gaming','ألعاب','العاب','game','games','ببجي','pubg','فورتنايت','fortnite','minecraft','ماينكرافت','بلايستيشن','playstation','xbox','ستيم','steam','roblox']),
 ('med', ['طب','طبيب','دكتور','صحة','health','medicine','medical','تشريح','أسنان','dentist','صيدلة','pharmacy','تمريض','nursing','أمراض','علاج','nutrition','تغذية']),
 ('money', ['مال','أعمال','business','تجارة','استثمار','invest','ريادة','startup','فلوس','دخل','freelance','فريلانس','تسويق','marketing','دولار','ربح','اقتصاد','economy','crypto','عملات']),
 ('design', ['تصميم','design','فوتوشوب','photoshop','illustrator','figma','مونتاج','editing','premiere','after effects','blender','3d','موشن','motion','جرافيك','graphic','رسم','drawing','art','فن']),
 ('ent', ['ترفيه','entertainment','ستريمر','streamer','فلوق','vlog','تحديات','challenge','prank','مقالب','كوميديا','comedy','ضحك','funny','مسلسل','series','فيلم','movie','أنمي','anime','كرتون','cartoon','قصص','stories','حكايات','بودكاست','podcast','مقابلات','interview']),
 ('food', ['طبخ','cooking','أكل','food','وصفات','recipes','مطبخ','حلويات','dessert','restaurant','مطاعم']),
 ('car', ['سيارات','cars','عربيات','دراجات','تويوتا','bmw','مرسيدس']),
 ('news', ['أخبار','news','سياسة','politics','تحليل سياسي','تقارير','صحافة']),
 ('music', ['موسيقى','music','أغاني','اغاني','song','مغني','بيانو','جيتار','عود','أناشيد']),
]
def score(text, kws):
    t = text.lower()
    return sum(3 for k in kws if k in t)
def main():
    src = sys.argv[1]
    d = json.load(open(src, encoding='utf-8'))
    counts = collections.Counter(); unclassified = []
    for c in d:
        text = (c['name'] + ' ' + c['description'] + ' ' + ' '.join(c.get('tags') or [])).lower()
        best, bs = None, 0
        for rid, kws in ROOMS:
            s = score(text, kws)
            if s > bs: best, bs = rid, s
        if best and bs >= 3:
            c['rooms'] = [best]; counts[best] += 1
        else:
            unclassified.append((c['name'], c['description'][:90])); counts['?'] += 1
    json.dump(d, open(src,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    print(dict(counts)); print('--- unclassified', len(unclassified))
    for n, dd in unclassified[:70]: print('*', n, '|', dd)
if __name__ == '__main__':
    main()
