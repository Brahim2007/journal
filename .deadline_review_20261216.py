import json
from pathlib import Path

path = Path("calls.json")
original = path.read_text(encoding="utf-8")
data = json.loads(original)

# submissionMode: rolling=year-round confirmed; general=regular submissions with
# no published universal cut-off; windows=dated/limited rounds; quota=capacity.
review = {
    "cfp-jios-rolling": ("rolling", "تستقبل المجلة الأبحاث طوال السنة دون موعد إغلاق عام؛ القبول والتحكيم يحددان العدد.", "https://jios.foi.hr/index.php/jios/about"),
    "cfp-jie-rolling": ("general", "مقالات اعتيادية؛ لم أجد في صفحة المجلة تاريخ إغلاق عام للتقديم.", "https://brill.com/jie"),
    "cfp-eblip-rolling": ("general", "التقديم للمقالات الاعتيادية؛ لا يظهر موعد إغلاق عام في تعليمات المجلة، وتُحدد أعداد النشر بعد التحكيم.", "https://journals.library.ualberta.ca/eblip/index.php/EBLIP/about"),
    "cfp-jcom-rolling": ("rolling", "تقبل المقالات البحثية والخبرات التطبيقية طوال السنة؛ المقالات المراجعية تتطلب التواصل مسبقًا.", "https://jcom.sissa.it/submissions/"),
    "cfp-janus-rolling": ("rolling", "دعوة دائمة لاستقبال المساهمات؛ لم تُعلن نهاية موحدة للتقديم العام.", "https://janusonline.autonoma.pt/en/call-for-papers/"),
    "cfp-usp-anthropology-rolling": ("rolling", "النشر والتقديم بنظام التدفق المستمر، ولا يوجد موعد إغلاق عام للمقالات.", "https://revistas.usp.br/ra/en/about/submissions"),
    "cfp-jesp-rolling": ("general", "المجلة ترحب بالمقالات الأصلية في الفلسفة؛ لم يُعلن آخر موعد موحد للتقديم العادي.", "https://www.jesp.org/"),
    "cfp-cjir-rolling": ("rolling", "التقديم باقٍ مفتوحًا حتى عطلة نهاية العام، لكن القرارات التحريرية تتأخر إلى ما بعدها؛ لا آخر أجل عام.", "https://cjir.iir.cz/index.php/cjir/announcement/view/26"),
    "cfp-corvinus-rolling": ("general", "ترسل المقالات عبر المنصة؛ لا يظهر آخر أجل عام محدد للمقالات الاعتيادية.", "https://cjssp.uni-corvinus.hu/index.php/cjssp/about/submissions"),
    "cfp-hid-2027-06": ("quota", "يفتح التقديم لعدد يونيو في 5 يناير 2027، ويغلق تلقائيًا بمجرد اكتمال الحصة دون تاريخ ثابت.", "https://dergipark.org.tr/tr/pub/hid/announcements/2297"),
    "cfp-cuid-digital-2027": ("windows", "العدد الخاص بالإنجليزية: جولتان تفتحان 15 يناير و15 يوليو 2027؛ لم يعلن تاريخ نهاية كل جولة صراحة.", "https://dergipark.org.tr/en/pub/cuid/about-journal"),
    "cfp-first-monday-rolling": ("general", "تستقبل المجلة الأبحاث الاعتيادية عبر نظام الإرسال دون موعد إغلاق عام منشور.", "https://firstmonday.org/ojs/index.php/fm/about/submissions"),
    "cfp-jlis-rolling": ("rolling", "التقديم مستمر. وصول المقال قبل 31 ديسمبر 2026 يؤهله للنظر ابتداءً من عدد مايو 2027؛ هذا موعد فرز للأعداد وليس إغلاقًا للمنصة.", "https://jlis.it/index.php/jlis/about"),
    "cfp-alis-rolling": ("general", "التقديم الإلكتروني للأبحاث الاعتيادية متاح وفق تعليمات المؤلفين؛ لم تعلن المجلة موعد غلق شاملًا.", "https://or.niscpr.res.in/index.php/ALIS/about/submissions"),
    "cfp-jistap-rolling": ("general", "مقالة اعتيادية؛ لم أجد موعد إغلاق عام مؤرخًا في المصادر المتاحة؛ تحقق من بوابة الإرسال قبل التقديم.", "https://www.jistap.org/"),
    "cfp-ijism-rolling": ("general", "مقالة اعتيادية؛ لم أتمكن من توثيق موعد إغلاق عام من بوابة المجلة أثناء هذه المراجعة.", "https://ijism.isc.ac/index.php/ijism"),
    "cfp-ijethe-rolling": ("general", "المسار الاعتيادي لإرسال الأبحاث؛ لم يُذكر موعد إغلاق موحد على صفحة المجلة العامة.", "https://educationaltechnologyjournal.springeropen.com/"),
    "cfp-ir-rolling": ("general", "تقديم المقالات الاعتيادية وفق تعليمات المجلة؛ لم يظهر تاريخ إغلاق عام موثق، وتعذر فتح صفحة التقديم مباشرة وقت الفحص.", "https://publicera.kb.se/ir/about/submissions"),
    "cfp-liber-rolling": ("general", "تقبل المجلة المساهمات الاعتيادية عبر بوابتها؛ لم يعلن موعد إغلاق موحد.", "https://liberquarterly.eu/submission-information"),
    "cfp-dhq-rolling": ("general", "بوابة إرسال المقالات البحثية متاحة دون إعلان موعد إغلاق عام.", "https://openjournals.neu.edu/dhq/home/about/submissions"),
    "cfp-jl4d-rolling": ("general", "تستقبل المجلة الأبحاث والأوراق التطبيقية عبر بوابة الإرسال؛ لا موعد غلق عام معلن.", "https://jl4d.org/index.php/ejl4d/about/submissions"),
    "cfp-openpraxis-rolling": ("general", "مقالات اعتيادية؛ لا آخر أجل موحد معلن على صفحة الناشر، وتُراجع نافذة التقديم داخل موقع المجلة.", "https://icde.org/open-praxis/"),
    "cfp-jldhe-rolling": ("general", "التقديم للمقالات العادية عبر المنصة، ولا موعد عام محدد للإغلاق؛ مواعيد الأعداد الخاصة تختلف.", "https://jldhe.aldinhe.ac.uk/publish-with-us/submission-guidelines/"),
    "cfp-irrodl-rolling": ("general", "بوابة التقديم للمقالات الاعتيادية مفتوحة، ولا يظهر آخر موعد عام في إرشادات التقديم؛ الأعداد الخاصة لها مواعيد مستقلة.", "https://www.irrodl.org/index.php/irrodl/about/submissions"),
    "cfp-juhis-2027-01": ("windows", "الفترة المعلنة من 1 يناير إلى 1 مارس 2027؛ قد تغلق المنصة قبل 1 مارس عند امتلاء الحصة.", "https://dergipark.org.tr/en/pub/juhis"),
}

