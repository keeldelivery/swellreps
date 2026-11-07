# Редакторский разбор инструкций SeaGym 0.0.14

Охват: 396 ID, включая 347 Master Library и 49 дополнительных записей. Созданы полные английские тексты; 322 записи имеют статус reviewed_draft, 73 — needs_review, одна — do_not_integrate.

Статус черновика отражает редакторскую готовность текста, а не независимую проверку человеком на тренажёре.

## Насколько конкретен источник

| Основа | Записей | Что означает |
|---|---:|---|
| direct_reference | 80 | Прочитан текст, описывающий названное движение и нужную технику. |
| same_movement_adaptation | 15 | Старый ID того же движения; текст адаптирован с сохранением его имени и собственного подсчёта. |
| family_adaptation | 300 | На основе техники родственного движения, с явно описанным хватом/положением/оборудованием. Не выдаётся за отдельно опубликованную инструкцию именно этой комбинации. |
| source_located_detail_unconfirmed | 1 | Найден официальный источник, но из доступного текста нельзя подтвердить всю последовательность. |

Прочитаны 55 источников. Ссылки, дата и границы подтверждения — в `research/sources.json`. В копию не переносились медицинские назначения, устаревшие нормы нагрузки или автоматически распознанная бессмыслица из изображений PDF.

## Существенные результаты

- Band Overhead Press Half-Kneeling: исходно локти согнуты, предплечья направлены вверх; руки выжимают вверх, затем локти сгибаются при возврате. Это не мах прямыми руками по дуге.
- Bridge March и Donkey Kick: каждый отдельный подъём и возврат — один повтор; обе стороны входят в общий счёт. Open Book: целевой счёт отдельно на каждую сторону.
- Army 8-Count Push-Up содержит два отжимания за полный восьмитактный цикл. Он не заменён на похожий Navy Bodybuilder с разведением ног.
- ACE Seated Biceps Curl, страница 184, описывает тренажёр с опорной подушкой. Она не использована как точное подтверждение сидячего сгибания с гантелями; для гантелей прочитан текст Mayo Clinic.
- Nordic требует закреплённых стоп/нижних частей голеней. Запись SG-0305 остаётся отдельным ID, но её текст не предлагает наклоняться вперёд с незакреплёнными стопами.
- У 23 записей отмечена старая проблема единиц измерения или несовпадение side-scope между похожими ID. Тексты не меняют сохранённые цели, историю и длительности.

## Что нужно решить до интеграции отдельных записей

Это полный список редакторских флагов, а не запрос остановить весь каталог. Особенности аппарата проверяются на реально доступном оборудовании. Неоднозначные составные названия нельзя исправлять переименованием ID. Подробности на английском оставлены удобными для последующего редактора/переводчика.

