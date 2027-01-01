Build a web app for cyber cafe operators in India that prepares a
customer's photo and signature for an IBPS application form.

TECH STACK
- TypeScript + Vite, plain HTML and CSS (no UI framework)
- Cropper.js for cropping, JSZip for download, Vitest for tests
- No backend, database, login, analytics or external API calls.
  All processing happens in the browser. Bundle all libraries.

USER FLOW
1. Enter the customer's name.
2. Add a photo and a signature (file picker or drag and drop).
3. Crop each, with the aspect ratio locked. Allow rotate and zoom.
4. Process and show a preview, pixel size, KB size and pass/fail,
   with the reason for any failure.
5. Download one ZIP named after the customer, containing
   <name>_photo.jpg and <name>_signature.jpg.
6. A "Next customer" button clears all data.

PRESET (keep in one config file)
- Photo: 200x230 px, JPG, 20-50 KB
- Signature: 140x60 px, JPG, 10-20 KB

PROCESSING RULES
- Accept JPG and PNG. Show a clear message for unsupported files.
- Respect EXIF rotation. Fill the canvas white before drawing.
- Binary search on JPEG quality to get the highest quality under
  the maximum.
- To be safe with 1 KB = 1000 or 1024 bytes, keep photos between
  20,480 and 50,000 bytes, signatures between 10,240 and 20,000.
- If a file is below the minimum at top quality, pad it using valid
  JPEG comment segments. The image must still open normally.
- Set the JPEG density header to 200 DPI.
- Never mark a file as pass unless the final bytes and pixel
  dimensions have been verified.

UI
- Simple, large buttons, usable by a non-technical operator on a
  laptop or phone. English only for now.

OUT OF SCOPE
- Bulk processing, folders, PDFs, other exams, accounts, payments.

DELIVERABLES
- Working code, a README with run and deploy steps, and unit tests
  for quality search, padding, size validation and file naming.

Build in small steps: processing logic and tests first, then the UI.
Tell me about any assumption you make.