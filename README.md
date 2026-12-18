# Təqaüd Dəftəri

Azərbaycanlılar üçün təqaüd uyğunlaşdırıcısı: profilə görə şərtlərin yoxlanması, hazırlıq planı və `.ics` təqvimi. Statik səhifə, asılılıq yoxdur.

## İşə salmaq

ES modul və `fetch` istifadə olunduğu üçün `file://` işləmir. Layihə qovluğundan:

    python -m http.server 8765

Sonra `http://localhost:8765/edu/` açın. GitHub Pages-də əlavə quraşdırma lazım deyil (bütün yollar nisbidir).

## Test

    node --test edu/match.test.mjs

## Data (`data.json`)

- Hər qeyddə `sources[{url, verifiedOn}]` olmalıdır. Yoxlanmayan dəyəri yazmayın: `null` və ya boş siyahı "yoxlanmayıb" deməkdir.
- `rules` (istəyə bağlı) yalnız rəsmi mənbədə olan şərtlərdən yazılır: `admission` (`at_application` | `before_funding`), `language` (`C1` | `proof`), `gpaMin`, `examMin`, `bachelorDegree.maxAgeYears`, `maxMonthsInCountry`.
- Keçmiş `deadline` avtomatik "Bağlı" göstərilir.

## Qeyd

Profil yalnız brauzerin `localStorage`-ində saxlanır. Məlumat rəsmi elanı əvəz etmir: müraciətdən əvvəl rəsmi saytdan təsdiqləyin.
