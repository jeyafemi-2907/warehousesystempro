# WarehousePro - Warehouse Management System

Task WD-LOG-003 (Data Alcott Systems, freeinternships.in): https://www.freeinternships.in/blog/

A frontend-only warehouse management app built with HTML, CSS and JavaScript. No database: data lives in JavaScript objects and is saved to the browser's localStorage.

## Run it
Open `index.html` in a browser (or use the VS Code "Live Server" extension). Demo login: `admin@warehouse.com` / `admin123`. You can also register a new account (stored in your browser only).

## Features
- Dashboard: stat cards, warehouse capacity meter, value by category, stock alerts, recent movements
- Products: add, edit, delete, search (SKU, name, category, price, location)
- Stock: adjust units with a reason, low-stock alerts, movement history
- Incoming shipments: purchase orders, receive and put away (adds to stock)
- Outgoing shipments: sales orders, Picking > Packed > Shipped (deducts stock, blocks overshipping)
- Locations: zones, aisles, bins with capacity and usage
- Reports: stock valuation, movement history, CSV export
- Login / Register, dark mode, responsive layout with a mobile menu

Stock statuses: In Stock, Low Stock (at or below reorder level), Out of Stock, On Order (low stock with a pending purchase order).

## Files
- `index.html` - page structure, login screen, sidebar and top bar
- `style.css` - purple theme (#8B5CF6, #FFFFFF, #EDE7FF), dark mode, responsive rules
- `script.js` - data, pages, CRUD, shipments, reports, auth

## Deploy
Push to a public GitHub repo, then enable GitHub Pages (Settings > Pages), or drag the folder into Netlify / Vercel.

## Reset demo data
In the browser console run `localStorage.clear()` and refresh.
