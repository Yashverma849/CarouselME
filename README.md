<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/8e53de83-897f-4dfa-ac0b-4ad76915a3f1

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. (Optional for n8n publishing) Set Cloudinary vars in `.env`:
   - unsigned flow: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_UPLOAD_PRESET`, `CLOUDINARY_FOLDER`
   - signed flow: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`
3. Run the app:
   `npm run dev`

## Batch Upload for n8n

- Use `Upload Batch` in the carousel preview to upload all slides to Cloudinary.
- Files are named with the batch ID pattern: `<carousel.id>__slide-<n>.png`.
- Cloudinary assets are tagged with `batch:<carousel.id>` so n8n can fetch only one batch.
- The app copies a JSON summary (batch id + asset URLs) to clipboard after upload.
