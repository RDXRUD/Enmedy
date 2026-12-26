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
  images/               Photographs of Berlin and Mumbai
  images/film/          The opening film, one picture per step: wide/ for landscape, tall/ for phones
  germany/              The same single page with the focus on Enmedy Germany, at /new/germany. The German
                        logo opens the page, flies into the instrument and is engraved there.
                        Uses the styles, script and film of new/. Not linked either.
    index.html          The whole page
    images/             The German logo as light and as engraving, its path (logo.json), and the two
                        product pictures that show the complete logo
    images/wide/, tall/ Its own first part of the film: the instruments come into focus and carry no logo
                        before the laser writes it. The rest of the film comes from new/images/film/
    updated/            Newer version of this page, at /new/germany/updated: a clean drawing of the logo and a
                        new opening. In a dark room, light writes the logo, and the logo lights the
                        instruments. Then it flies into the steel as before. Not linked either.
      index.html        The whole page
      css/style.css     Styles of its opening. Everything else comes from new/css/style.css
      images/           Its own pictures, arranged like germany/images/. glow.webp is the glow of the logo

assets/
  css/style.css         All styles. Colours, fonts and spacing are set at the top.
  js/main.js            Menu, music button, product menu, enquiry form
  fonts/                Ysabeau and Hanken Grotesk, with their licences
  audio/                Background music
  images/brand/         Logos, browser tab icon, preview picture for shared links. The .svg file is the clean
                        drawing of the German logo, so far used only in new/germany/updated/
  images/products/      Product pictures
  images/photos/        Photographs
```

## Making changes

- **Text:** edit the page directly. The header and footer are repeated in all seven pages, so change them in each one.
- **Pictures:** each picture exists in several widths, for example `wound.webp` and `wound-600.webp`. Replace all of them and keep the proportions.
- **German logo in `new/germany/updated/`:** the drawing also stands in `index.html` itself, together with the lines along which light writes it. Change both.
- **Styles and script:** after changing `style.css` or `main.js`, raise the number after `?v=` in all pages so that browsers load the new version.
- **Versions in `new/`, `new/germany/` and `new/germany/updated/`:** each has its own copy of the texts, addresses and form fields, so make changes there as well. To make one visible to search engines, remove the `noindex` line at the top of its `index.html`.
- **Opening film:** upright windows get the `tall/` pictures, all others the `wide/` ones. With data saver on, the page loads every second picture. With reduced motion, the first picture dissolves into the last one instead of flying. In the two Germany versions, `data-own` says how many pictures of its own the page has (landscape, upright).
- **Enquiry form:** Web3Forms delivers the messages. The access key is in `assets/js/main.js`.

## Preview

Run `python3 -m http.server` in this folder and open http://localhost:8000.

## Credits

Photographs: Unsplash, except Berlin Cathedral (`new/images/berlin*.webp`): [Berliner Dom und die Kolonnaden der Musemsinsel](https://www.flickr.com/photos/abbilder/54302320901/) by abbilder, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped, sky extended, colours adjusted. The licence requires this credit; it is also in the Imprint.

Fonts: SIL Open Font License 1.1.
