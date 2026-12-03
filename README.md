# أسواق العيلة (customer app)
Static, read-only Arabic (RTL) storefront. Loads items from the Rails API (`/api/v2/products`), shows prices per piece/box, scan-to-price with the camera (zxing-wasm, runs in the browser). No barcode list is shown. Editing happens only in the password-protected admin dashboard of the API.
Config: `config.js` (API base URL). Fallback sample data in `data.js`.
