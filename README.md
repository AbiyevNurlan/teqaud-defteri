# Təqaüd Dəftəri

Canlı: https://abiyevnurlan.github.io/teqaud-defteri/

**Kimə lazımdır:** oxumaq istəyən, amma hansı təqaüdə müraciət edə biləcəyini bilməyən adama.

## Necə işləyir
1. Profil yazılır: təhsil səviyyəsi, bal, dil.
2. Uyğun təqaüdlər və çatmayan şərt göstərilir.
3. Son tarixə qədər hazırlıq planı və təqvim faylı alınır.

## Bazadakı təqaüdlər (18.12.2026-da yoxlanıb)
| Təqaüd | Vəziyyət |
|---|---|
| Stipendium Hungaricum | açıq, son tarix 15.01.2027 |
| Türkiye Bursları | ümumi qəbul 10 yanvar – 20 fevral (il göstərilmir) |
| Erasmus Mundus | tarix proqrama görə dəyişir |
| Dövlət Proqramı 2022–2028 | 2026/2027 qəbulu bağlanıb |
| DAAD magistr | bağlanıb (30.10.2026) |
| Chevening | bağlanıb |

Baza kiçikdir. Stipendium Hungaricum üzrə Azərbaycana aid yerli şərt və son tarix rəsmi səhifədən təsdiqlənməyib.

## İşə salmaq

ES modul və `fetch` istifadə olunduğu üçün `file://` işləmir. Repozitoriya kökündən:

    python -m http.server 8765

Sonra `http://localhost:8765/` açın. GitHub Pages-də əlavə quraşdırma lazım deyil (bütün yollar nisbidir).

## Test

    node --test match.test.mjs

## Data (`data.json`)

- Hər qeyddə `sources[{url, verifiedOn}]` olmalıdır. Yoxlanmayan dəyəri yazmayın: `null` və ya boş siyahı "yoxlanmayıb" deməkdir.
- `rules` (istəyə bağlı) yalnız rəsmi mənbədə olan şərtlərdən yazılır: `admission` (`at_application` | `before_funding`), `language` (`C1` | `proof`), `gpaMin`, `examMin`, `bachelorDegree.maxAgeYears`, `maxMonthsInCountry`.
- Keçmiş `deadline` avtomatik "Bağlı" göstərilir.

## Qeyd

Profil yalnız brauzerin `localStorage`-ində saxlanır. Məlumat rəsmi elanı əvəz etmir: müraciətdən əvvəl rəsmi saytdan təsdiqləyin.
