# Enmedy Medical Systems website

Source of www.enmedy.com. GitHub Pages publishes the `main` branch.
Plain HTML, CSS and JavaScript: nothing to build or install, no libraries, no cookies, no tracking.

## Structure

```
index.html              Homepage
products.html           The eight product areas
company.html            About us, how we work, locations
contact.html            Contact details and enquiry form
imprint.html            Legal information
privacy.html            Privacy notice
404.html                Shown when an address does not exist
CNAME                   The domain (do not delete)
robots.txt, sitemap.xml For search engines
old/                    The previous website, still reachable at /old. Nothing links to it
                        and search engines are told to skip it. Delete the folder when
                        it is no longer needed.
new/                    Second version of the website: one single page to scroll through, at /new.
                        Not linked from the main site, and search engines are told to skip it.
  index.html            The whole page
  css/style.css         Its scenes. Colours, fonts, header and form come from assets/
  js/main.js            Its movement: opening film, laser engraving, products, cities
  images/film/          The opening film, one picture per step: wide/ for landscape, tall/ for phones

assets/
  css/style.css         All styles. Colours, fonts and spacing are set at the top.
  js/main.js            Menu, music button, product menu, enquiry form
  fonts/                Ysabeau and Hanken Grotesk, with their licences
  audio/                Background music
  images/brand/         Logos, browser tab icon, preview picture for shared links
  images/products/      Product pictures
  images/photos/        Photographs
```

## Making changes

- **Text:** edit the page directly. The header and footer are repeated in all seven pages, so change them in each one.
- **Pictures:** each picture exists in several widths, for example `wound.webp` and `wound-600.webp`. Replace all of them and keep the proportions.
- **Styles and script:** after changing `style.css` or `main.js`, raise the number after `?v=` in all pages so that browsers load the new version.
- **Version in `new/`:** it has its own copy of the texts, addresses and form fields, so make changes there as well. To make it visible to search engines, remove the `noindex` line at the top of `new/index.html`.
- **Enquiry form:** Web3Forms delivers the messages. The access key is in `assets/js/main.js`.

## Preview

Run `python3 -m http.server` in this folder and open http://localhost:8000.

## Credits

Photographs: Unsplash. Fonts: SIL Open Font License 1.1.