matching = [c for c in data["calls"] if not c.get("deadline") and not c.get("deadlineMonth")]
assert len(matching) == len(review) == 25
assert {c["id"] for c in matching} == set(review)

for c in matching:
    mode, note, source = review[c["id"]]
    c["submissionMode"] = mode
    c["submissionNote"] = note
    c["submissionSource"] = source
    c["submissionVerifiedAt"] = "2026-12-16"
    if c["id"] == "cfp-juhis-2027-01":
        c["deadline"] = "2027-03-01"
        c["deadlineMonth"] = "2027-03"
        c["publicationMonth"] = "2027-12"
        c["publicationNote"] = (
            "تستقبل الأبحاث من 1 يناير إلى 1 مارس 2027 أو حتى امتلاء الحصة (قد يغلق قبل الموعد). "
            "تعلن المجلة صراحة أن معظم الأبحاث الواردة ستُدرس للنشر ابتداءً من عدد ديسمبر 2027 على أقرب تقدير، "
            "دون ضمان تاريخ النشر؛ لذلك يظهر هذا السجل خارج نافذة الستة أشهر في الرادار. "
            "تنشر أبحاثًا أصلية بالتركية والإنجليزية. القبول مشروط بحيازة جميع المؤلفين درجة الدكتوراه "
            "والعمل في هيئة أكاديمية جامعية وفق تعليمات الناشر. المصدر: https://dergipark.org.tr/en/pub/juhis"
        )
        c["publicationSource"] = "https://dergipark.org.tr/en/pub/juhis"
    elif c["id"] == "cfp-jlis-rolling":
        c["publicationMonth"] = "2027-05"
        c["publicationNote"] = (
            c["publicationNote"] +
            " تصحيح بناءً على الجدول الرسمي: المقالات الواردة بحلول 31 ديسمبر تُؤهَّل للنشر ابتداءً من عدد مايو من العام التالي؛ "
            "لذا مايو 2027 هو أقرب عدد مؤهل عند الإرسال في ديسمبر 2026، وليس موعد نشر مضمونًا. "
            "المقالات المرسلة بعد ذلك مؤهلة ابتداءً من سبتمبر 2027 إذا وصلت بحلول 30 أبريل."
        )
        c["publicationSource"] = "https://jlis.it/index.php/jlis/about"
    elif c["id"] == "cfp-hid-2027-06":
        c["publicationNote"] = c["publicationNote"] + " المصدر الرسمي يحدد فتح 5 يناير لعدد يونيو و5 يوليو لعدد ديسمبر؛ الإغلاق آلي عند اكتمال الحصة."
    elif c["id"] == "cfp-cuid-digital-2027":
        c["publicationNote"] = c["publicationNote"] + " لا ينبغي تطبيق تاريخ 15 فبراير المذكور في إرشادات العدد العادي لشهر يونيو على العدد الخاص بديسمبر؛ لم ينص إعلان العدد الخاص على إغلاق كل جولة."

data["sourceNote"] += "\nمراجعة المواعيد 16 ديسمبر 2026: ميّزنا الاستقبال المستمر، والمقالات العادية بلا أجل عام، والإغلاق بحصص، وجولات التقديم. تاريخ 31 ديسمبر لمجلة JLIS.it حدّ إحالة للعدد وليس إغلاقًا عامًا. بعض المصادر لم يُتح الوصول المباشر إليها؛ تسجل ملاحظة عدم التأكد دون اختراع موعد."
new = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
path.write_text(new, encoding="utf-8", newline="\n")
print(f"updated={len(matching)} rolling={sum(c.get('submissionMode') == 'rolling' for c in matching)} general={sum(c.get('submissionMode') == 'general' for c in matching)} quota={sum(c.get('submissionMode') == 'quota' for c in matching)} windows={sum(c.get('submissionMode') == 'windows' for c in matching)}")
