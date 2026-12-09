# Asharfi Sales Corporation website

A responsive, static B2B fabric catalogue for Asharfi Sales Corporation, Bhopal, established 1986.

## Deploy to Vercel
1. Sign in to Vercel.
2. Visit https://vercel.com/drop.
3. Upload this ZIP (or the extracted `asharfi-sales-website` folder).
4. Set the project name to `asharfi-sales-corporation` and deploy.

This is a static website: no build command or output directory is required. `index.html` is at the project root.

## Functional features
- Responsive navigation and section links
- Four collection jump links
- Catalogue category filters and live search
- Product photo lightbox
- Product-specific enquiry prefill
- Enquiry form downloads a text file with the submitted details

## Before public launch
- Add and test the business phone / WhatsApp number and sales email.
- Connect the enquiry form to a real email/form endpoint before promising direct submission.
- Verify product naming and photo-to-product mapping with the business.
- Add product photos for listings currently labelled "Photo available on request".
- Confirm permission to use third-party brand names and any related logos. No official dealership or affiliation is claimed here.

No fabric composition, GSM, width, price, stock, MOQ or care details are invented. The Kismat images are labelled with the codes and the supplied cut/width text visible in the user's images; the Aakasa gallery uses the supplied design codes and colours.


### Additional collection
- Royal Armani Jodhpuri / Sherwani collection: 8 individual design cards cropped from the supplied 4-by-2 catalogue image. Images open in the site lightbox.


### Additional collection update
- Added a dedicated Kurta Pyjama with Long Jacket navigation tab and collection section.
- Includes all 5 pages from the supplied Rutba PDF in source order, with full-page images and lightbox viewing.
- Page 1 and page 3 are retained separately because both pages were present in the supplied PDF and show the Rutba-3B reference.

- Branding correction: the Kurta Pyjama with Long Jacket section is identified as the **Nityay · Rutba Collection**, matching the supplied PDF branding.

- Added a dedicated Mastana tab with all 6 pages from the supplied PDF. Design references: D.No. 25, 22, 23, 24, 26 and 21; fabric Lachka, 58-inch width.


### Navigation cleanup
- Removed the photo-less Our Story, Applications, and Bulk Orders links from the main navigation.
- Kept Home, Collections, Fabric Catalogue, the four photographed product collection tabs (Armani, Jodhpuri Suit, Nityay Kurta Pyjama + Long Jacket, Mastana), and Contact / Enquire.
- The underlying informational sections remain in the page; only the unnecessary top-navigation links were removed.

- Added a dedicated Raymond Suiting navigation tab with all 4 pages from the supplied Three Piece Collection PDF: Charcoal, Deep Green, Navy Blue and Black. Each page is displayed as a full catalogue image with click-to-enlarge viewing.


## ASC Virtual Tailor setup

The site includes an AI image-to-image Virtual Tailor. Customers can upload their own photo, select one of the website collection references or upload their own fabric photograph, choose an outfit, add design notes, and generate a downloadable style preview.

### Enable image generation on Vercel (Cloudflare Workers AI)
1. Create a Cloudflare Workers AI API token with Workers AI Read and Edit permissions.
2. In Vercel, open the website project → Settings → Environment Variables.
3. Add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` for Production.
4. Deploy the updated website files, then redeploy the project so the new backend code and variables take effect.

The Virtual Tailor uses Cloudflare Workers AI model `@cf/black-forest-labs/flux-2-klein-4b`. The customer and fabric images are sent as reference images; the browser resizes them to below 512×512 as required by this model. The API token is used only by the serverless API route and is never exposed in browser code. The website does not save uploaded customer or fabric images. Customers must confirm they have permission to use the uploaded person's photograph. The feature includes a soft per-connection rate limit and a three-preview limit per browser session. AI previews are illustrative and are not a guarantee of fabric match, garment construction or fit.

The site is deployed as a static Vercel website with one serverless API route at `/api/try-on`.
