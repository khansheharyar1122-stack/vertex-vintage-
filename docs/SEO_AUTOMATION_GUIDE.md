# Checking SEO automatically

One script reads the shop the way a search engine does. It changes nothing, publishes nothing and contacts nobody.

```bash
npm run seo
```

That checks the live site, slowly, because the host blocks fast automated visits. To check a copy on your computer:

```bash
npm run seo -- http://localhost:3000
```

To save a list of every page, its title, description and whether it can be listed:

```bash
npm run seo -- --csv pages.csv
```

## What it checks

| Check | Fails if |
|---|---|
| robots.txt | It's missing, blocks everything, or leaves private pages open |
| Sitemap | It's empty, has a page twice, or lists a page that redirects, is broken or is hidden |
| Links | Any link inside the site is broken |
| Titles and descriptions | One is missing, or two pages share one |
| Canonical address | A page points somewhere other than itself |
| Main heading | A page has none, or more than one |
| Images | An image has no alt attribute |
| Structured data | It isn't valid, or the shop, a guide or a product has none |
| Products | No photo, price, availability or returns policy. A sold piece whose title doesn't say so |
| Private pages | Account, checkout, search or sign-in could be listed |
| Missing pages | A made-up address doesn't answer 404 |

Things worth improving, such as a short product description or fewer than four photos, are listed separately and don't fail.

## When it runs

GitHub runs it on every push, against an empty copy of the shop. Run it on the live site yourself once a week and after adding stock, because only the live site has your products.

## Where the wording lives

- `src/lib/seo.ts`: category titles, descriptions and buying advice, product titles, returns and delivery data.
- `src/content/guides.tsx`: the guides. Change `updated` when you change the text, and only then.
- `src/app/sitemap.ts`: which pages are listed. Empty categories, New drops and Sale leave it by themselves and come back with stock.

If the returns policy changes, change `RETURN_POLICY` in `src/lib/seo.ts` and `/returns` together.