| ID | Название | Категория | Замечание |
|---|---|---|---|
| ex_hammer_curl | Cross Body Hammer Curl | measurement | Legacy and master versions have different side scopes. Text keeps this ID-specific scope; never reuse counting copy solely by movement name. |
| ex_dead_bug | Dead Bug | measurement | Legacy and master versions have different side scopes. Text keeps this ID-specific scope; never reuse counting copy solely by movement name. |
| ex_bird_dog | Bird Dog | measurement | Legacy and master versions have different side scopes. Text keeps this ID-specific scope; never reuse counting copy solely by movement name. |
| ex_cardio_bike | Bike / Elliptical Easy Cardio | legacy_ambiguity | Legacy ID covers bike OR elliptical. Both branches preserved explicitly; never choose a machine silently. |
| ex_stretch_general | Gentle Full-Body Stretch | composite | Preserves the existing three-part stretch sequence rather than substituting a new exercise. |
| SG-0121 | Incline Dumbbell Row | duplicate | Incline Dumbbell Row overlaps SG-0120 chest-supported row; identity kept, no merge. |
| r_floor_push | Low Incline / Knee Push-Up | legacy_ambiguity | Legacy title combines knee and incline variants; both described, no extra support added to persistent inventory. |
| r_deadbug | Dead Bug | measurement | Legacy and master versions have different side scopes. Text keeps this ID-specific scope; never reuse counting copy solely by movement name. |
| local_preacher_db | Single-Arm Dumbbell Preacher Curl (Scott Bench) | adaptation | Dumbbell preacher curl uses padded-arm principles; source ACE-184 describes a machine, not this exact dumbbell variant. |
| deck_run | Deck Running Intervals | interval | Running/recovery schedule is not stored in this text pack; confirm session plan separately. |
| deck_core | Standing Cross-Body Knee Raise | variant | Draft uses knee toward opposite elbow, matching user intent; current legacy text says opposite hand. Review before integration. |
| SG-0023 | Curtsy / Drop Lunge | variant | Title combines curtsy and drop-lunge terminology; draft describes a stationary curtsy lunge. |
| SG-0044 | Dumbbell Hip Thrust | variant | Title/equipment allow bench and floor; draft describes bench hip thrust. Floor bridge version needs separate presentation. |
| SG-0071 | Bench/Chair Triceps Dip | apparatus | Bench/chair dip shoulder depth and seat stability depend on actual setup; no ship furniture is implicitly rated for exercise. |
| SG-0083 | Pec Deck / Machine Fly | apparatus | Pec-deck may use hands or elbow pads; confirm the actual machine configuration. |
| SG-0090 | Band Fly | variant | Standing/half-kneeling combined in metadata; draft gives the standing anchored-band fly. |
| SG-0111 | Scapular Row / Inverted Row Shrug | source | Small straight-elbow inverted scapular row is a family adaptation; obtain exact demonstration before final publishing. |
| SG-0116 | Band-Assisted Pull-Up | apparatus | Band-assisted mounting depends on the band maker and user setup; do not infer a universal knot/foot procedure. |
| SG-0129 | Landmine Row | apparatus | Landmine row grip/attachment varies; draft assumes a fitted row handle, not a bare sleeve or improvised grip. |
| SG-0165 | Band Overhead Triceps Extension – Seated | source | Seated no-anchor overhead triceps band setup uses a lower-hand anchor; exact variant needs an additional direct source. |
| SG-0180 | Dead Bug – Straight Leg | variant | Straight-leg dead bug draft uses one opposite arm/leg at a time; confirm intended progression. |
| SG-0187 | Pallof Press Hold | variant | Pallof hold metadata combines half-kneeling and seated; draft permits either without selecting a new generator variant. |
| SG-0199 | V-Sit / V-Up | variant | V-Sit / V-Up title combines hold and dynamic motion; draft describes a dynamic V-up. |
| SG-0217 | Burpee – Step Back / No Jump | variant | Step-back burpee with no jump may include or omit chest lowering; draft includes a controlled push-up. |
| SG-0228 | Half Jack | source | Army video located but text description lacks the exact arm sequence. Shoulder-height half-jack draft needs visual/manual confirmation. |
| SG-0238 | Stationary Bike – Intervals | interval | Current catalogue has no structured work/recovery schedule. Do not imply the set timer schedules interval phases. |
| SG-0240 | Rower – Intervals | interval | Rower interval durations are not represented by this content pack; confirm separate work/recovery plan before publishing. |
| SG-0242 | Elliptical – Intervals | interval | Elliptical interval schedule needs a defined work/recovery plan; no schedule or engine behavior added. |
| SG-0255 | Sandbag Bear-Hug Hold / Carry | variant | Hold / Carry title combines static and traveling versions; keep name/ID and resolve mode before integrating. |
| SG-0256 | 90/90 Thoracic Stretch | duplicate | Overlaps Open Book SG-0257 but runtime count scope differs; keep both IDs and preserve their own targets. |
| SG-0261 | Cobra / Prone Press-Up | variant | Cobra and prone press-up are related but have different intended ranges; draft keeps a comfortable supported press-up. |
| SG-0262 | Supine Knee Hug | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0263 | Supine Figure-4 / Leg Cradle | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0264 | Half-Kneeling Hip Flexor Stretch | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0265 | Standing Quad Stretch – Supported | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0266 | Prone Quad Stretch with Strap | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0267 | Straight-Leg Hamstring Stretch with Strap | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0269 | Standing Hamstring Hinge Stretch – Supported | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0270 | Calf Stretch – Wall | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0271 | Calf Stretch with Strap – Supine | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0273 | Adductor Stretch with Strap – Supine | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0274 | Hip Abductor Stretch with Strap – Supine | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0276 | Knee Hug – Standing Supported | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0277 | Leg Cradle – Standing Supported | adaptation | Single-hand supported standing leg-cradle is an adaptation for a handhold, not a verbatim NOFFS two-hand drill. |
| SG-0278 | Reverse Lunge Elbow-to-Instep – Kneeling | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0288 | Wrist Flexor Stretch | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0289 | Wrist Extensor Stretch | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0290 | Bench T-Spine / Lat Stretch | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0291 | Doorway / Bulkhead Chest Stretch | measurement | Normally presented as a stretch hold, but v0.0.14 currently prescribes reps. Do not convert stored reps to seconds during content import. |
| SG-0296 | Muscle-Up | variant | Generic Muscle-Up and Bar Muscle-Up overlap; equipment says bar, so draft describes a bar transition. |
| SG-0298 | Butterfly / Kipping Pull-Up | variant | Butterfly and kipping are different skills. Draft explicitly describes kipping only; do not publish as butterfly instruction. |
| SG-0299 | Archer Pull-Up | skill | Archer pull-up requires exact skill demonstration; family references are not a full progression lesson. |
| SG-0300 | Rope Climb | skill | Rope foot-lock and descent cannot be inferred from a generic climbing label; draft assumes a previously learned technique. |
| SG-0301 | Handstand | skill | Handstand entry/exit and wall orientation require learned skill; short text is not a full teaching progression. |
| SG-0302 | Handstand Push-Up | skill | Draft specifies strict wall-supported handstand push-up; contact pad/entry/exit must match trained setup. |
| SG-0305 | Nordic Hamstring Curl – Unsecured Feet | unsafe_setup | Unsecured-foot Nordic has no valid Nordic setup. Text deliberately does not teach an unsecured lean; integration blocked. |
| SG-0307 | Sissy Squat | source | Sissy squat exact setup/range needs a direct technique source and review; no automatic selection policy changed. |
| SG-0308 | Depth Jump | skill | Depth-jump rebound is an advanced landing skill; related jumping principles do not establish individual readiness. |
| SG-0311 | Overhead Dumbbell Walking Lunge | skill | Overhead walking lunge combines overhead stability with stepping; specialist technique review still required. |
| SG-0312 | Turkish Get-Up | skill | Turkish get-up has multiple valid transition styles; draft uses a high-bridge route and is not a full first-time lesson. |
| SG-0313 | Kettlebell Swing | variant | Draft selects chest-height/Russian swing; linked CrossFit reference includes overhead/American swing context. |
| SG-0314 | Dumbbell Snatch | skill | Dumbbell snatch source support is related clean/hinge mechanics, not an exact dumbbell snatch lesson. |
| SG-0315 | Barbell Clean | skill | Clean article confirms movement identity but not a complete novice catch/return progression. |
| SG-0316 | Barbell Jerk / Push Jerk | variant | Draft selects push jerk; title also says barbell jerk, which can include a split jerk. |
| SG-0317 | Battle Rope Waves | apparatus | Battle-rope setup described; suitability of spare mooring lines remains a separate engineering/use discussion, not authorized by this copy. |
| SG-0318 | Medicine Ball Slam | apparatus | Ball must be rated for slams and rebound behavior known; exact ball model unspecified. |
| SG-0319 | Wall Ball | apparatus | Wall-ball target/ball/landing space unspecified; do not infer every ship bulkhead is an exercise target. |
| SG-0328 | Band Good Morning | apparatus | Loop-band good morning assumes a suitable long loop; a short mini band or damaged band is not interchangeable. |
| SG-0332 | Band Lateral Leg Raise – Standing Supported | variant | Draft chooses a loop around both ankles to avoid inventing an external anchor absent from the catalogue. |
| SG-0339 | Seated Cable Chest-Supported Row | apparatus | Supported cable row requires a compatible chest-support bench and clear cable path; machine-specific setup review pending. |
| SG-0340 | Pullover Machine | apparatus | Pullover machine pad/lever contact differs by design; no direct model-specific manual retrieved. |
| SG-0342 | Seated Cable Shoulder Press | apparatus | Cable shoulder press assumes two low pulleys and a stable seat; verify real apparatus configuration. |
| SG-0344 | Cable Reverse Fly – Seated | variant | Draft chooses seated face-to-pulley crossed handles; confirm intended cable height and arm path. |
| SG-0345 | Band Y Raise – Bent Over | adaptation | Draft anchors a loop under feet; NOFFS band Y wording does not uniquely establish this anchor configuration. |

## Следующая интеграция

Подключать пакет отдельно от схемы пользовательских данных. Сначала решить do_not_integrate и требующие выбора варианта записи; не устанавливать весь плоский экспорт без учёта manifest. Переводы используют тот же ID и те же поля, без автоматического пересчёта повторов/времени. Само приложение и готовый Netlify ZIP в этой работе не менялись.
