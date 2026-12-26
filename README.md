# Enmedy Medical Systems website

Source of www.enmedy.com. GitHub Pages publishes the `main` branch.
Plain HTML, CSS and JavaScript: nothing to build or install, no libraries, no cookies, no tracking.

## Structure

```
index.html              Homepage: one single page to scroll through, with the focus on Enmedy Germany.
                        In a dark room, light writes the German logo, and the logo lights the instruments.
                        Then it flies into the steel and is engraved there.
imprint.html            Legal information
privacy.html            Privacy notice
404.html                Shown when an address does not exist
products.html, company.html, contact.html
                        Only forward to the same subject on the homepage. These addresses were public
                        before the website with several pages moved to /multi
CNAME                   The domain (do not delete)
robots.txt, sitemap.xml For search engines

assets/                 Used by the homepage and by the other versions
  css/style.css         Colours, fonts and spacing (set at the top), header, buttons, form, all of /multi
  css/home.css          The scenes of the homepage
  js/main.js            Menu, music button, product menu, enquiry form
  js/home.js            The movement of the homepage: opening film, laser engraving, products, cities
  fonts/                Ysabeau and Hanken Grotesk, with their licences
  audio/                Background music
  images/brand/         Logos, browser tab icon, preview picture for shared links. The .svg file is the clean
                        drawing of the German logo
  images/home/          Pictures of the homepage. wide/ and tall/ hold its opening film, one picture per step:
                        wide/ for landscape, tall/ for phones. logo.json is the path of the logo, glow.webp
                        its glow. surgery-tall.webp is the part of the operating theatre that phones show
  images/products/      Product pictures
  images/photos/        Photographs
```

Other versions of the website. Nothing links to them, and search engines are told to skip them.
The homepage uses no file of these folders, so each of them can be deleted when it is no longer needed.

```
multi/                  The website with several pages, at /multi: home, products, company, contact,
                        imprint and privacy
new/                    The first version as one single page, at /new, with its own styles, script and film
  germany/updated/      The page the homepage was made from, at /new/germany/updated. Uses files of new/
old/                    The website before December 2026, at /old
```

## Making changes

- **Homepage:** edit `index.html`. Its header and footer are repeated in `imprint.html`, `privacy.html` and `404.html`, so change them there as well.
- **Imprint and privacy:** the panels on the homepage take their text from `imprint.html` and `privacy.html`. `multi/` has its own copy of both, so change them there too.
- **Other versions:** `multi/`, `new/` and `new/germany/updated/` each have their own copy of the texts, addresses and form fields. In `multi/`, the header and footer are repeated in all six pages. To make a version visible to search engines, remove the `noindex` line at the top of its pages.
- **Pictures:** each picture exists in several widths, for example `wound.webp` and `wound-600.webp`. Replace all of them and keep the proportions.
- **German logo:** on the homepage the drawing also stands in `index.html` itself, together with the lines along which light writes it. Change both.
- **Styles and script:** after changing a `.css` or `.js` file, raise the number after `?v=` in all pages that load it, so that browsers fetch the new version.
- **Opening film:** upright windows get the `tall/` pictures, all others the `wide/` ones. With data saver on, the page loads every second picture. With reduced motion, the first picture dissolves into the last one instead of flying. In `new/germany/updated/`, `data-own` says how many pictures of its own the page has (landscape, upright).
- **Enquiry form:** Web3Forms delivers the messages. The access key is in `assets/js/main.js`.

## Preview

Run `python3 -m http.server` in this folder and open http://localhost:8000.

## Credits

Photographs: Unsplash, except Berlin Cathedral (`berlin*.webp` in `assets/images/home/` and `new/images/`): [Berliner Dom und die Kolonnaden der Musemsinsel](https://www.flickr.com/photos/abbilder/54302320901/) by abbilder, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped, sky extended, colours adjusted. The licence requires this credit; it is also in the Imprint.

Fonts: SIL Open Font License 1.1.
